import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { BrowserWindow as BrowserWindowType } from 'electron';
import type {
  ApiErrorPayload,
  UpdateCheckResult,
  UpdateDownloadRequest,
  UpdateDownloadResult,
} from '@git-pensive/shared';
import type { CompareParams, CreateDeploymentInput } from '@git-pensive/server/desktop-api';

// Silence Node's harmless ExperimentalWarning for built-in node:sqlite
const originalEmitWarning = process.emitWarning.bind(process);
process.emitWarning = ((warning: string | Error, ...args: unknown[]) => {
  const message = typeof warning === 'string' ? warning : warning?.message ?? '';
  const type = typeof args[0] === 'string' ? args[0] : (warning as Error)?.name;
  if (type === 'ExperimentalWarning' && message.includes('SQLite')) {
    return;
  }
  return (originalEmitWarning as (...a: unknown[]) => void)(warning, ...args);
}) as typeof process.emitWarning;

const require = createRequire(import.meta.url);
const { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } = require(
  'electron'
) as typeof import('electron');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure app identity & isolated cache paths BEFORE app is ready
// to prevent Windows cache lock / rename errors (0x5 / Gpu Cache Creation failed)
app.setName('Git Pensive');
const userDataDir = path.join(app.getPath('appData'), 'Git Pensive');
app.setPath('userData', userDataDir);
app.setPath('sessionData', path.join(userDataDir, 'session'));
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');
}

// Enforce single instance so multiple launches never collide on SQLite or Chromium cache
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

type IpcResponse<T> = { ok: true; data: T } | { ok: false; error: ApiErrorPayload };

let mainWindow: BrowserWindowType | null = null;
let closeDatabaseFn: (() => void) | null = null;

function resolveAppIconPath(): string {
  const iconFile = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  return path.resolve(__dirname, '../assets', iconFile);
}

function applyTitleBarTheme(win: BrowserWindowType, darkMode: boolean): void {
  nativeTheme.themeSource = darkMode ? 'dark' : 'light';
  if (process.platform !== 'darwin' && typeof win.setTitleBarOverlay === 'function') {
    win.setTitleBarOverlay({
      color: darkMode ? '#081119' : '#F4EFE4',
      symbolColor: darkMode ? '#9BB2C5' : '#3E5468',
      height: 34,
    });
  }
}

function isNewerVersion(latestTag: string, currentVersion: string): boolean {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);
  const a = parse(latestTag);
  const b = parse(currentVersion);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av > bv) return true;
    if (av < bv) return false;
  }
  return false;
}

const RELEASES_LATEST_URL =
  'https://api.github.com/repos/JanaGokulG/Git-Pensive/releases/latest';

async function checkForUpdates(): Promise<UpdateCheckResult> {
  const currentVersion = app.getVersion();
  try {
    const res = await fetch(RELEASES_LATEST_URL, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Git-Pensive-Desktop' },
    });
    if (res.status === 404) {
      return {
        status: 'up-to-date',
        currentVersion,
        latestVersion: `v${currentVersion}`,
        releaseUrl: 'https://github.com/JanaGokulG/Git-Pensive/releases',
      };
    }
    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        errorMessage: `GitHub Releases returned status ${res.status}`,
      };
    }

    const release = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      html_url?: string;
      assets?: Array<{ name: string; browser_download_url: string }>;
    };

    const latestTag = release.tag_name;
    if (!latestTag) {
      return {
        status: 'up-to-date',
        currentVersion,
        releaseUrl: release.html_url ?? 'https://github.com/JanaGokulG/Git-Pensive/releases',
      };
    }

    const assets = release.assets ?? [];
    const matchedAsset =
      process.platform === 'win32'
        ? assets.find((a) => /setup.*\.exe$/i.test(a.name))
        : process.platform === 'linux'
          ? assets.find((a) => /\.AppImage$/i.test(a.name)) ??
            assets.find((a) => /\.deb$/i.test(a.name))
          : undefined;

    if (!isNewerVersion(latestTag, currentVersion)) {
      return {
        status: 'up-to-date',
        currentVersion,
        latestVersion: latestTag,
        releaseName: release.name,
        releaseNotes: release.body,
        releaseUrl: release.html_url,
      };
    }

    return {
      status: 'update-available',
      currentVersion,
      latestVersion: latestTag,
      releaseName: release.name || `Git Pensive ${latestTag}`,
      releaseNotes: release.body,
      releaseUrl: release.html_url,
      downloadUrl: matchedAsset?.browser_download_url,
      assetName: matchedAsset?.name,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      errorMessage:
        err instanceof Error ? err.message : 'Unable to reach GitHub Releases right now.',
    };
  }
}

async function downloadAndInstallUpdate(
  req: UpdateDownloadRequest
): Promise<UpdateDownloadResult> {
  if (process.platform === 'win32' && req.downloadUrl && req.assetName) {
    const dlRes = await fetch(req.downloadUrl);
    if (!dlRes.ok) {
      const fallback = req.releaseUrl || req.downloadUrl;
      if (fallback) void shell.openExternal(fallback);
      return {
        started: true,
        mode: 'browser',
        message: 'Opened release download in your browser.',
      };
    }
    const safeName = path.basename(req.assetName);
    const installerPath = path.join(os.tmpdir(), safeName);
    const buffer = Buffer.from(await dlRes.arrayBuffer());
    fs.writeFileSync(installerPath, buffer);
    closeDatabaseFn?.();
    await shell.openPath(installerPath);
    setTimeout(() => app.quit(), 400);
    return {
      started: true,
      mode: 'installer',
      message: `Launching ${safeName}…`,
    };
  }

  const targetUrl =
    req.downloadUrl || req.releaseUrl || 'https://github.com/JanaGokulG/Git-Pensive/releases';
  await shell.openExternal(targetUrl);
  return {
    started: true,
    mode: 'browser',
    message: 'Opened the latest release download in your browser.',
  };
}

async function setupAutoUpdater(): Promise<void> {
  if (!app.isPackaged) return;
  try {
    const check = await checkForUpdates();
    if (check.status !== 'update-available' || !check.latestVersion) return;

    const targetWin = mainWindow ?? undefined;

    const { response } = await dialog.showMessageBox(targetWin as BrowserWindowType, {
      type: 'info',
      title: 'Update Available',
      message: `Git Pensive ${check.latestVersion} is available (you have v${check.currentVersion}).`,
      detail:
        process.platform === 'win32' && check.downloadUrl
          ? 'Click "Download & Update" to download the installer and update automatically.'
          : 'Click "Download & Update" to open the latest release page.',
      buttons: ['Download & Update', 'Later'],
      defaultId: 0,
      cancelId: 1,
    });

    if (response !== 0) return;

    await downloadAndInstallUpdate({
      downloadUrl: check.downloadUrl,
      assetName: check.assetName,
      releaseUrl: check.releaseUrl,
    });
  } catch {
    // Silently ignore offline or rate-limit errors so they never interrupt startup
  }
}

function createWindow(): BrowserWindowType {
  const isMac = process.platform === 'darwin';
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    title: 'Git Pensive',
    icon: resolveAppIconPath(),
    backgroundColor: '#081119',
    autoHideMenuBar: true,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isMac
      ? { trafficLightPosition: { x: 14, y: 10 } }
      : {
          titleBarOverlay: {
            color: '#081119',
            symbolColor: '#9BB2C5',
            height: 34,
          },
        }),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open external links (GitHub commits, PRs, deployments) in the user's default OS browser
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      void shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void win.loadURL(devUrl);
  } else {
    const indexHtml = path.resolve(__dirname, '../../client/dist/index.html');
    void win.loadFile(indexHtml);
  }

  win.on('closed', () => {
    mainWindow = null;
  });

  return win;
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

if (gotSingleInstanceLock) {
  app.whenReady().then(async () => {
    try {
      nativeTheme.themeSource = 'dark';
      process.env.DATA_DIR = userDataDir;

      // Resolve directly inside app.asar / repo without relying on node_modules workspace symlinks
      const desktopApiUrl = pathToFileURL(
        path.resolve(__dirname, '../../server/dist/services/desktopApi.js')
      ).href;
      const errorsUrl = pathToFileURL(
        path.resolve(__dirname, '../../server/dist/utils/errors.js')
      ).href;

      const [{ closeDatabase, desktopApi, initDatabase }, { AppError }] = await Promise.all([
        import(desktopApiUrl) as Promise<typeof import('@git-pensive/server/desktop-api')>,
        import(errorsUrl) as Promise<typeof import('@git-pensive/server/errors')>,
      ]);
      closeDatabaseFn = closeDatabase;

      const serializeError = (err: unknown): ApiErrorPayload => {
        if (err instanceof AppError) {
          return err.toPayload();
        }
        return {
          code: 'FATAL',
          message: 'An unexpected error occurred in Git Pensive',
          details: err instanceof Error ? err.message : String(err),
          statusCode: 500,
        };
      };

      const registerHandler = <TArgs extends unknown[], TResult>(
        channel: string,
        fn: (...args: TArgs) => Promise<TResult> | TResult
      ): void => {
        ipcMain.handle(
          channel,
          async (_event, ...args: unknown[]): Promise<IpcResponse<TResult>> => {
            try {
              const data = await fn(...(args as TArgs));
              return { ok: true, data };
            } catch (err) {
              return { ok: false, error: serializeError(err) };
            }
          }
        );
      };

      await initDatabase(userDataDir);

      registerHandler('gitPensive:getAuthStatus', () => desktopApi.getAuthStatus());
      registerHandler('gitPensive:saveToken', (token: string) => desktopApi.saveToken(token));
      registerHandler('gitPensive:deleteToken', () => desktopApi.deleteToken());
      registerHandler('gitPensive:listGitHubRepos', (q?: string) => desktopApi.listGitHubRepos(q));
      registerHandler('gitPensive:listRepos', () => desktopApi.listRepos());
      registerHandler('gitPensive:addRepo', (identifier: string) => desktopApi.addRepo(identifier));
      registerHandler('gitPensive:syncRepo', (id: number) => desktopApi.syncRepo(id));
      registerHandler('gitPensive:deleteRepo', (id: number) => desktopApi.deleteRepo(id));
      registerHandler('gitPensive:getGraph', (id: number) => desktopApi.getGraph(id));
      registerHandler('gitPensive:getInsights', (id: number) => desktopApi.getInsights(id));
      registerHandler('gitPensive:compare', (id: number, params: CompareParams) =>
        desktopApi.compare(id, params)
      );
      registerHandler('gitPensive:createDeployment', (repoId: number, body: CreateDeploymentInput) =>
        desktopApi.createDeployment(repoId, body)
      );
      registerHandler('gitPensive:deleteDeployment', (repoId: number, deploymentId: number) =>
        desktopApi.deleteDeployment(repoId, deploymentId)
      );
      registerHandler('gitPensive:setTitleBarTheme', (darkMode: boolean) => {
        if (mainWindow) {
          applyTitleBarTheme(mainWindow, darkMode);
        }
        return { ok: true };
      });
      registerHandler('gitPensive:checkForUpdates', () => checkForUpdates());
      registerHandler('gitPensive:downloadUpdate', (req: UpdateDownloadRequest) =>
        downloadAndInstallUpdate(req)
      );

      mainWindow = createWindow();
      void setupAutoUpdater();

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          mainWindow = createWindow();
        }
      });
    } catch (err) {
      const detail = err instanceof Error ? err.stack || err.message : String(err);
      try {
        fs.mkdirSync(userDataDir, { recursive: true });
        fs.writeFileSync(path.join(userDataDir, 'startup-error.log'), detail, 'utf8');
      } catch {
        // ignore log write failure
      }
      dialog.showErrorBox('Git Pensive failed to start', detail);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    closeDatabaseFn?.();
  });
}
