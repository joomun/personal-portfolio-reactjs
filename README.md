# Personal Portfolio + Backend IP Monitor

This project contains:

- the React portfolio frontend (hosted on Vercel), including the `/game` and `/admin` pages
- the admin backend in `backend/` (login, public IP, ping, admin API)
- the NEON RIFT game server in `hosting/neon-rift/`
- the Windows hosting scripts in `hosting/` (Caddy, DuckDNS, scheduled tasks)

How it all fits together, with diagrams: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Quick start for the servers: [Start the backend and game server](#start-the-backend-and-game-server).

## Frontend setup

From the project root:

```bash
npm install
npm start
```

The app will run on:

```bash
http://localhost:3000
```

To create a production build:

```bash
npm run build
```

## Backend setup

The backend lives in `backend/` and is responsible for:

- fetching the current public IP
- refreshing it automatically
- exposing a protected `/api/public-ip` endpoint
- exposing a protected `/api/ping` endpoint
- validating a username/password with `bcryptjs`
- issuing a JWT for authenticated frontend requests

### 1) Install backend dependencies

```bash
cd backend
npm install
```

### 2) Create backend environment file

Create a `.env` file in the `backend/` directory:

```env
APP_USER=joomun
APP_PASSWORD_HASH=<bcrypt-hash>
JWT_SECRET=<long-random-secret>
PORT=4000
```

Generate the bcrypt hash:

```bash
cd backend
node -e "const bcrypt=require('bcryptjs'); console.log(bcrypt.hashSync('YourStrongPassword123', 10));"
```

Paste the generated hash into `APP_PASSWORD_HASH`.

### 3) Start the backend

For a quick test on your PC, start it by hand:

```bash
cd backend
node server.js
```

You should see `Public IP monitor running on http://localhost:4000`.
On the home server it runs as a scheduled task instead; see
[Start the backend and game server](#start-the-backend-and-game-server).

### 4) Test the endpoints

Login:

```bash
curl -X POST http://localhost:4000/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"joomun","password":"YourStrongPassword123"}'
```

Get the public IP using the token returned from the login response:

```bash
curl -H "Authorization: Bearer <token>" http://localhost:4000/api/public-ip
```

Ping a target:

```bash
curl -H "Authorization: Bearer <token>" "http://localhost:4000/api/ping?target=8.8.8.8"
```

## Frontend env for the network page

In the root project, create or update `.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:4000
REACT_APP_NETWORK_ENABLED=true
```

If you deploy the frontend to Vercel, set the backend URL to your live backend domain, for example:

```env
REACT_APP_BACKEND_URL=https://api.yourdomain.com
REACT_APP_NETWORK_ENABLED=true
```

## Domain setup for your own server

If you have your own domain, the usual setup is:

### Option A: Frontend on Vercel, backend on your server

1. Point your domain to your server IP or keep the frontend on Vercel.
2. Create a subdomain for the API, such as `api.yourdomain.com`.
3. Add an `A` record to your DNS provider:

```text
api.yourdomain.com  ->  YOUR_SERVER_PUBLIC_IP
```

4. On the server, install Nginx and Certbot.
5. Add a reverse proxy so `api.yourdomain.com` forwards to port `4000`.

Example Nginx config:

```nginx
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Then enable HTTPS:

```bash
sudo certbot --nginx -d api.yourdomain.com
```

After that, set the frontend env:

```env
REACT_APP_BACKEND_URL=https://api.yourdomain.com
```

### Option B: Frontend and backend on the same server

If the frontend is hosted on the same machine instead of Vercel:

- point `yourdomain.com` to the server IP
- configure Nginx to serve the frontend on port `80/443`
- configure a second location or subdomain for the backend API

Example:

```text
yourdomain.com        -> server public IP
api.yourdomain.com    -> server public IP
```

### DNS summary

Typical setup:

- `yourdomain.com` -> frontend (Vercel or same server)
- `api.yourdomain.com` -> backend server

This keeps the app clean and makes the backend API easier to secure.

## Important security note

Do not store the real password or raw secrets in the frontend. The frontend must only keep the JWT token after login. The backend should validate credentials and manage the public IP tracking logic.

## Start the backend and game server

On the home Windows PC, the backend, the game server, Caddy and DuckDNS run as scheduled
tasks in Task Scheduler (folder `\Hosting\`). They start at boot, before anyone logs in, and
restart by themselves 5 seconds after a crash. Full details: [hosting/README-windows.md](hosting/README-windows.md).

### First time on a PC

1. Install Node.js LTS.
2. Put `caddy.exe` in `hosting\caddy\`, your DuckDNS token in `hosting\duckdns.token`, and
   create `backend\.env` (see "Create backend environment file" above).
3. In an **Administrator** PowerShell:

   ```powershell
   cd C:\Users\Joomun\Desktop\git\personal-portfolio-reactjs\hosting
   powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
   ```

   It installs the backend packages, opens ports 80 and 443, creates the 4 tasks, starts them
   and checks the backend (port 4000) and the game server (port 8080).

### Restart after you change code

Pull or edit the code, then in an Administrator PowerShell:

```powershell
cd C:\Users\Joomun\Desktop\git\personal-portfolio-reactjs\hosting
.\service-control.ps1 -Action restart -Name Backend
.\service-control.ps1 -Action restart -Name NeonRift
```

Or sign in at https://www.noorpersonalspace.africa/admin and press Restart on the service.

| Service | Restart after editing |
|---|---|
| `Backend` | `backend/server.js`, `backend/admin.js`, `backend/.env` |
| `NeonRift` | `hosting/neon-rift/server.js` or `neon_rift.html` (also pushes a live update to the Android app) |
| `Caddy` | `hosting/Caddyfile` |
| `LLM` | the local LLM dashboard (`analysis-of-local-llm`) or `hosting/llm.env` |

If `backend/package.json` changed, run `npm install` in `backend` first.

### Check that it works

```powershell
.\service-control.ps1                                   # status of every service, as JSON
Invoke-WebRequest http://127.0.0.1:4000/api/health      # backend
Invoke-WebRequest http://127.0.0.1:8080/lobbies         # game server
Invoke-WebRequest http://127.0.0.1:3100/api/health      # local LLM dashboard
```

Public checks: https://api.noorpersonalspace.africa/api/health and
https://game.noorpersonalspace.africa. Logs are in `hosting\logs\` (`Backend.log.err`,
`NeonRift.log.err`, `Caddy.log.err`, `duckdns.log`).

### Run the servers by hand (without the tasks)

Useful for debugging. Stop the services first so the ports are free (Administrator PowerShell, in `hosting`):

```powershell
.\service-control.ps1 -Action stop -Name Backend
.\service-control.ps1 -Action stop -Name NeonRift
```

Then, from the repo folder, start each server in its own PowerShell window:

```powershell
cd backend;            node server.js         # window 1: http://localhost:4000
cd hosting\neon-rift;  node server.js 8080    # window 2: http://localhost:8080
```

Press Ctrl+C in a window to stop that server.

Start them again afterwards with `.\service-control.ps1 -Action start -Name Backend` (and `NeonRift`).

### Remove everything

`.\setup-windows.ps1 -Remove` in an Administrator PowerShell removes the tasks and firewall rules.
