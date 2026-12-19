import React from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import "../Game/Game.css";
import "../Guides/Guides.css";

const EMAIL = "joomunmuddathir@gmail.com";

function ContactPage() {
  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <section className="game-card guide-article">
          <h1 className="game-title" style={{ fontSize: "2rem" }}>Contact</h1>
          <div className="guide-copy">
            <p>
              I'm Noor Joomun, a developer in Mauritius. I run this website and make NEON RIFT on my own, so your
              message comes straight to me.
            </p>
            <h2>Email</h2>
            <p>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </p>
            <h2>Reporting a problem in the game</h2>
            <p>
              Please tell me whether you were on the web or the Android app, which mode you were playing, and what
              happened just before. A screenshot helps a lot. To have your name taken off the leaderboard, send me the
              callsign and the board it is on.
            </p>
            <h2>Privacy questions</h2>
            <p>
              The <Link to="/privacy">privacy policy</Link> explains what is stored. Use the same email address to ask
              about your data or have it removed.
            </p>
            <h2>Elsewhere</h2>
            <ul>
              <li><a href="https://github.com/joomun" target="_blank" rel="noopener noreferrer">GitHub</a></li>
              <li><a href="https://www.linkedin.com/in/joomun-noorani-muddathir-846636228/" target="_blank" rel="noopener noreferrer">LinkedIn</a></li>
              <li><a href="https://www.instagram.com/muddathir_joomun/" target="_blank" rel="noopener noreferrer">Instagram</a></li>
            </ul>
          </div>
        </section>
      </Container>
    </Container>
  );
}

export default ContactPage;
