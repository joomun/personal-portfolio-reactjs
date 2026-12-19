import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import {
  AiFillGithub,
  AiFillInstagram,
} from "react-icons/ai";
import { FaLinkedinIn } from "react-icons/fa";
import { Link } from "react-router-dom";

function Footer() {
  let date = new Date();
  let year = date.getFullYear();
  return (
    <Container fluid className="footer">
      <nav className="footer-links" aria-label="Footer">
        <Link to="/about">About</Link>
        <Link to="/game">NEON RIFT</Link>
        <Link to="/game/guides">Game guides</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/privacy">Privacy policy</Link>
      </nav>
      <Row>
        <Col md="4" className="footer-copywright">
          <h3>Developed by Noor Joomun</h3>
        </Col>
        <Col md="4" className="footer-copywright">
          <h3>Copyright © {year} </h3>
        </Col>
        <Col md="4" className="footer-body">
          <ul className="footer-icons">
            <li className="social-icons">
              <a
                href="https://github.com/joomun"
                className="footer-social-link"
                aria-label="GitHub"
                target="_blank" 
                rel="noopener noreferrer"
              >
                <AiFillGithub />
              </a>
            </li>
            <li className="social-icons">
              <a
                href="https://www.linkedin.com/in/joomun-noorani-muddathir-846636228/"
                className="footer-social-link"
                aria-label="LinkedIn"
                target="_blank" 
                rel="noopener noreferrer"
              >
                <FaLinkedinIn />
              </a>
            </li>
            <li className="social-icons">
              <a
                href="https://www.instagram.com/muddathir_joomun/"
                className="footer-social-link"
                aria-label="Instagram"
                target="_blank" 
                rel="noopener noreferrer"
              >
                <AiFillInstagram />
              </a>
            </li>
          </ul>
        </Col>
      </Row>
    </Container>
  );
}

export default Footer;
