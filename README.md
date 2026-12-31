# Git Pensive — Standalone Desktop App

**Git Pensive** is a local-first, cross-platform desktop application for visualizing multi-branch GitHub commit graphs, pull requests, CI/CD check statuses, deployments, and environment drift.

This branch (`desktop-release`) runs **100% standalone on Windows, Linux, and macOS**:
- **Zero Docker** — no containers or `docker-compose` required.
- **Zero Cloud Hosting** — no external server or hosted database to deploy or pay for.
- **Zero Open Local Ports** — the React UI communicates directly with the desktop core over secure Electron IPC.
- **Built-in Native SQLite** — all repository metadata, branches, commits, and deployments are stored locally in a single high-speed SQLite database (`WAL` mode) inside your OS application data directory.
- **Local Encrypted Token Vault** — your GitHub Personal Access Token (PAT) is encrypted at rest (`AES-256-GCM`) on your own machine and sent only directly to `https://api.github.com`.

---

## Where Your Local Data Is Stored

| Operating System | Data Directory (`gitpensive.db` & `.secret`) |
| :--- | :--- |
| **Windows** | `%APPDATA%\Git Pensive\` |
| **macOS** | `~/Library/Application Support/Git Pensive/` |
| **Linux** | `~/.config/Git Pensive/` |

---

## Option 1: Install Prebuilt Binaries (Recommended for End Users)

Prebuilt installers for **Windows**, **macOS**, and **Linux** are generated automatically by the [Build Standalone Desktop App](.github/workflows/desktop-build.yml) GitHub Actions workflow.

### Windows
1. Download `Git Pensive Setup <version>.exe` (installer) or `Git Pensive <version>.exe` (portable) from the **Releases** page (or Actions workflow artifacts).
2. Double-click the `.exe` to install or run.
3. If Windows SmartScreen displays *"Windows protected your PC"* (for unsigned community builds), click **More info** → **Run anyway**.

### macOS (Apple Silicon `arm64` & Intel `x64`)
1. Download the `.dmg` (or `.zip`) matching your Mac architecture from the **Releases** page.
2. Open the `.dmg` and drag **Git Pensive** into your **Applications** folder.
3. On first launch of an unsigned build, right-click **Git Pensive** in Applications → **Open** → **Open** (or allow it in **System Settings → Privacy & Security**).

### Linux
- **AppImage (universal — works on most distros):**
  ```bash
  chmod +x Git-Pensive-*.AppImage
  ./Git-Pensive-*.AppImage
  ```
- **Debian / Ubuntu (`.deb`):**
  ```bash
  sudo apt install ./git-pensive_*_amd64.deb
  ```

---

## Option 2: Run or Build from Source

### Prerequisites
- **Node.js 22.13+** (required for built-in native `node:sqlite`)
- **npm 10+**
- **Git**

*(No Docker, no PostgreSQL, and no C++ build tools are required.)*

### 1. Clone & Switch to `desktop-release`
```bash
git clone https://github.com/JanaGokulG/Git-Pensive.git
cd Git-Pensive
git checkout desktop-release
```

### 2. Install Dependencies
```bash
npm install
```

> **Note for npm 11+ users:** npm 11 skips postinstall scripts by default. If Electron reports that its binary is not installed, approve Electron's install script once:
> ```bash
> npm approve-scripts electron
> ```
> *(Or run `node node_modules/electron/install.js`.)*

### 3. Launch the Standalone Desktop App
```bash
npm run dev:desktop
```
This builds all workspaces (`shared`, `server`, `client`, `desktop`) and opens the native **Git Pensive** desktop window with zero servers or ports.

### 4. Run Unit & Local SQLite Tests
```bash
npm test
```

### 5. Package Native Installers Locally
Package for your current operating system (outputs are saved to `release/`):

```bash
# Windows (.exe NSIS installer + portable .exe)
npm run package:win

# macOS (.dmg + .zip for arm64 & x64)
npm run package:mac

# Linux (.AppImage + .deb)
npm run package:linux

# Unpacked directory test build (fast, no installer compression)
npm run package:dir
```

---

## Building All 3 OS Installers Automatically (GitHub Actions)

You do not need a Mac or Linux machine to produce installers for all platforms. This repository includes `.github/workflows/desktop-build.yml`:

- **Manual Build:** Open your repository on GitHub → **Actions** → **Build Standalone Desktop App** → click **Run workflow** (select branch `desktop-release`). Download the Windows, macOS, and Linux installers from the run's **Artifacts** section.
- **Publish a GitHub Release:** Push a version tag starting with `v`:
  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```
  GitHub Actions will build Windows, macOS, and Linux installers in parallel and automatically attach them to a new **GitHub Release**.

---

## Connecting Your GitHub Account

1. Launch **Git Pensive**.
2. Create a GitHub **Personal Access Token** (Classic with `repo` scope, or Fine-Grained with read access to Contents, Metadata, Pull Requests, Deployments, and Checks).
3. Paste your token into the **Token Vault** — it is validated directly against GitHub and encrypted locally on your machine.
4. Click **Add Repository** to start syncing and visualizing branches, commits, PRs, CI checks, and deployments.

