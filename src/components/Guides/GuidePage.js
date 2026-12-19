import React from "react";
import { Container } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import { GUIDES, GAME_VERSION, UPDATED } from "../../content/guides";
import NotFound from "../NotFound";
import "../Game/Game.css";
import "./Guides.css";

const GAME_URL = (process.env.REACT_APP_GAME_URL || "https://game.noorpersonalspace.africa").replace(/\/$/, "");

function Table({ head, rows }) {
  return (
    <div className="guide-table" role="region" aria-label={head.join(", ")} tabIndex={0}>
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>{r.map((c, i) => <td key={head[i]}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuidePage() {
  const { slug } = useParams();
  const index = GUIDES.findIndex((g) => g.slug === slug);
  if (index < 0) return <NotFound />;
  const guide = GUIDES[index];
  const next = GUIDES[(index + 1) % GUIDES.length];

  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <article className="game-card guide-article">
          <nav className="guide-crumbs" aria-label="Breadcrumb">
            <Link to="/game">NEON RIFT</Link> / <Link to="/game/guides">Guides</Link>
          </nav>
          <h1 className="game-title" style={{ fontSize: "2rem", letterSpacing: 0 }}>{guide.title}</h1>
          <div className="guide-copy">
            <p className="guide-meta">By Noor Joomun · Game version {GAME_VERSION} · Updated {UPDATED}</p>
            <p>{guide.intro}</p>
            {guide.sections.map((s) => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {(s.p || []).map((t) => <p key={t}>{t}</p>)}
                {s.table && <Table {...s.table} />}
                {s.list && <ul>{s.list.map((t) => <li key={t}>{t}</li>)}</ul>}
              </section>
            ))}
          </div>
          <div className="guide-next">
            <span>Next: <Link to={`/game/guides/${next.slug}`}>{next.title}</Link></span>
            <a href={GAME_URL} target="_blank" rel="noopener noreferrer">Play NEON RIFT</a>
          </div>
        </article>
      </Container>
    </Container>
  );
}

export default GuidePage;
