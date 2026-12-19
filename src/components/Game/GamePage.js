import React, { useCallback, useEffect, useState } from "react";
import { Container, Row, Col } from "react-bootstrap";
import {
  FaPlay,
  FaUsers,
  FaServer,
  FaCrosshairs,
  FaSkull,
  FaCrown,
  FaCube,
  FaRobot,
  FaSyncAlt,
  FaAndroid,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import Particle from "../Particle";
import Trailer from "./Trailer";
import { GUIDES } from "../../content/guides";
import "./Game.css";

const GAME_URL = (
  process.env.REACT_APP_GAME_URL || "https://game.noorpersonalspace.africa"
).replace(/\/$/, "");
const REFRESH_MS = 5000;

// Android beta: joining the Google Group makes you a tester, then you opt in on Google Play.
// Update these two links if the group name or the app's package name changes.
const BETA_GROUP_URL =
  process.env.REACT_APP_BETA_GROUP_URL || "https://groups.google.com/g/neon-rift-beta";
const BETA_OPTIN_URL =
  process.env.REACT_APP_BETA_OPTIN_URL ||
  "https://play.google.com/apps/testing/africa.noorpersonalspace.neonrift";

const MODE_NAMES = {
  coop: "Co-op",
  pvp: "Deathmatch",
  fps: "Rift FPS",
  mix: "Rift Royale",
};
const MAP_NAMES = {
  grid: "The Grid",
  circuit: "Circuit",
  fortress: "Fortress",
  core: "Rift Core",
};

const MODES = [
  {
    icon: <FaUsers />,
    name: "Co-op",
    text: "Squad survival against waves and bosses. Revive downed allies before they bleed out.",
  },
  {
    icon: <FaSkull />,
    name: "Deathmatch",
    text: "Every mercenary for themselves. First to 15 eliminations wins.",
  },
  {
    icon: <FaCrown />,
    name: "Rift Royale",
    text: "Machines and friendly fire at the same time. Highest score after 10 minutes wins.",
  },
  {
    icon: <FaCube />,
    name: "Rift FPS",
    text: "The same co-op run, played in first person in full 3D.",
  },
];

const FACTS = [
  { icon: <FaUsers />, label: "Up to 10 players per lobby" },
  { icon: <FaServer />, label: "Many lobbies at the same time" },
  { icon: <FaCrosshairs />, label: "4 classes with custom builds" },
  { icon: <FaRobot />, label: "AI bots fill empty slots" },
];

const STACK = [
  "Vanilla JS + Canvas",
  "WebGL (3D mode)",
  "Node.js WebSocket relay (zero dependencies)",
  "Host-authoritative netcode",
  "Self-hosted on Windows",
  "Caddy (auto HTTPS)",
  "DuckDNS dynamic DNS",
];

function useLobbies() {
  const [state, setState] = useState({
    status: "loading",
    lobbies: [],
    players: 0,
    updated: null,
    announcement: null,
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch(`${GAME_URL}/lobbies`, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      let announcement = null;
      try {
        const a = await fetch(`${GAME_URL}/announcement`, { cache: "no-store" });
        if (a.ok) announcement = (await a.json()).announcement || null;
      } catch {
        announcement = null;
      }
      setState({
        announcement,
        status: "online",
        lobbies: Array.isArray(data.lobbies) ? data.lobbies : [],
        players: data.players || 0,
        updated: new Date(),
      });
    } catch {
      setState((s) => ({ ...s, status: "offline", lobbies: [], players: 0, announcement: null, updated: new Date() }));
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  return [state, load];
}

const BOARDS = [
  { key: "wave", label: "Best wave", unit: "wave" },
  { key: "score", label: "High score", unit: "pts" },
  { key: "daily", label: "Daily challenge", unit: "pts" },
  { key: "mp", label: "Online kills", unit: "kills" },
];

function Leaderboard() {
  const [board, setBoard] = useState("wave");
  const [data, setData] = useState({ status: "loading", top: [] });

  useEffect(() => {
    let alive = true;
    setData((d) => ({ ...d, status: "loading" }));
    fetch(`${GAME_URL}/leaderboard?board=${board}&period=week&limit=10`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => alive && setData({ status: "online", top: d.top || [], total: d.total || 0 }))
      .catch(() => alive && setData({ status: "offline", top: [] }));
    return () => { alive = false; };
  }, [board]);

  const unit = BOARDS.find((b) => b.key === board).unit;
  return (
    <section id="leaderboard" className="game-card">
      <div className="game-card-head">
        <h2>Leaderboard</h2>
        <div className="game-tabs">
          {BOARDS.map((b) => (
            <button key={b.key} type="button" className={b.key === board ? "on" : ""} onClick={() => setBoard(b.key)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
      {data.status === "offline" && <p className="game-empty">The leaderboard is offline right now.</p>}
      {data.status !== "offline" && data.top.length === 0 && (
        <p className="game-empty">{data.status === "loading" ? "Loading..." : "No scores yet this week. Be the first!"}</p>
      )}
      {data.top.length > 0 && (
        <ol className="game-board">
          {data.top.map((e) => (
            <li key={e.id} className={`r${e.rank}`}>
              <span className="game-board-rank">{e.rank}</span>
              <span className="game-board-name">{e.name}</span>
              <span className="game-board-tag">{e.plat === "app" ? "Android" : "Web"}{e.diff === "hard" ? " · Hard" : ""}</span>
              <b>{Number(e.value).toLocaleString()} <small>{unit}</small></b>
            </li>
          ))}
        </ol>
      )}
      <p className="game-hint">Web and Android players share one board. Weekly boards reset every Monday, the daily challenge every day (UTC).</p>
    </section>
  );
}

function StatusPill({ status, players, lobbyCount }) {
  const label =
    status === "loading"
      ? "Checking server..."
      : status === "online"
      ? `Server online · ${players} playing · ${lobbyCount} ${lobbyCount === 1 ? "lobby" : "lobbies"}`
      : "Server offline right now";
  return (
    <span className={`game-status game-status--${status}`}>
      <i aria-hidden="true" />
      {label}
    </span>
  );
}

function GamePage() {
  const [{ status, lobbies, players, announcement }, reload] = useLobbies();

  return (
    <Container fluid className="project-section game-page">
      <Particle />
      <Container className="game-inner">
        <section className="game-hero">
          <p className="game-kicker">Multiplayer browser game · built and hosted by me</p>
          <h1 className="project-heading game-title">
            NEON <strong className="purple">RIFT</strong>
          </h1>
          <p className="game-lead">
            A fast neon arena shooter for up to 10 players. Team up against waves of
            machines and bosses, or fight each other. It runs in the browser with
            nothing to install.
          </p>
          <StatusPill status={status} players={players} lobbyCount={lobbies.length} />
          {announcement && (
            <p className={`game-announcement game-announcement--${announcement.level}`}>
              <b>{{ warn: "Heads-up", maint: "Maintenance" }[announcement.level] || "News"}</b>
              {announcement.text}
            </p>
          )}
          <section id="beta" className="game-card game-beta">
            <div className="game-card-head">
              <h2>
                <FaAndroid /> Join the Android beta
              </h2>
            </div>
            <p className="game-copy">
              NEON RIFT is coming to Google Play. Beta testers get the app before everyone
              else, with solo and online multiplayer, and your feedback shapes the final
              release. It's free and open to anyone with a Google account.
            </p>
            <ol className="game-beta-steps">
              <li>
                <a className="btn btn-primary btn-sm" href={BETA_GROUP_URL} target="_blank" rel="noopener noreferrer">
                  1 · Join the tester group
                </a>
                <span>Sign in with the Google account you use on your phone and press <b>Join group</b>.</span>
              </li>
              <li>
                <a className="btn btn-outline-primary btn-sm" href={BETA_OPTIN_URL} target="_blank" rel="noopener noreferrer">
                  2 · Become a tester
                </a>
                <span>Press <b>Become a tester</b>, then install NEON RIFT from the Google Play link on that page.</span>
              </li>
            </ol>
            <p className="game-hint">
              Use the same Google account for both steps. It can take a few minutes after joining before the app shows up.
              You can leave the beta at any time from the same page.
            </p>
          </section>
          <div className="game-cta">
            <a className="btn btn-primary game-btn" href={GAME_URL} target="_blank" rel="noopener noreferrer">
              <FaPlay /> Play now
            </a>
            <a className="btn btn-outline-primary game-btn" href="#lobbies">
              <FaUsers /> Open lobbies
            </a>
          </div>
          <p className="game-hint">
            Open the game, then choose <b>Multiplayer → Host game</b> to start your own
            lobby and share its invite link.
          </p>
        </section>

        <section id="trailer" className="game-card">
          <h2>Trailer</h2>
          <Trailer />
        </section>

        <section id="lobbies" className="game-card">
          <div className="game-card-head">
            <h2>Open lobbies</h2>
            <button type="button" className="game-refresh" onClick={reload} aria-label="Refresh lobbies">
              <FaSyncAlt />
            </button>
          </div>
          {status === "offline" && (
            <p className="game-empty">
              The game server is offline at the moment. Please try again in a little while.
            </p>
          )}
          {status === "loading" && <p className="game-empty">Looking for lobbies...</p>}
          {status === "online" && lobbies.length === 0 && (
            <p className="game-empty">
              No one is playing right now.{" "}
              <a href={GAME_URL} target="_blank" rel="noopener noreferrer">
                Host the first lobby
              </a>
              .
            </p>
          )}
          {status === "online" && lobbies.length > 0 && (
            <ul className="game-lobbies">
              {lobbies.map((l) => {
                const full = l.players >= l.max;
                return (
                  <li key={l.code} className={full ? "is-full" : ""}>
                    <code>{l.code}</code>
                    <span className="game-lobby-host">{l.host}</span>
                    <span className="game-lobby-meta">
                      {MODE_NAMES[l.mode] || "Co-op"}
                      {MAP_NAMES[l.map] ? ` · ${MAP_NAMES[l.map]}` : ""}
                    </span>
                    {l.playing && <span className="game-badge">In match</span>}
                    <span className="game-lobby-count">
                      {l.players}/{l.max}
                    </span>
                    <a
                      className={`btn btn-sm ${full ? "btn-outline-secondary disabled" : "btn-primary"}`}
                      href={`${GAME_URL}/?room=${encodeURIComponent(l.code)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-disabled={full}
                    >
                      {full ? "Full" : "Join"}
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Leaderboard />

        <Row className="g-3 game-facts">
          {FACTS.map((f) => (
            <Col xs={6} md={3} key={f.label}>
              <div className="game-fact">
                {f.icon}
                <span>{f.label}</span>
              </div>
            </Col>
          ))}
        </Row>

        <section className="game-card">
          <h2>Game modes</h2>
          <Row className="g-3">
            {MODES.map((m) => (
              <Col md={6} lg={3} key={m.name}>
                <div className="game-mode">
                  <div className="game-mode-icon">{m.icon}</div>
                  <h3>{m.name}</h3>
                  <p>{m.text}</p>
                </div>
              </Col>
            ))}
          </Row>
        </section>

        <section id="guides" className="game-card">
          <h2>Guides</h2>
          <p className="game-copy">
            Four classes, ten weapons and five bosses take some learning. These pages explain how it all works, with
            the numbers from the game itself.
          </p>
          <ul className="guide-index">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link to={`/game/guides/${g.slug}`}>{g.title}</Link>
                <p>{g.description}</p>
              </li>
            ))}
          </ul>
          <p className="game-hint">
            See what changed in each version in the <Link to="/game/patch-notes">patch notes</Link>.
          </p>
        </section>

        <section className="game-card">
          <h2>How it's built</h2>
          <p className="game-copy">
            The whole game is a single HTML file. One player's browser runs the
            simulation as the host, and a small Node.js server relays traffic between
            players over WebSockets. Each lobby gets its own 4-letter code, so many
            groups can play at the same time on one server. It all runs on my own server.
            Caddy adds HTTPS, and DuckDNS keeps the domain pointed at my home IP when it
            changes.
          </p>
          <div className="game-stack">
            {STACK.map((s) => (
              <span key={s}>{s}</span>
            ))}
          </div>
        </section>

        <p className="game-hint" style={{ textAlign: "center" }}>
          <Link to="/privacy" style={{ color: "inherit" }}>Privacy policy</Link>
        </p>
      </Container>
    </Container>
  );
}

export default GamePage;
