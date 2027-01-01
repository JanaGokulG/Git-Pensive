# Deploying Git Pensive (`main` Branch) on an Intranet Server

This guide explains how to deploy the Dockerized **Git Pensive** web application (`main` branch) on an internal company, lab, or campus intranet server.

---

## 1. Architecture Overview

Running `docker compose up -d --build` starts two containers on an isolated internal Docker bridge network:

| Service | Container Name | Image / Build | Exposed Port | Purpose |
| --- | --- | --- | --- | --- |
| `app` | `gitpensive-app` | Built from `Dockerfile` (Node 22 Alpine) | `${PORT:-3000}:3000` | Fastify API (`/api/*`) + built React/Vite SPA |
| `db` | `gitpensive-db` | `postgres:16-alpine` | Internal only (`5432`) | Stores synced repositories, branches, commits, deployments, and encrypted token vault |

Persistent Docker volumes:
- `gitpensive_pgdata` — PostgreSQL database files
- `gitpensive_data` — Local app data (`/data`)

---

## 2. Prerequisites

On your intranet server (Ubuntu/Debian/RHEL Linux or Windows Server):
1. **Docker Engine** (`>= 24.x`) and **Docker Compose v2** (`docker compose version`)
2. **Git** (to clone and pull updates from the `main` branch)
3. **Outbound HTTPS (`443`) to `api.github.com`** (required for GitHub PAT verification, repository sync, CI checks, PRs, and deployment sync). If your intranet uses an outbound HTTP proxy, see [Section 6](#6-corporate-proxy--offline-image-transfer).
4. **Inbound LAN port** open for users (default `3000`, or `80`/`443` if placed behind Nginx/Caddy).

---

## 3. Step-by-Step Deployment

### Step 1: Clone the `main` branch on the server
```bash
git clone -b main https://github.com/JanaGokulG/Git-Pensive.git
cd Git-Pensive
```

### Step 2: Create a production `.env` file
Create a `.env` file in the project root (next to `docker-compose.yml`). **Always replace the default password and set a strong `APP_SECRET_KEY`** before exposing the server to your LAN:

```env
# Port exposed on the intranet server
PORT=3000

# PostgreSQL credentials
POSTGRES_USER=gitpensive
POSTGRES_PASSWORD=replace_with_a_strong_random_password
POSTGRES_DB=gitpensive

# 32+ byte secret used to encrypt stored GitHub Personal Access Tokens at rest
APP_SECRET_KEY=replace_with_64_hex_chars_from_openssl_rand_hex_32
```

Generate strong secrets quickly on Linux/macOS:
```bash
openssl rand -hex 32
```
Or in PowerShell on Windows:
```powershell
-join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
```

> **Important:** Keep `APP_SECRET_KEY` backed up securely. Changing it later will require re-entering the GitHub token in the Token Vault.

### Step 3: Build and start the stack
```bash
docker compose up -d --build
```

### Step 4: Verify health
Wait a few seconds for PostgreSQL and the Fastify server to initialize, then verify:
```bash
docker compose ps
curl http://127.0.0.1:3000/api/health
```
Expected response:
```json
{"ok":true,"app":"Git Pensive","db":"connected"}
```

---

## 4. Making It Accessible on the Intranet (LAN)

By default, `docker-compose.yml` binds `PORT` (`3000`) to `0.0.0.0`, so any machine on the same network can reach it at:

```text
http://<SERVER-LAN-IP>:3000
```

### Open the firewall port (if a host firewall is active)

- **Ubuntu / Debian (`ufw`)** — restrict to your intranet subnet (example `192.168.0.0/16` or `10.0.0.0/8`):
  ```bash
  sudo ufw allow from 192.168.0.0/16 to any port 3000 proto tcp
  sudo ufw reload
  ```
- **RHEL / Rocky / Alma / CentOS (`firewalld`)**:
  ```bash
  sudo firewall-cmd --permanent --add-port=3000/tcp
  sudo firewall-cmd --reload
  ```
- **Windows Server (PowerShell as Administrator)**:
  ```powershell
  New-NetFirewallRule -DisplayName "Git Pensive Intranet" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Domain
  ```

---

## 5. Optional: Internal Domain Name & HTTPS Reverse Proxy

For a clean internal URL like `https://git-pensive.internal` (recommended so GitHub tokens and API requests are encrypted over TLS inside the LAN):

1. Point your internal DNS (or local hosts file) for `git-pensive.internal` to the server's LAN IP.
2. Bind Docker only to localhost in `docker-compose.yml` (`127.0.0.1:${PORT:-3000}:3000`) so all traffic goes through the reverse proxy.
3. Configure **Nginx** or **Caddy**:

### Option A: Nginx
```nginx
server {
    listen 80;
    server_name git-pensive.internal;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name git-pensive.internal;

    ssl_certificate     /etc/ssl/certs/git-pensive.internal.crt;
    ssl_certificate_key /etc/ssl/private/git-pensive.internal.key;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

### Option B: Caddy (internal CA HTTPS automatically)
```caddyfile
git-pensive.internal {
    tls internal
    reverse_proxy 127.0.0.1:3000
}
```

---

## 6. Corporate Proxy & Offline Image Transfer

### Behind an outbound corporate HTTP proxy
If the intranet server requires a proxy to reach `api.github.com` or `registry.npmjs.org`, pass proxy variables in `docker-compose.yml` under `app.environment` (and `build.args` if building on the server):

```yaml
    environment:
      HTTP_PROXY: http://proxy.corp.local:8080
      HTTPS_PROXY: http://proxy.corp.local:8080
      NO_PROXY: localhost,127.0.0.1,db
```

### Deploying to a server with no Docker Hub / npm access
Build the image on a connected machine, export it as a tarball, and load it on the intranet server:

```bash
# On a connected machine:
docker compose build
docker save git-pensive-app:latest postgres:16-alpine -o git-pensive-images.tar

# Copy git-pensive-images.tar, docker-compose.yml, and .env to the intranet server, then run:
docker load -i git-pensive-images.tar
docker compose up -d --no-build
```

---

## 7. Day-2 Operations (Updates, Logs & Backups)

### Update to the latest `main` release
```bash
git pull origin main
docker compose up -d --build
```
*(Your PostgreSQL data and `/data` volume are preserved across rebuilds.)*

### View live logs
```bash
docker compose logs -f app
docker compose logs -f db
```

### Backup & restore PostgreSQL
```bash
# Backup
docker exec gitpensive-db pg_dump -U gitpensive gitpensive > backup_$(date +%F).sql

# Restore
cat backup_2027-01-01.sql | docker exec -i gitpensive-db psql -U gitpensive -d gitpensive
```

### Stop or restart the service
```bash
docker compose restart app
docker compose down        # stops containers, keeps volumes intact
```

---

## 8. Intranet Security Checklist

- [ ] Set a strong, unique `POSTGRES_PASSWORD` and `APP_SECRET_KEY` in `.env` (never commit `.env` to Git).
- [ ] Keep PostgreSQL port `5432` unexposed to the host (already the default in `docker-compose.yml`).
- [ ] Restrict firewall access on port `3000` (or `443`) strictly to your intranet IP range/VLAN.
- [ ] Use HTTPS via Nginx/Caddy if users enter GitHub Personal Access Tokens from other machines on the LAN.
- [ ] Note that Git Pensive stores a single encrypted GitHub PAT in the Token Vault per deployment instance; for team-wide intranet usage, consider using a dedicated read-only service/bot GitHub PAT with minimal scopes (`repo`, `read:user`).

