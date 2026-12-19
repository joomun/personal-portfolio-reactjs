import React from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import { PATCH_NOTES } from "../../content/guides";
import "../Game/Game.css";
import "./Guides.css";

function PatchNotesPage() {
  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <article className="game-card guide-article">
          <nav className="guide-crumbs" aria-label="Breadcrumb">
            <Link to="/game">NEON RIFT</Link> / Patch notes
          </nav>
          <h1 className="game-title" style={{ fontSize: "2rem" }}>Patch notes</h1>
          <div className="guide-copy">
            <p>
              The main changes in each version, newest first. The full list of numbers is inside the game, under Patch
              Notes on the main menu.
            </p>
            {PATCH_NOTES.map((n) => (
              <section key={n.v}>
                <h2>Version {n.v}: {n.title}</h2>
                <ul>{n.notes.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
            ))}
          </div>
        </article>
      </Container>
    </Container>
  );
}

export default PatchNotesPage;
