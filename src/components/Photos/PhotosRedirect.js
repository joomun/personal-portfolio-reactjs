import React, { useEffect } from "react";
import { Container } from "react-bootstrap";

// /photos sends you to Photo Lab, which runs on the home PC (backend/photos.js).
const PHOTOS_URL = (() => {
  if (process.env.REACT_APP_BACKEND_URL) return `${process.env.REACT_APP_BACKEND_URL.replace(/\/$/, "")}/photos`;
  if (typeof window !== "undefined" && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    return "http://localhost:4000/photos";
  }
  return "https://api.noorpersonalspace.africa/photos";
})();

function PhotosRedirect() {
  useEffect(() => {
    // replace(), so the Back button does not land here and redirect again
    window.location.replace(PHOTOS_URL);
  }, []);

  return (
    <Container fluid className="project-section">
      <Container>
        <h1 className="project-heading">Opening Photo Lab...</h1>
        <p>
          <a href={PHOTOS_URL}>Open it yourself</a> if nothing happens.
        </p>
      </Container>
    </Container>
  );
}

export default PhotosRedirect;
