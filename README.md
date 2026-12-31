<p align="center">
  <img src="./client/public/logo.svg" alt="Docklight logo" width="128" height="128">
</p>

# Docklight

A minimal, self-hosted web UI for managing a single-node Dokku server.

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/Node-22.5%2B-339933?logo=node.js&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-1.x-000000?logo=bun&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)

## Motivation

Dokku is powerful but CLI-driven. For solo developers and small teams:

- Non-technical teammates can't use it
- Managing apps via SSH is inconvenient
- No centralized visual overview
- Dokku Pro is expensive for small VPS use cases

Docklight fills the gap — a lightweight, self-hosted UI that wraps the Dokku CLI.

## Overview

Dokku is powerful, but primarily CLI-driven. Docklight adds a lightweight web interface so you can manage apps, databases, domains, SSL, and operational visibility from one place.

Architecture:

```
Browser -> React SPA -> Express API -> Shell Exec -> Dokku CLI -> Docker
```

Docklight is designed to run on the same VPS as Dokku.

For moving workloads to a new VPS, use the [per-app migration runbook](docs/app-migration.md).
The read-only inventory CLI helps identify coverage gaps and shared database links;
it does not execute migration, backup, restore, cleanup or DNS changes.

## ✨ Features

- Dashboard with app status, domains, last deploy, and VPS health (CPU, memory, disk) with warning/critical thresholds.
- One-click server cleanup from the dashboard for operators and admins: **Clean unused** runs `dokku cleanup` (removes unused containers and images); **Purge build caches** runs `dokku repo:purge-cache` across all apps when disk is warning or critical (does not remove volumes or run `repo:gc`).
- App management: restart, rebuild, scale, config vars, and domains.
- Real-time app status updates via WebSocket push notifications.
- Live app logs over WebSocket.
- Git integration: deploy apps from remote repositories.
- Server settings configuration via UI.
- Database management: list, create, link/unlink, destroy.
- SSL management with Let's Encrypt.
- Audit logs for command history, filtering, and export (JSON/CSV).
- Command transparency: exact CLI command, exit code, stdout/stderr.
- Enhanced health checks with Dokku connectivity and database status.
- Per-user authentication with password, optional TOTP two-factor authentication, recovery codes, and JWT sessions.
- Role-based access with optional per-user allow or deny rules for all apps or one named app.

## 🧱 Tech Stack

| Layer      | Stack                                 |
| ---------- | ------------------------------------- |
| Backend    | Node.js, Express, TypeScript          |
| Frontend   | React, Vite, Tailwind CSS, TypeScript |
| Database   | SQLite (`node:sqlite`)                |
| Realtime   | WebSocket (`ws`)                      |
| Auth       | JWT (`jsonwebtoken`)                  |
| Deployment | Docker, Dokku                         |

## 🚀 Getting Started

### Installation

#### One-line install (fresh VPS — installs Dokku + Docklight)

On a fresh Ubuntu/Debian VPS, run as root:

```bash
curl -fsSL https://raw.githubusercontent.com/jellydn/docklight/main/scripts/install.sh | sudo bash
```

With a custom domain, HTTPS, and your public SSH key pre-registered for `git push` access:

```bash
curl -fsSL https://raw.githubusercontent.com/jellydn/docklight/main/scripts/install.sh \
  | sudo DOMAIN=docklight.example.com \
         ENABLE_HTTPS=1 LETSENCRYPT_EMAIL=you@example.com \
         ADMIN_SSH_KEY_URL=https://sshid.io/your-handle \
         bash
```

The installer will:

1. Install Dokku (if not already present)
2. Create the `docklight` app and persistent storage
3. Configure the container → host SSH bridge for the Dokku CLI
4. Generate a `JWT_SECRET`
5. Deploy Docklight from this repo
6. Create an initial admin user and print the password
7. (Optional) Register your public key with Dokku so you can `git push dokku main` and `ssh dokku@<ip>` without a password

Available env vars: `APP_NAME`, `DOMAIN`, `REPO_URL`, `BRANCH`, `DOKKU_VERSION`, `ENABLE_HTTPS`, `LETSENCRYPT_EMAIL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SSH_KEY_URL`, `ADMIN_SSH_KEY`, `GLOBAL_DOMAIN`.

> By default the installer sets Dokku's **global vhost** to `<ip>.sslip.io`, so any future app you create (Docklight or otherwise) gets a usable URL like `<app>.<ip>.sslip.io` out of the box — instead of inheriting the provider's system hostname (e.g. `*.contaboserver.net`). Override with `GLOBAL_DOMAIN=apps.yourdomain.com`, or pass `GLOBAL_DOMAIN=` (empty) to keep Dokku's auto-detected value.

**Already installed without `ADMIN_SSH_KEY_URL`?** Add your key from your laptop:

```bash
# Single key from a local file
cat ~/.ssh/id_ed25519.pub \
  | ssh root@<server-ip> "sudo -u dokku dokku ssh-keys:add admin"

# Single key from sshid.io / github.com/<user>.keys
curl -fsSL https://sshid.io/your-handle \
  | ssh root@<server-ip> "sudo -u dokku dokku ssh-keys:add admin"
```

> **Multiple keys?** `dokku ssh-keys:add` accepts **one key per call**. If `https://sshid.io/<handle>` or `https://github.com/<user>.keys` returns several lines, pipe them in individually under distinct names (`admin-laptop`, `admin-desktop`, …), or — easier — re-run the installer with `ADMIN_SSH_KEY_URL=…`, which loops over every line and registers them as `admin`, `admin-2`, `admin-3`, ….

> **Still getting `dokku@<host>'s password:` after adding a key?** Your local key probably doesn't match what was registered (common when `ADMIN_SSH_KEY_URL` published a key from another machine). See [docs/deployment.md → SSH still prompts for a password](docs/deployment.md#ssh-dokkuserver-still-prompts-for-a-password) for the 3-step debug + fix.

#### Manual deploy to existing Dokku

```bash
# On your Dokku server
dokku apps:create docklight
dokku config:set docklight JWT_SECRET=your-secure-random-secret

# From your local machine
git remote add dokku dokku@<your-server-ip>:docklight
git push dokku main
```

Full guide: [docs/deployment.md](docs/deployment.md)

### Uninstall

To completely remove Docklight, Dokku, and all associated data from a VPS, run as root:

```bash
curl -fsSL https://raw.githubusercontent.com/jellydn/docklight/main/scripts/uninstall.sh | sudo bash
```

The script stops the Docklight app, removes the auto-update timer (if any), destroys the Dokku app, purges Dokku and herokuish packages, removes `/home/dokku`, `/var/lib/dokku`, and `/var/log/dokku`, and deletes the `dokku` user.

**WARNING:** This is destructive — it removes all apps, databases, SSL certs, and configs. Interactive confirmation is required unless `CONFIRM=1` is set.

| Variable        | Description                             | Default     |
| --------------- | --------------------------------------- | ----------- |
| `APP_NAME`      | Dokku app name to destroy               | `docklight` |
| `REMOVE_DOCKER` | Also purge Docker (`1`/`0`)             | `0`         |
| `CONFIRM`       | Skip interactive confirmation (`1`/`0`) | `0`         |

#### From Source (Local Development)

```bash
# Install dependencies
cd server && bun install
cd ../client && bun install
cd ..

# Required env
export JWT_SECRET=dev-secret-change-in-production

# Terminal 1
cd server && bun run dev

# Terminal 2
cd client && bun run dev
```

The client proxies `/api` to `http://localhost:3001`. If you run the server on another port, for example `PORT=3099 bun run dev`, start the client with `DOCKLIGHT_API_URL=http://localhost:3099 bun run dev`.

**First-time setup**: After starting the server, create an admin user:

```bash
cd server
npx tsx createUser.ts admin your-password-here
```

Then open http://localhost:5173 and log in with the credentials you created.

Or use `just`:

```bash
just install
just server-dev
just client-dev
```

### Amp orbs

`.agents/setup` prepares the orb before Amp saves a project snapshot. It installs
Bun 1.4.2, a compatible Node.js runtime when needed, `just`, both projects'
dependencies from their lockfiles, and Playwright Chromium. Installed tools,
dependencies, and browser downloads are retained in the snapshot. Repeated setup
runs use the existing packages and caches; no custom cache marker is needed.

`.agents/resume` checks that the tools and dependencies are present. It does not
install packages or start servers. Neither script creates users, copies production
environment settings, or connects to a Dokku host. SQLite needs no separate service.
Real Dokku actions still require a reachable host and SSH credentials.

To check the lifecycle scripts manually, run `.agents/setup` twice, then
`.agents/resume`. These files must reach the Amp project's default branch before
new orbs can use them.

## 🛠️ Build Commands

```bash
# Show available commands
just

# Install dependencies
just install

# Run dev servers
just server-dev
just client-dev

# Quality checks
just lint
just format
just typecheck
just test

# Build
just build
```

## 🔧 Environment Variables

| Variable                            | Required                       | Description                                                                                                   |
| ----------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET`                        | Yes (in production)            | JWT signing secret                                                                                            |
| `DOCKLIGHT_2FA_ENCRYPTION_KEY`      | No                             | Secret used to encrypt TOTP keys; defaults to `JWT_SECRET`. Set it before enrollment and do not rotate it without disabling 2FA first. |
| `DOCKLIGHT_DOKKU_SSH_TARGET`        | No (recommended in production) | Container-reachable Dokku SSH target (e.g. `dokku@172.17.0.1`); the public IP may not work from inside Docker |
| `DOCKLIGHT_DOKKU_SSH_KEY_PATH`      | No                             | Private key path inside container                                                                             |
| `DOCKLIGHT_DOKKU_SSH_OPTS`          | No                             | Extra SSH options                                                                                             |
| `PORT`                              | No                             | Server port (default `3001`)                                                                                  |
| `DOCKLIGHT_RATE_LIMIT_WINDOW_MS`    | No                             | Rate limit window in ms (default `900000` = 15 min)                                                           |
| `DOCKLIGHT_AUTH_MAX_REQUESTS`       | No                             | Max auth login requests per window (default `5`, dev: `1000`)                                                 |
| `DOCKLIGHT_AUTH_CHECK_MAX_REQUESTS` | No                             | Max auth check requests per window (default `300`, dev: `10000`)                                              |
| `DOCKLIGHT_COMMAND_WINDOW_MS`       | No                             | Command rate limit window in ms (default `60000` = 1 min)                                                     |
| `DOCKLIGHT_COMMAND_MAX_REQUESTS`    | No                             | Max command executions per window per user (default `30`, dev: `1000`)                                        |
| `DOCKLIGHT_ADMIN_MAX_REQUESTS`      | No                             | Max admin API requests per window (default `30`, dev: `1000`)                                                 |
| `DOCKLIGHT_APP_URL`                 | Yes (if reset email enabled)   | App URL used to build password reset links (e.g. `https://docklight.example.com`). Required when `RESEND_API_KEY` is configured. |
| `RESEND_API_KEY`                    | No                             | API key for Resend email delivery service (required for password reset emails)                                |
| `RESEND_FROM_EMAIL`                 | No                             | Sender email address for password reset emails (e.g. `Docklight <no-reply@yourdomain.com>`)                    |

### One-line installer env vars

These are only used by `scripts/install.sh` (the one-line install):

| Variable                   | Required            | Description                                                                  |
| -------------------------- | ------------------- | ---------------------------------------------------------------------------- |
| `APP_NAME`                 | No                  | Dokku app name (default `docklight`)                                         |
| `DOMAIN`                   | No                  | Custom domain (default `<ip>.sslip.io`)                                      |
| `REPO_URL`                 | No                  | Git repo to deploy (default this repo)                                       |
| `BRANCH`                   | No                  | Branch to deploy (default `main`)                                            |
| `DOKKU_VERSION`            | No                  | Dokku version to install (default `v0.35.20`)                                |
| `ENABLE_HTTPS`             | No                  | Run Let's Encrypt after deploy (`1`/`0`, default `0`)                        |
| `LETSENCRYPT_EMAIL`        | If `ENABLE_HTTPS=1` | Email for Let's Encrypt                                                      |
| `ADMIN_USERNAME`           | No                  | Initial admin username (default `admin`)                                     |
| `ADMIN_PASSWORD`           | No                  | Initial admin password (default auto-generated)                              |
| `ADMIN_SSH_KEY_URL`        | No                  | URL returning operator's SSH public key (e.g. `https://sshid.io/<handle>`)   |
| `ADMIN_SSH_KEY`            | No                  | Inline SSH public key content (alternative to URL)                           |
| `GLOBAL_DOMAIN`            | No                  | Override Dokku global vhost (default `<ip>.sslip.io`, empty to keep current) |
| `ENABLE_AUTO_UPDATE`       | No                  | Install a systemd timer for automatic updates (`1`/`0`, default `0`)         |
| `AUTO_UPDATE_SCHEDULE`     | No                  | systemd `OnCalendar` value (default `daily`)                                 |
| `AUTO_UPDATE_REPO_URL`     | No                  | Git repo for auto-update (default `REPO_URL`)                                |
| `AUTO_UPDATE_BRANCH`       | No                  | Branch for auto-update (default `BRANCH`)                                    |
| `AUTO_UPDATE_KEEP_BACKUPS` | No                  | Number of DB backups to keep (default `5`)                                   |

## 🔒 Security Notes

Docklight executes Dokku commands on your server.

- Always set a strong `JWT_SECRET`.
- Always expose Docklight behind HTTPS.
- Keep SSH fallback access to your server.
- Command execution is restricted to an allowlist.
- Create admin users via CLI or database for access.

### Two-factor authentication

Each user can open **Security** after login and enroll an authenticator app. Scan the QR code, confirm a six-digit code, and save the recovery codes outside Docklight. Each recovery code can be used once in place of an authenticator code.

Disabling two-factor authentication requires the account password. TOTP secrets are encrypted at rest with `DOCKLIGHT_2FA_ENCRYPTION_KEY`, or with `JWT_SECRET` when no separate key is set. Configure a stable `DOCKLIGHT_2FA_ENCRYPTION_KEY` before users enroll if JWT signing keys rotate independently.

### Granular permissions

Admins can open **Users**, select **Permissions** for an account, and add allow or deny rules for apps, databases, installed-plugin visibility, global configuration, and user management. Leave the scope empty for all resources of the selected type, or use an exact app, database, plugin, or username. A named rule takes priority over an all-resource rule. When no rule matches, existing roles apply. Administrators retain full access, and only administrators can change permission rules, change roles, or modify administrator accounts.

Database create, update (link/unlink), and delete are separate permissions. Link/unlink also requires update access to the target app, for JSON and streaming requests. Database read access does not grant connection credentials; those require database update access. App read restrictions apply to lists, details, log WebSockets, and live events. Global configuration has no named scope: read permits viewing settings, and update permits changing the server connection and testing SSH. Treat configuration update as a high-trust grant. Plugin permissions control the existing read-only plugin list; no plugin mutation API is exposed. User scopes use usernames; delegated account management cannot create administrators or change roles. Rule replacement is atomic and recorded in the audit trail. Existing app-only API payloads remain valid and default to the apps resource.

Global command history can contain output from several resources. Non-administrators with any explicit read denial cannot access recent command history or command audit logs. This prevents those logs from exposing restricted resources. Role-only access is unchanged.

## 📦 Project Structure

```text
docklight/
├── client/           # React + Vite frontend
├── server/           # Express + TypeScript backend
├── docs/             # Documentation (deployment, etc.)
├── .github/workflows # CI/CD workflows
└── justfile          # Task runner commands
```

## 🧪 Dokku Command Coverage

| Category  | Commands                                                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Apps      | `apps:list`, `apps:create`, `apps:destroy`, `ps:report`, `ps:restart`, `ps:stop`, `ps:start`, `ps:rebuild`, `ps:scale`                        |
| Config    | `config:show`, `config:set`, `config:unset`                                                                                                   |
| Domains   | `domains:report`, `domains:add`, `domains:remove`                                                                                             |
| Git       | `git:report`, `git:sync --build`                                                                                                              |
| Logs      | `logs <app> -t -n <lines>`                                                                                                                    |
| Databases | `plugin:list`, `<plugin>:list`, `<plugin>:links`, `<plugin>:create`, `<plugin>:link`, `<plugin>:unlink`, `<plugin>:destroy`                   |
| Plugins   | `plugin:list`, `plugin:install`, `plugin:enable`, `plugin:disable`, `plugin:uninstall`                                                        |
| SSL       | `letsencrypt:report`, `letsencrypt:ls`, `certs:report`, `letsencrypt:set <app> email <email>`, `letsencrypt:enable`, `letsencrypt:auto-renew` |
| Server    | `cleanup`, `repo:purge-cache`                                                                                                                 |

## 🤝 Contributing

Contributions are welcome. Please read our contributing guidelines before submitting PRs.

## 📜 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

👤 **Dung Huynh**

- Website: [https://productsway.com](https://productsway.com)
- Twitter: [@jellydn](https://twitter.com/jellydn)
- GitHub: [@jellydn](https://github.com/jellydn)

## Show your support

Give a ⭐️ if this project helped you!

[![kofi](https://img.shields.io/badge/Ko--fi-F16061?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/dunghd)
[![paypal](https://img.shields.io/badge/PayPal-00457C?style=for-the-badge&logo=paypal&logoColor=white)](https://paypal.me/dunghd)
[![buymeacoffee](https://img.shields.io/badge/Buy_Me_A_Coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/dunghd)
