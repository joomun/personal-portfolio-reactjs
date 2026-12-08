# NEON RIFT architecture

This is how the website, the game, the Android app and the home server fit together.
GitHub draws the diagrams below (they are Mermaid code blocks).

Repos:

- **personal-portfolio-reactjs** (this repo): the portfolio website, the admin backend, the game server and the Windows hosting scripts.
- **neon android**: the Capacitor app that wraps the game for Google Play. See its `docs/ARCHITECTURE.md`.

## 1. The whole system

```mermaid
flowchart LR
  subgraph Players
    WEB["Web browser<br/>desktop or phone"]
    APP["Android app<br/>Capacitor shell"]
  end

  subgraph Cloud["Internet services"]
    VERCEL["Vercel<br/>noorpersonalspace.africa<br/>/game, /admin, app-ads.txt"]
    PLAY["Google Play<br/>closed testing, updates"]
    ADMOB["AdMob<br/>banner, interstitial, rewarded, consent"]
    DNS["cloud.mu DNS<br/>api, game = CNAME"]
    DUCK["DuckDNS<br/>noorpersonalspace.duckdns.org"]
  end

  subgraph PC["Home Windows PC"]
    ROUTER["Router<br/>forwards TCP 80, 443"]
    CADDY["Caddy :80/:443<br/>HTTPS certificates"]
    GAME["Game server :8080<br/>hosting/neon-rift/server.js"]
    BACK["Admin backend :4000<br/>backend/server.js + admin.js"]
    UPD["DuckDNS task<br/>every 5 min"]
    LLMD["LLM dashboard :3100<br/>analysis-of-local-llm"]
    LMS["LM Studio / Bionic<br/>model API :1234"]
  end

  WEB -->|"page"| VERCEL
  WEB -->|"game + WebSocket"| ROUTER
  APP -->|"install"| PLAY
  APP -->|"ads"| ADMOB
  APP -->|"WebSocket, live update"| ROUTER
  VERCEL -.->|"/admin calls api.*"| ROUTER
  DNS --> DUCK
  UPD -->|"current IP"| DUCK
  ROUTER --> CADDY
  CADDY -->|"game.*"| GAME
  CADDY -->|"api.*"| BACK
  CADDY -->|"llm.* (login)"| LLMD
  BACK -->|"announcements, lobbies, stats"| GAME
  BACK -->|"LLM status"| LLMD
  LLMD --> LMS
```

| Name | Runs on | Public address | Local port |
|---|---|---|---|
| Portfolio site (React) | Vercel | https://www.noorpersonalspace.africa | |
| Game server | Home PC | https://game.noorpersonalspace.africa | 8080 |
| Admin backend | Home PC | https://api.noorpersonalspace.africa | 4000 |
| Caddy | Home PC | both names above | 80, 443 |
| Local LLM dashboard | Home PC | https://llm.noorpersonalspace.africa (admin login) | 3100 |

Only ports 80 and 443 are open in the Windows firewall and forwarded by the router.
Ports 4000 and 8080 are reachable only through Caddy.

## 2. How a request reaches the PC

```mermaid
flowchart LR
  U["Player types<br/>game.noorpersonalspace.africa"] --> D1["cloud.mu DNS<br/>CNAME"]
  D1 --> D2["DuckDNS<br/>home public IP"]
  D2 --> R["Router<br/>port 443"]
  R --> C["Caddy<br/>HTTPS ends here"]
  C --> G["127.0.0.1:8080<br/>game server"]
```

The PC's public IP changes. The DuckDNS task (`hosting/duckdns-update.ps1`) sends the
current IP to DuckDNS every 5 minutes, and both domains are CNAMEs to DuckDNS, so they follow.

## 3. Processes on the PC

```mermaid
flowchart TB
  BOOT["Windows boots<br/>no login needed"] --> TS["Task Scheduler<br/>folder Hosting"]
  TS --> T1["Task Backend"]
  TS --> T2["Task NeonRift"]
  TS --> T3["Task Caddy"]
  TS --> T4["Task DuckDNS<br/>every 5 min"]
  TS --> T5["Task LLM"]
  T5 --> RF5["run-forever.ps1<br/>env from llm.env"] --> N5["node server.js<br/>LLM dashboard :3100"]
  T1 --> RF1["run-forever.ps1"] --> N1["node server.js<br/>backend :4000"]
  T2 --> RF2["run-forever.ps1"] --> N2["node server.js 8080<br/>game :8080"]
  T3 --> RF3["run-forever.ps1"] --> N3["caddy run<br/>Caddyfile"]
  T4 --> P4["duckdns-update.ps1"]
  N1 -->|"status, restart"| SC["service-control.ps1"]
  SC -.-> TS
```

- All tasks run as SYSTEM and start at boot. `hosting/setup-windows.ps1` creates them.
- `run-forever.ps1` restarts a program 5 seconds after it exits, so a crash fixes itself.
- Logs go to `hosting/logs/<Name>.log`, `.log.out` and `.log.err`.
- The admin page restarts services by calling `service-control.ps1` through the backend.

## 4. A multiplayer match

The host player's game runs the match. The server only creates rooms and relays messages.

```mermaid
sequenceDiagram
  participant H as Host player
  participant S as Game server (relay)
  participant P as Other player
  H->>S: WebSocket open (permessage-deflate)
  H->>S: hello role=host
  S-->>H: welcome + room code
  P->>S: WebSocket open
  P->>S: hello role=join, room code
  S-->>H: peer joined
  loop Every frame
    H->>S: game snapshot (JSON)
    S-->>P: snapshot, compressed once per broadcast
    P->>S: inputs
    S-->>H: inputs
  end
  P->>S: ping every 2 s
  S-->>P: pong (answered by the server, never relayed)
```

- Up to 10 players per room. Open rooms are listed at `/lobbies`.
- Solo games never use the server, except one `/stat?e=solo` beacon for statistics.

## 5. Announcements and the offline notice

```mermaid
sequenceDiagram
  participant A as You on /admin (Vercel)
  participant B as Admin backend :4000
  participant G as Game server :8080
  participant C as Game (web or app)
  A->>B: POST /api/admin/announcement (JWT)
  B->>G: POST /announcement (local only)
  G->>G: save announcement.json
  C->>G: GET /announcement
  G-->>C: text, level, end time
  Note over C: No answer in 7 s means "Server offline. Solo still works."
```

## 6. Android live updates

```mermaid
sequenceDiagram
  participant App as App loader (www/index.html)
  participant G as Game server
  App->>G: GET /app/game-version
  G-->>App: v (file time), shellMin, bytes
  alt server copy is newer and shell is compatible
    App->>G: GET /app/game.html
    App->>App: cache it, run it
  else offline, older, or fails to start in 12 s
    App->>App: run bundled game.html
  end
```

Editing `hosting/neon-rift/neon_rift.html` and restarting the NeonRift task updates the game
in every app without a Google Play release. Changes to the shell, plugins or ads still need a
new AAB.

## 7. Endpoints

**Game server** (`hosting/neon-rift/server.js`, port 8080)

| Path | Method | Who uses it |
|---|---|---|
| `/` | GET | Web players: the game page |
| WebSocket upgrade | | Rooms, relay, ping/pong |
| `/lobbies` | GET | Lobby list, admin page |
| `/stats` | GET | Admin page: players, traffic, compression |
| `/stat?e=solo` or `?e=app` | GET | Play beacons |
| `/announcement` | GET | Game on web and in the app |
| `/announcement` | POST, DELETE | Admin backend only (local requests) |
| `/app/game-version` | GET | Android loader |
| `/app/game.html` | GET | Android loader |

**Admin backend** (`backend/server.js`, `backend/admin.js`, port 4000)

| Path | Method | Auth |
|---|---|---|
| `/api/health` | GET | none |
| `/api/login` | POST | user + password, returns a JWT (8 failures lock the IP for 15 min) |
| `/api/public-ip`, `/api/ping` | GET | JWT |
| `/api/admin/status` | GET | JWT |
| `/api/admin/services/:name/:action` | POST | JWT |
| `/api/admin/analytics` | GET | JWT |
| `/api/admin/announcement` | GET, POST, DELETE | JWT |
| `/api/admin/llm` | GET | JWT (read-only summary from the LLM dashboard) |
| `/api/admin/logs/:name` | GET | JWT |

## 8. Files that never go in git

`backend/.env`, `hosting/duckdns.token`, `hosting/caddy/caddy.exe`,
`hosting/neon-rift/announcement.json`, `hosting/llm.env`, `hosting/logs/`, and the Android keystore (`.jks`).

## 9. Weak spots

- Everything online depends on one PC. If it is off, asleep or offline, multiplayer, the
  admin page and live updates stop; solo still works. BIOS "Restore on AC power loss: Power on"
  and the no-sleep power plan reduce this.
- If the ISP puts the connection behind CGNAT, port forwarding stops working. Cloudflare
  Tunnel is the fallback.
