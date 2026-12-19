import React from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { GUIDES, GAME_VERSION } from "../../content/guides";
import "../Game/Game.css";
import "./Guides.css";

function GuidesPage() {
  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <section className="game-card guide-article">
          <nav className="guide-crumbs" aria-label="Breadcrumb">
            <Link to="/game">NEON RIFT</Link> / Guides
          </nav>
          <h1 className="game-title" style={{ fontSize: "2rem" }}>NEON RIFT guides</h1>
          <div className="guide-copy">
            <p>
              I make NEON RIFT, so the numbers in these guides come straight from the game. They match version{" "}
              {GAME_VERSION}. If you are new, start with the first one, then read about your class.
            </p>
          </div>
          <ul className="guide-index">
            {GUIDES.map((g) => (
              <li key={g.slug}>
                <Link to={`/game/guides/${g.slug}`}>{g.title}</Link>
                <p>{g.description}</p>
              </li>
            ))}
            <li>
              <Link to="/game/patch-notes">Patch notes</Link>
              <p>What changed in each version of the game.</p>
            </li>
          </ul>
        </section>
      </Container>
    </Container>
  );
}

export default GuidesPage;
