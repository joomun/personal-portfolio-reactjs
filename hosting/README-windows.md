# Hosting on this Windows PC

| Service | Local port | Public address |
|---|---|---|
| Portfolio (React) | (Vercel) | https://www.noorpersonalspace.africa |
| IP monitor backend (`backend/server.js`) | 4000 | https://api.noorpersonalspace.africa |
| NEON RIFT game (`hosting/neon-rift/server.js`) | 8080 | https://game.noorpersonalspace.africa |
| Local LLM dashboard (`analysis-of-local-llm/Node Interface/server.js`) | 3100 | https://llm.noorpersonalspace.africa (admin login required) |

Caddy (ports 80/443) adds HTTPS in front of both servers. DuckDNS keeps
`noorpersonalspace.duckdns.org` on your current IP, and the `api` and `game`
records in cloud.mu are CNAMEs to it.

## One-time setup

1. **DuckDNS**: log in at duckdns.org, regenerate the token, and save the new token
   as the only line of `hosting\duckdns.token`.
2. **cloud.mu DNS**: delete the `api` A record, then add
   `api` CNAME `noorpersonalspace.duckdns.org`, `game` CNAME `noorpersonalspace.duckdns.org`
   and `llm` CNAME `noorpersonalspace.duckdns.org`.
3. **Router**: give this PC a fixed LAN IP (DHCP reservation), then forward TCP **80** and **443** to it.
4. **Node.js LTS**: install it from nodejs.org.
5. **Caddy**: download caddy.exe (Windows amd64) from caddyserver.com/download and save it as `hosting\caddy\caddy.exe`.
6. **Backend env**: create `backend\.env` with `APP_USER`, `APP_PASSWORD_HASH`, `JWT_SECRET` and `PORT=4000` (see the main README).
7. **Run the setup**: in an Administrator PowerShell, run:
   ```
   cd C:\Users\Joomun\Desktop\git\personal-portfolio-reactjs\hosting
   powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
   ```

After that, everything starts on boot, including before you log in. Your tasks are
in Task Scheduler under the **Hosting** folder, and the logs are in `hosting\logs\`.

## Local LLM dashboard

If the folder `Desktop\git\git\analysis-of-local-llm\Node Interface` exists, `setup-windows.ps1`
also creates an **LLM** task that starts the dashboard at boot on port 3100, and writes
`hosting\llm.env` (not committed) with your user folder, so the task finds LM Studio's logs and
the `lms` command even though it runs as SYSTEM. Use `-LlmDir "<path>"` if the folder moves.

- Full dashboard: http://localhost:3100 on this PC, or https://llm.noorpersonalspace.africa from anywhere
  (the **Open full dashboard** button in `/admin`). Caddy asks for the same username and password
  as `/admin`: it reads `APP_USER` and `APP_PASSWORD_HASH` from `backend\.env`. After changing the
  admin password, run `setup-windows.ps1` again (or restart Caddy) so the dashboard login follows.
  Through this address the dashboard's own controls (load, unload, download models) work too.
- Remote: the **Local LLM** section in `/admin` shows LM Studio status, loaded models, CPU/RAM/GPU,
  today's requests and speed, and errors. Its start/stop/restart buttons and logs work like the others.
- The dashboard does not start LM Studio itself. For models to be ready after a power cut, turn on
  LM Studio's own "start at login" option and Windows automatic sign-in.

## Local LLM runner and agent

The `local-llm-optmize-runner` repo runs models itself (port 3200) and has a coding agent with MCP.
Start it with its `start.cmd`, or run its `autostart.ps1` once. It is not one of the SYSTEM tasks here on
purpose, because its agent can run commands.

- On this PC: http://localhost:3200. From anywhere: https://llm.noorpersonalspace.africa/studio/
  (admin login, then the runner's own access key). From outside it can only chat and read.
- After changing `Caddyfile`, restart Caddy from `/admin`.

## Day to day

- **Play**: open https://game.noorpersonalspace.africa/?host and press HOST GAME.
  Friends open https://game.noorpersonalspace.africa and press JOIN.
- **After you edit a server**: in an admin PowerShell, run
  `Stop-ScheduledTask -TaskPath \Hosting\ -TaskName NeonRift; Start-ScheduledTask -TaskPath \Hosting\ -TaskName NeonRift`
  (use `Backend` instead of `NeonRift` for the backend).
- **Remove everything**: run `.\setup-windows.ps1 -Remove` as admin.

## If it doesn't work

- **Error on https://...**: check `hosting\logs\Caddy.log.err`. The cause is usually that ports 80/443
  aren't forwarded, or DNS doesn't point at you yet (`nslookup game.noorpersonalspace.africa`).
- **Your ISP shares your IP (CGNAT)**: if your router's WAN IP is different from https://ifconfig.me,
  outside visitors can't reach you. Use Cloudflare Tunnel instead.
- **Some home routers can't loop back** to your own public address. In that case, test from your
  phone on mobile data.

## Admin central

Open https://www.noorpersonalspace.africa/admin and sign in with the backend user
(`APP_USER` and the password whose hash is in `backend\.env`). From there you can see each service's
status, uptime and memory, check the game lobbies, HTTPS certificates and DuckDNS, read logs,
and start, stop or restart services.

Stopping the Backend or Caddy is not offered, because that would also take the admin page offline;
restarting them is fine (they come back in a few seconds). The same controls work by hand:
`.\service-control.ps1` (status as JSON) or `.\service-control.ps1 -Action restart -Name NeonRift`.

Eight wrong passwords from one IP lock that IP out for 15 minutes.

## Photo Lab

Open https://api.noorpersonalspace.africa/photos on your phone and sign in with the admin user.
Photos you add are edited on this PC (Natural, Huawei or Vivid look) and can be downloaded again.
It runs inside the Backend service (`backend/photos.js`, `photo-worker.js`, `photos.html`).

- **First time, or after pulling on a new PC**: run `npm install` in `backend`, then restart Backend.
  Until then the page says editing is not installed; everything else keeps working.
- **Where photos are kept**: `hosting\photos\` (not committed). Originals are never changed. Set
  `PHOTO_DIR=D:\Photos` in `backend\.env` to use another drive. Uploads stop below 5 GB free.
- **Delete** moves a photo to `hosting\photos\_trash`. Empty that folder by hand to free the space.
- **Formats**: JPEG, PNG and WebP up to 80 MB. No RAW (.NEF) or HEIC. Edited copies contain no
  location or camera data.
- **Sign-in** lasts 60 days and opens photos only, not the admin page. Changing `JWT_SECRET` signs everyone out.

For an app: `POST /api/login`, then `POST /api/photos/session` with that token as `Authorization: Bearer`.
Keep the token it returns and send it as Bearer to `POST /api/photos?name=DSC_0001.JPG&look=huawei`
(body = the file), `GET /api/photos` (list and status) and `GET /api/photos/<id>/edited` (download).
Sending the same file twice is safe: it returns the photo that is already there.
