import React from "react";
import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";

function NotFound() {
  return (
    <Container fluid className="project-section">
      <Container style={{ minHeight: "50vh" }}>
        <h1 className="project-heading">This page doesn't exist</h1>
        <p>
          The link may be old or mistyped. Try the <Link to="/">home page</Link>, the{" "}
          <Link to="/project">projects</Link> or <Link to="/game">NEON RIFT</Link>.
        </p>
      </Container>
    </Container>
  );
}

export default NotFound;
