import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { BrowserWindow as BrowserWindowType } from 'electron';
import type { ApiErrorPayload } from '@git-pensive/shared';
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

function setupAutoUpdater(): void {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater') as typeof import('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-downloaded', (info) => {
      const targetWin = mainWindow ?? undefined;
      void dialog
        .showMessageBox(targetWin as BrowserWindowType, {
          type: 'info',
          title: 'Update Ready',
          message: `Git Pensive ${info.version} has been downloaded.`,
          detail: 'Restart now to install the latest update, or it will install automatically when you close the app.',
          buttons: ['Restart & Update', 'Later'],
          defaultId: 0,
          cancelId: 1,
        })
        .then(({ response }) => {
          if (response === 0) {
            closeDatabaseFn?.();
            autoUpdater.quitAndInstall();
          }
        });
    });

    autoUpdater.on('error', () => {
      // Silently ignore offline or update-check errors so they never interrupt the user
    });

    void autoUpdater.checkForUpdates().catch(() => {});
  } catch {
    // Ignore if updater is unavailable in unpacked dev builds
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

      mainWindow = createWindow();
      setupAutoUpdater();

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
