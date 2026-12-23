import React, { useCallback, useEffect, useRef, useState } from "react";
import { Container } from "react-bootstrap";
import {
  FaServer,
  FaGamepad,
  FaLock,
  FaGlobe,
  FaSyncAlt,
  FaPlay,
  FaStop,
  FaRedo,
  FaSignOutAlt,
  FaTerminal,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaChartBar,
  FaBullhorn,
  FaBrain,
  FaExternalLinkAlt,
  FaTrophy,
} from "react-icons/fa";
import "./Admin.css";

const API = (() => {
  if (process.env.REACT_APP_BACKEND_URL) return process.env.REACT_APP_BACKEND_URL.replace(/\/$/, "");
  if (typeof window !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    return "http://localhost:4000";
  }
  return "https://api.noorpersonalspace.africa";
})();
const LLM_URL = (process.env.REACT_APP_LLM_URL || "https://llm.noorpersonalspace.africa").replace(/\/$/, "");
const TOKEN_KEY = "admin-token";
const REFRESH_MS = 5000;

const SERVICE_INFO = {
  Backend: { icon: <FaServer />, label: "Backend API", desc: "This admin API and the IP monitor · port 4000" },
  NeonRift: { icon: <FaGamepad />, label: "NEON RIFT server", desc: "Game page and lobby relay · port 8080" },
  Caddy: { icon: <FaLock />, label: "Caddy (HTTPS)", desc: "Certificates and routing for api.* and game.* · ports 80/443" },
  DuckDNS: { icon: <FaGlobe />, label: "DuckDNS updater", desc: "Keeps the domain on your home IP · every 5 minutes" },
  LLM: { icon: <FaBrain />, label: "Local LLM dashboard", desc: "LM Studio monitor (analysis-of-local-llm) · port 3100" },
};

const MODE_NAMES = { coop: "Co-op", pvp: "Deathmatch", fps: "Rift FPS", mix: "Rift Royale" };

const ACTION_INFO = {
  start: { icon: <FaPlay />, label: "Start", confirm: null },
  stop: { icon: <FaStop />, label: "Stop", confirm: "Stop {name}? Players in a lobby will be disconnected." },
  restart: { icon: <FaRedo />, label: "Restart", confirm: "Restart {name}? It will be offline for a few seconds." },
};

function since(iso) {
  if (!iso) return "—";
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}

function fmtTime(iso) {
  return iso ? new Date(iso).toLocaleString() : "—";
}

async function api(path, { token, method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function Pill({ tone, children }) {
  const Icon = tone === "ok" ? FaCheckCircle : tone === "warn" ? FaExclamationTriangle : FaTimesCircle;
  return (
    <span className={`adm-pill adm-pill--${tone}`}>
      <Icon /> {children}
    </span>
  );
}

/* ---------------------------------------------------------------- login */

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api("/api/login", { method: "POST", body: { username, password } });
      onLogin(data.token);
    } catch (err) {
      setError(err.message === "Failed to fetch" ? "Cannot reach the backend. Is the PC on?" : err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-login adm-card" onSubmit={submit}>
      <div className="adm-login-icon">
        <FaLock />
      </div>
      <h1>Admin central</h1>
      <p>Sign in to monitor and control the game host.</p>
      <label>
        Username
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>
      {error && <div className="adm-error">{error}</div>}
      <button className="adm-btn adm-btn--primary" type="submit" disabled={busy}>
        {busy ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

/* ---------------------------------------------------------------- service card */

function ServiceCard({ svc, allowed, pending, onAction }) {
  const info = SERVICE_INFO[svc.name] || { label: svc.name, desc: "" };
  const isJob = svc.name === "DuckDNS";
  let tone = "bad";
  let label = "Stopped";
  if (!svc.installed) label = "Not installed";
  else if (isJob) {
    if (svc.taskState === "Disabled") label = "Paused";
    else if (svc.running) { tone = "ok"; label = "Healthy"; }
    else { tone = "warn"; label = `Last run failed (${svc.lastResult})`; }
  } else if (svc.running) { tone = "ok"; label = "Running"; }
  else if (svc.taskState === "Running") { tone = "warn"; label = "Restarting"; }

  return (
    <div className="adm-card adm-svc">
      <div className="adm-svc-head">
        <div className="adm-svc-icon">{info.icon}</div>
        <div className="adm-svc-title">
          <h3>{info.label}</h3>
          <Pill tone={tone}>{label}</Pill>
        </div>
      </div>
      <small className="adm-svc-desc">{info.desc}</small>

      <dl className="adm-stats">
        {isJob ? (
          <>
            <div><dt>Last run</dt><dd>{fmtTime(svc.lastRun)}</dd></div>
            <div><dt>Next run</dt><dd>{fmtTime(svc.nextRun)}</dd></div>
          </>
        ) : (
          <>
            <div><dt>Uptime</dt><dd>{svc.running ? since(svc.started) : "—"}</dd></div>
            <div><dt>Memory</dt><dd>{svc.memoryMB != null ? `${svc.memoryMB} MB` : "—"}</dd></div>
            <div><dt>PID</dt><dd>{svc.pid || "—"}</dd></div>
          </>
        )}
      </dl>

      <div className="adm-actions">
        {(allowed || []).map((a) => (
          <button
            key={a}
            type="button"
            className={`adm-btn adm-btn--${a}`}
            disabled={!!pending}
            onClick={() => onAction(svc.name, a)}
          >
            {pending === a ? <FaSyncAlt className="adm-spin" /> : ACTION_INFO[a].icon}
            {isJob && a === "start" ? "Update now" : isJob && a === "stop" ? "Pause" : ACTION_INFO[a].label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- analytics */

const METRICS = [
  { key: "visitors", label: "Unique visitors" },
  { key: "views", label: "Page visits" },
  { key: "app", label: "Android app opens" },
  { key: "solo", label: "Solo runs" },
  { key: "matches", label: "Matches started" },
  { key: "lobbies", label: "Lobbies created" },
  { key: "joins", label: "Players joined" },
  { key: "peak", label: "Most online at once" },
];

function lastDays(today, n) {
  const [y, m, d] = today.split("-").map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}

function Analytics({ token, onAuthError }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [metric, setMetric] = useState("visitors");

  const load = useCallback(async () => {
    try {
      const d = await api("/api/admin/analytics", { token });
      if (d.ok) {
        setData(d);
        setError("");
      } else setError(d.message);
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    }
  }, [token, onAuthError]);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 30000);
    return () => clearInterval(t);
  }, [load]);

  if (!data) {
    return (
      <section className="adm-card">
        <h2><FaChartBar /> Players &amp; traffic</h2>
        <p className="adm-muted">{error || "Loading statistics..."}</p>
      </section>
    );
  }

  const today = data.days[data.today] || {};
  const days = lastDays(data.today, 14).map((k) => ({ k, v: (data.days[k] || {})[metric] || 0 }));
  const max = Math.max(1, ...days.map((d) => d.v));
  const tiles = METRICS.map((m) => ({
    ...m,
    today: today[m.key] || 0,
    total: m.key === "peak" ? data.peak.count : data.totals[m.key] || 0,
  }));

  return (
    <section className="adm-card">
      <div className="adm-section-head">
        <h2><FaChartBar /> Players &amp; traffic</h2>
        <span className="adm-live">
          <i /> {data.live.players} online now · {data.live.lobbies} {data.live.lobbies === 1 ? "lobby" : "lobbies"}
          {data.live.playing ? ` · ${data.live.playing} in a match` : ""}
        </span>
      </div>

      <div className="adm-tiles">
        {tiles.map((t) => (
          <button
            type="button"
            key={t.key}
            className={"adm-tile" + (metric === t.key ? " on" : "")}
            onClick={() => setMetric(t.key)}
          >
            <span>{t.label}</span>
            <b>{t.today}</b>
            <small>{t.key === "peak" ? `record ${t.total}` : `${t.total} all time`}</small>
          </button>
        ))}
      </div>

      <div className="adm-chart" aria-label={`${METRICS.find((m) => m.key === metric).label}, last 14 days`}>
        {days.map((d) => (
          <div key={d.k} className={"adm-bar" + (d.k === data.today ? " today" : "")}>
            <em>{d.v || ""}</em>
            <div style={{ height: `${(d.v / max) * 100}%` }} />
            <small>{d.k.slice(8)}/{d.k.slice(5, 7)}</small>
          </div>
        ))}
      </div>
      <p className="adm-muted">
        Today is the highlighted bar. Click a number above to chart it. Counting since{" "}
        {new Date(data.since).toLocaleDateString()} · bots are ignored and visitors are counted once per day.
      </p>
      {data.traffic && data.traffic.uncompressedMB > 0 && (
        <p className="adm-muted">
          Multiplayer upload since the game server started: {data.traffic.sentMB} MB sent
          ({data.traffic.uncompressedMB} MB before compression, {Math.max(0, Math.round((1 - data.traffic.sentMB / data.traffic.uncompressedMB) * 100))}% saved)
          {data.traffic.compressedConnections !== undefined &&
            ` · ${data.traffic.compressedConnections} of ${data.traffic.compressedConnections + data.traffic.plainConnections} connections compressed`}.
        </p>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- announcement */

const ANN_LEVELS = [
  { key: "info", label: "News" },
  { key: "warn", label: "Heads-up" },
  { key: "maint", label: "Maintenance" },
];
const ANN_HOURS = [
  { h: 0, label: "Until I clear it" },
  { h: 1, label: "1 hour" },
  { h: 6, label: "6 hours" },
  { h: 24, label: "1 day" },
  { h: 168, label: "1 week" },
];

function Announcement({ token, onAuthError }) {
  const [current, setCurrent] = useState(undefined);
  const [text, setText] = useState("");
  const [level, setLevel] = useState("info");
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api("/api/admin/announcement", { token });
      if (d.ok) {
        setCurrent(d.announcement);
        setError("");
      } else setError(d.message);
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    }
  }, [token, onAuthError]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async (method) => {
    setBusy(true);
    setError("");
    setDone("");
    try {
      const d = await api("/api/admin/announcement", {
        token,
        method,
        body: method === "POST" ? { text, level, hours } : undefined,
      });
      setCurrent(d.announcement || null);
      if (method === "POST") setText("");
      setDone(method === "POST" ? "Published. Players see it within about a minute." : "Announcement removed.");
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="adm-card">
      <div className="adm-section-head">
        <h2><FaBullhorn /> Announcement</h2>
        <span className="adm-muted" style={{ margin: 0 }}>Shown in the game on the website and in the Android app</span>
      </div>

      {current ? (
        <div className={`adm-ann adm-ann--${current.level}`}>
          <div>
            <small>
              LIVE · {(ANN_LEVELS.find((l) => l.key === current.level) || ANN_LEVELS[0]).label} · since {fmtTime(current.at)}
              {current.until ? ` · ends ${fmtTime(current.until)}` : " · until cleared"}
            </small>
            <p>{current.text}</p>
          </div>
          <button type="button" className="adm-btn adm-btn--stop" disabled={busy} onClick={() => send("DELETE")}>
            Remove
          </button>
        </div>
      ) : current === null ? (
        <p className="adm-muted" style={{ marginTop: 0 }}>No announcement is live.</p>
      ) : null}

      <textarea
        className="adm-ann-input"
        rows={2}
        maxLength={280}
        placeholder="e.g. Servers restart tonight at 22:00 for an update, back in 10 minutes."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="adm-ann-row">
        <div className="adm-tabs">
          {ANN_LEVELS.map((l) => (
            <button key={l.key} type="button" className={level === l.key ? "on" : ""} onClick={() => setLevel(l.key)}>
              {l.label}
            </button>
          ))}
        </div>
        <select className="adm-ann-select" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {ANN_HOURS.map((o) => (
            <option key={o.h} value={o.h}>{o.label}</option>
          ))}
        </select>
        <span className="adm-muted" style={{ margin: 0 }}>{text.length}/280</span>
        <button
          type="button"
          className="adm-btn adm-btn--primary"
          disabled={busy || !text.trim()}
          onClick={() => send("POST")}
        >
          {current ? "Replace" : "Publish"}
        </button>
      </div>
      {error && <div className="adm-error">{error}</div>}
      {done && <p className="adm-muted">{done}</p>}
    </section>
  );
}

/* ---------------------------------------------------------------- local LLM */

function pct(v) {
  return v == null ? "—" : `${Math.round(v)}%`;
}

function Meter({ value }) {
  const v = Math.max(0, Math.min(100, value || 0));
  const tone = v >= 90 ? "bad" : v >= 75 ? "warn" : "ok";
  return (
    <div className={`adm-meter adm-meter--${tone}`}>
      <div style={{ width: `${v}%` }} />
    </div>
  );
}

const RUNNER_STATUS = {
  ready: ["ok", "Ready"],
  starting: ["warn", "Loading"],
  tuning: ["warn", "Tuning"],
  stopped: ["warn", "No model loaded"],
  error: ["bad", "Error"],
};

function RunnerInfo({ runner }) {
  if (!runner) {
    return (
      <>
        <h3>Runner</h3>
        <div className="adm-row"><span>Status</span><Pill tone="bad">Offline</Pill></div>
        <p className="adm-muted">Start it on the PC with start.cmd in local-llm-optmize-runner.</p>
      </>
    );
  }
  const [tone, text] = RUNNER_STATUS[runner.status] || ["warn", runner.status];
  return (
    <>
      <h3>Runner</h3>
      <div className="adm-row"><span>Status</span><Pill tone={tone}>{text}</Pill></div>
      {runner.model && <div className="adm-row"><span>Model</span><code>{runner.model}</code></div>}
      {runner.context && <div className="adm-row"><span>Context</span><b>{Math.round(runner.context / 1024)}k</b></div>}
      {runner.tunedTps && <div className="adm-row"><span>Tuned speed</span><b>{Math.round(runner.tunedTps)} tok/s</b></div>}
      {runner.spilled && <p className="adm-muted">Running well below its tuned speed. Other programs may be using the VRAM.</p>}
      {runner.error && <p className="adm-muted">{runner.error}</p>}
    </>
  );
}

function RunnerToday({ today }) {
  return (
    <>
      <h3>Runner today</h3>
      {today && today.requests ? (
        <>
          <p className="adm-big">
            {today.requests} <small>requests</small> · {today.genTps != null ? today.genTps : "—"} <small>tok/s</small>
          </p>
          <div className="adm-row"><span>Tokens generated</span><b>{today.genTokens.toLocaleString()}</b></div>
          <div className="adm-row"><span>Prompt speed</span><b>{today.promptTps != null ? `${today.promptTps} tok/s` : "—"}</b></div>
          <div className="adm-row"><span>Errors</span><Pill tone={today.errors ? "bad" : "ok"}>{today.errors}</Pill></div>
          <ul className="adm-lobbies">
            {today.models.slice(0, 6).map((m) => (
              <li key={m.name}>
                <code>{m.name}</code>
                <small>{m.tasks} req</small>
                <span>{m.genTps != null ? `${m.genTps} tok/s` : ""}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="adm-muted">No requests yet today.</p>
      )}
    </>
  );
}

function LocalLLM({ token, onAuthError }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api("/api/admin/llm", { token });
      setData(d);
      setError(d.ok ? "" : d.message);
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    }
  }, [token, onAuthError]);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, 10000);
    return () => clearInterval(t);
  }, [load]);

  const head = (
    <div className="adm-section-head">
      <h2><FaBrain /> Local LLM</h2>
      <a className="adm-btn adm-btn--primary" href={`${LLM_URL}/studio/`} target="_blank" rel="noopener noreferrer">
        <FaExternalLinkAlt /> Open runner and agent
      </a>
      <a className="adm-btn" href={LLM_URL} target="_blank" rel="noopener noreferrer">
        <FaExternalLinkAlt /> Open full dashboard
      </a>
    </div>
  );

  if (!data || !data.ok) {
    return (
      <section className="adm-card">
        {head}
        <p className="adm-muted">{error || "Loading..."}</p>
      </section>
    );
  }

  const { runner, lms, logs, models, system: sys, usage, embedding } = data;
  // The runner gives the same readings when the older dashboard is off.
  const g = runner && runner.gpu;
  const m = runner && runner.ram;
  const gpu = (sys && sys.gpu) || (g && { name: g.name, utilPct: g.util, memUsedMb: g.usedMb, memTotalMb: g.totalMb, tempC: g.tempC, powerW: g.powerW });
  const ram = (sys && sys.ram) || (m && { usedMb: m.totalMb - m.freeMb, totalMb: m.totalMb, pct: (100 * (m.totalMb - m.freeMb)) / m.totalMb });
  const vram = gpu && gpu.memTotalMb ? (100 * gpu.memUsedMb) / gpu.memTotalMb : null;

  return (
    <section className="adm-card">
      {head}
      <div className="adm-llm-grid">
        <div>
          <RunnerInfo runner={runner} />
          <h3>LM Studio</h3>
          <div className="adm-row">
            <span>Model API</span>
            {lms && lms.reachable ? <Pill tone="ok">Online</Pill> : <Pill tone="bad">Offline</Pill>}
          </div>
          <div className="adm-row"><span>Address</span><code>{(lms && lms.url) || "—"}</code></div>
          <div className="adm-row">
            <span>Server logs</span>
            {logs && logs.found ? <Pill tone="ok">{logs.days} days</Pill> : <Pill tone="warn">Not found</Pill>}
          </div>
          {lms && !lms.reachable && (
            <p className="adm-muted">Open LM Studio (Bionic) and turn on Settings → Local Model API.</p>
          )}
          {logs && !logs.found && (
            <p className="adm-muted">Check USERPROFILE in hosting\llm.env, then restart the LLM service.</p>
          )}
          <h3>Loaded models</h3>
          {models && models.loaded.length ? (
            <ul className="adm-lobbies">
              {models.loaded.map((m, i) => (
                <li key={`${m.key}-${i}`}>
                  <code>{m.key}</code>
                  <span>{m.context ? `${Math.round(m.context / 1024)}k ctx` : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="adm-muted">No model loaded{models ? ` · ${models.available} downloaded` : ""}.</p>
          )}
          {embedding && embedding.available.length > 0 && (
            <p className="adm-muted">Embedding model {embedding.loaded ? "loaded" : "available, not loaded"}.</p>
          )}
        </div>

        <div>
          <h3>Hardware</h3>
          <div className="adm-row"><span>CPU</span><b>{pct(sys && sys.cpu)}</b></div>
          <Meter value={sys && sys.cpu} />
          <div className="adm-row">
            <span>RAM</span>
            <b>{ram && ram.usedMb != null ? `${(ram.usedMb / 1024).toFixed(1)} / ${(ram.totalMb / 1024).toFixed(0)} GB` : "—"}</b>
          </div>
          <Meter value={ram && ram.pct} />
          {gpu ? (
            <>
              <div className="adm-row"><span>{gpu.name}</span><b>{pct(gpu.utilPct)}</b></div>
              <Meter value={gpu.utilPct} />
              <div className="adm-row">
                <span>VRAM</span>
                <b>{(gpu.memUsedMb / 1024).toFixed(1)} / {(gpu.memTotalMb / 1024).toFixed(0)} GB</b>
              </div>
              <Meter value={vram} />
              <div className="adm-row">
                <span>Temperature · power</span>
                <b>{gpu.tempC != null ? `${gpu.tempC}°C` : "—"} · {gpu.powerW != null ? `${Math.round(gpu.powerW)} W` : "—"}</b>
              </div>
            </>
          ) : (
            <p className="adm-muted">No NVIDIA GPU reading (nvidia-smi not found).</p>
          )}
          {sys && sys.llm && sys.llm.processes > 0 && (
            <p className="adm-muted">
              LLM processes: {sys.llm.processes} · {sys.llm.rssMb != null ? `${Math.round(sys.llm.rssMb)} MB RAM` : ""}
            </p>
          )}
        </div>

        <div>
          <RunnerToday today={runner && runner.today} />
          <h3>LM Studio today</h3>
          {usage && usage.requests ? (
            <>
              <p className="adm-big">
                {usage.requests} <small>requests</small> · {usage.genTps != null ? usage.genTps : "—"} <small>tok/s</small>
              </p>
              <div className="adm-row"><span>Tokens generated</span><b>{usage.genTokens.toLocaleString()}</b></div>
              <div className="adm-row"><span>Prompt speed</span><b>{usage.promptTps != null ? `${usage.promptTps} tok/s` : "—"}</b></div>
              <div className="adm-row">
                <span>Warnings · errors</span>
                <Pill tone={usage.errors ? "bad" : usage.warnings ? "warn" : "ok"}>{usage.warnings} · {usage.errors}</Pill>
              </div>
              <ul className="adm-lobbies">
                {usage.models.map((m) => (
                  <li key={m.name}>
                    <code>{m.name}</code>
                    <small>{m.tasks} req</small>
                    <span>{m.genTps != null ? `${m.genTps} tok/s` : ""}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="adm-muted">No requests yet today.</p>
          )}
          {usage && usage.recentErrors.length > 0 && (
            <div className="adm-log">
              <div className="adm-log-head"><b>Latest errors</b></div>
              <pre>{usage.recentErrors.map((e) => `${e.ts || ""} ${e.model || ""}\n  ${e.message}`).join("\n")}</pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- leaderboard */

const LB_BOARDS = [
  { key: "wave", label: "Best wave" },
  { key: "score", label: "High score" },
  { key: "daily", label: "Daily" },
  { key: "mp", label: "Online kills" },
];

function LeaderboardAdmin({ token, onAuthError }) {
  const [board, setBoard] = useState("wave");
  const [period, setPeriod] = useState("week");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api(`/api/admin/leaderboard?board=${board}&period=${period}`, { token });
      if (d.ok) { setData(d); setError(""); } else setError(d.message);
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    }
  }, [token, board, period, onAuthError]);

  useEffect(() => { load(); }, [load]);

  const remove = async (e, ban) => {
    const what = ban ? `Remove ${e.name} from every board and ignore their future scores?` : `Remove ${e.name} from this board (this week and all time)?`;
    if (!window.confirm(what)) return;
    setBusy(e.id);
    try {
      await api("/api/admin/leaderboard/remove", { token, method: "POST", body: { id: e.id, board: ban ? undefined : board, ban } });
      await load();
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    } finally {
      setBusy("");
    }
  };

  return (
    <section className="adm-card">
      <div className="adm-section-head">
        <h2><FaTrophy /> Leaderboard</h2>
        <div className="adm-tabs">
          {LB_BOARDS.map((b) => (
            <button key={b.key} type="button" className={b.key === board ? "on" : ""} onClick={() => setBoard(b.key)}>{b.label}</button>
          ))}
          <button type="button" className={period === "week" ? "on" : ""} onClick={() => setPeriod("week")}>This week</button>
          <button type="button" className={period === "all" ? "on" : ""} onClick={() => setPeriod("all")}>All time</button>
          <button type="button" onClick={load} aria-label="Reload leaderboard"><FaSyncAlt /></button>
        </div>
      </div>
      {error && <div className="adm-error">{error}</div>}
      {data && data.top.length === 0 && <p className="adm-muted">No entries yet.</p>}
      {data && data.top.length > 0 && (
        <ul className="adm-lobbies adm-board">
          {data.top.map((e) => (
            <li key={e.id}>
              <code>#{e.rank}</code> {e.name}
              <small>
                {e.plat === "app" ? "Android" : "Web"}
                {e.diff === "hard" ? " · hard" : ""}
                {board === "mp" ? ` · ${e.matches || 1} matches` : ` · wave ${e.wave} · ${e.kills} kills · ${since(e.at)} ago`}
              </small>
              <span>{Number(e.value).toLocaleString()}</span>
              <button type="button" className="adm-btn adm-btn--stop" disabled={busy === e.id} onClick={() => remove(e, false)}>Remove</button>
              <button type="button" className="adm-btn adm-btn--stop" disabled={busy === e.id} onClick={() => remove(e, true)}>Ban</button>
            </li>
          ))}
        </ul>
      )}
      {data && <p className="adm-muted">{data.total} players on this board · week of {data.week}. Solo scores come from the game, so remove anything impossible.</p>}
    </section>
  );
}

/* ---------------------------------------------------------------- logs */

function Logs({ token, onAuthError }) {
  const [name, setName] = useState("NeonRift");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api(`/api/admin/logs/${name}?lines=150`, { token }));
    } catch (err) {
      if (err.status === 401) onAuthError();
      else setError(err.message);
    }
  }, [name, token, onAuthError]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  return (
    <section className="adm-card">
      <div className="adm-section-head">
        <h2><FaTerminal /> Logs</h2>
        <div className="adm-tabs">
          {Object.keys(SERVICE_INFO).map((n) => (
            <button key={n} type="button" className={n === name ? "on" : ""} onClick={() => setName(n)}>
              {n}
            </button>
          ))}
          <button type="button" onClick={load} aria-label="Reload logs"><FaSyncAlt /></button>
        </div>
      </div>
      {error && <div className="adm-error">{error}</div>}
      {data &&
        Object.entries(data.files).map(([key, f]) => (
          <div key={key} className="adm-log">
            <div className="adm-log-head">
              <b>{key}</b>
              <small>{f.exists ? `updated ${since(f.updated)} ago` : "no file yet"}</small>
            </div>
            <pre>{f.lines.length ? f.lines.join("\n") : "(empty)"}</pre>
          </div>
        ))}
    </section>
  );
}

/* ---------------------------------------------------------------- page */

function Dashboard({ token, onLogout }) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [auto, setAuto] = useState(true);
  const [pending, setPending] = useState({});
  const [notice, setNotice] = useState(null);
  const timers = useRef([]);

  const load = useCallback(async () => {
    try {
      const data = await api("/api/admin/status", { token });
      setStatus(data);
      setError("");
    } catch (err) {
      if (err.status === 401) onLogout("Your session expired. Please sign in again.");
      else setError(err.message === "Failed to fetch" ? "Cannot reach the backend (it may be restarting, or the PC is off)." : err.message);
    }
  }, [token, onLogout]);

  useEffect(() => {
    load();
    if (!auto) return undefined;
    const t = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    return () => clearInterval(t);
  }, [load, auto]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const runAction = async (name, action) => {
    const confirmText = name === "LLM" && action === "stop"
      ? "Stop {name}? The LLM status here stays empty until you start it again."
      : ACTION_INFO[action].confirm;
    if (confirmText && !window.confirm(confirmText.replace("{name}", SERVICE_INFO[name].label))) return;
    setPending((p) => ({ ...p, [name]: action }));
    try {
      const res = await api(`/api/admin/services/${name}/${action}`, { token, method: "POST" });
      setNotice({ tone: "ok", text: res.message || "Done." });
    } catch (err) {
      if (err.status === 401) return onLogout("Your session expired. Please sign in again.");
      setNotice({ tone: "bad", text: err.message });
    } finally {
      setPending((p) => ({ ...p, [name]: null }));
      [1500, 6000, 11000].forEach((ms) => timers.current.push(setTimeout(load, ms)));
    }
    return undefined;
  };

  const services = (status && status.services) || [];
  const checks = (status && status.checks) || {};
  const game = checks.game || {};
  const duck = checks.duckdns || {};
  const certs = checks.certs || [];

  const problems = [];
  services.forEach((s) => {
    if (!s.installed) {
      if (s.name !== "LLM") problems.push(`${s.name} is not installed`);
    }
    else if (s.name !== "DuckDNS" && !s.running) problems.push(`${s.name} is not running`);
    else if (s.name === "DuckDNS" && !s.running) problems.push("DuckDNS updates are failing or paused");
  });
  if (status && !game.ok) problems.push("Game server is not answering");
  certs.forEach((c) => {
    if (!c.ok) problems.push(`HTTPS check failed for ${c.domain}`);
    else if (c.daysLeft != null && c.daysLeft < 10) problems.push(`Certificate for ${c.domain} expires in ${c.daysLeft} days`);
  });
  if (status && duck.publicIp && duck.resolvedIp && !duck.match) problems.push("DuckDNS points to an old IP");

  return (
    <>
      <header className="adm-top">
        <div>
          <span className="adm-eyebrow">~/ admin</span>
          <h1>Admin central</h1>
          <p className="adm-sub">
            Game host status{status ? ` · checked ${new Date(status.time).toLocaleTimeString()}` : ""}
            {status && status.host.publicIp ? ` · public IP ${status.host.publicIp}` : ""}
          </p>
        </div>
        <div className="adm-top-actions">
          <label className="adm-toggle">
            <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> Auto-refresh
          </label>
          <button type="button" className="adm-btn" onClick={load}><FaSyncAlt /> Refresh</button>
          <button type="button" className="adm-btn" onClick={() => onLogout()}><FaSignOutAlt /> Sign out</button>
        </div>
      </header>

      {error && <div className="adm-banner adm-banner--bad">{error}</div>}
      {status && status.serviceError && <div className="adm-banner adm-banner--warn">{status.serviceError}</div>}
      {status && !error && (
        <div className={`adm-banner adm-banner--${problems.length ? "warn" : "ok"}`}>
          {problems.length ? (
            <>
              <b>{problems.length} issue{problems.length > 1 ? "s" : ""}:</b> {problems.join(" · ")}
            </>
          ) : (
            <>
              <FaCheckCircle /> All systems operational
            </>
          )}
        </div>
      )}
      {notice && (
        <div className={`adm-banner adm-banner--${notice.tone}`} onClick={() => setNotice(null)} role="status">
          {notice.text}
        </div>
      )}

      {!status && !error && <p className="adm-muted">Loading status...</p>}

      <div className="adm-grid">
        {services.map((s) => (
          <ServiceCard
            key={s.name}
            svc={s}
            allowed={status.allowed[s.name]}
            pending={pending[s.name]}
            onAction={runAction}
          />
        ))}
      </div>

      {status && (
        <div className="adm-grid adm-grid--checks">
          <section className="adm-card">
            <h2><FaGamepad /> Game server</h2>
            {game.ok ? (
              <>
                <Pill tone="ok">Answering</Pill>
                <p className="adm-big">
                  {game.players} <small>players</small> · {game.lobbies} <small>lobbies</small>
                </p>
                {game.list && game.list.length > 0 && (
                  <ul className="adm-lobbies">
                    {game.list.map((l) => (
                      <li key={l.code}>
                        <code>{l.code}</code> {l.host} <small>{MODE_NAMES[l.mode] || l.mode}{l.playing ? " · in match" : ""}</small>
                        <span>{l.players}/{l.max}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <Pill tone="bad">Not answering</Pill>
                <p className="adm-muted">{game.error}</p>
              </>
            )}
          </section>

          <section className="adm-card">
            <h2><FaLock /> HTTPS certificates</h2>
            {certs.map((c) => (
              <div key={c.domain} className="adm-row">
                <span>{c.domain}</span>
                {c.ok ? (
                  <Pill tone={c.daysLeft < 10 ? "warn" : "ok"}>{c.daysLeft} days left</Pill>
                ) : (
                  <Pill tone="bad">{c.error || "No certificate"}</Pill>
                )}
              </div>
            ))}
            <div className="adm-row">
              <span>Port 80 (HTTP → HTTPS)</span>
              <Pill tone={checks.port80 ? "ok" : "bad"}>{checks.port80 ? "Open" : "Closed"}</Pill>
            </div>
            <p className="adm-muted">Caddy renews certificates automatically about 30 days before they expire.</p>
          </section>

          <section className="adm-card">
            <h2><FaGlobe /> Dynamic DNS</h2>
            <div className="adm-row"><span>Public IP (this PC)</span><code>{duck.publicIp || "—"}</code></div>
            <div className="adm-row"><span>{duck.host}</span><code>{duck.resolvedIp || "—"}</code></div>
            <div className="adm-row">
              <span>Match</span>
              <Pill tone={duck.match ? "ok" : "warn"}>{duck.match ? "Up to date" : "Waiting for update"}</Pill>
            </div>
            {duck.lastLog && <p className="adm-muted">Last update: {duck.lastLog}</p>}
          </section>
        </div>
      )}

      <LocalLLM token={token} onAuthError={() => onLogout("Your session expired. Please sign in again.")} />

      <Announcement token={token} onAuthError={() => onLogout("Your session expired. Please sign in again.")} />

      <LeaderboardAdmin token={token} onAuthError={() => onLogout("Your session expired. Please sign in again.")} />

      <Analytics token={token} onAuthError={() => onLogout("Your session expired. Please sign in again.")} />

      <Logs token={token} onAuthError={() => onLogout("Your session expired. Please sign in again.")} />
    </>
  );
}

function AdminPage() {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });
  const [message, setMessage] = useState("");

  const login = (t) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {
      /* private mode: keep it in memory only */
    }
    setMessage("");
    setToken(t);
  };

  const logout = useCallback((why) => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    setMessage(typeof why === "string" ? why : "");
    setToken("");
  }, []);

  return (
    <Container fluid className="admin-page">
      <Container className="adm-inner">
        {token ? (
          <Dashboard token={token} onLogout={logout} />
        ) : (
          <>
            {message && <div className="adm-banner adm-banner--warn adm-narrow">{message}</div>}
            <Login onLogin={login} />
          </>
        )}
      </Container>
    </Container>
  );
}

export default AdminPage;
