import React, { useState } from "react";
import { FaPlay } from "react-icons/fa";
import "../Guides/Guides.css";

const VIDEO_ID = "d7428_5xpH4";
const TITLE = "NEON RIFT trailer: Squad Up, Build a Monster, Survive the Rift";

function Trailer() {
  const [playing, setPlaying] = useState(false);

  return (
    <>
      {playing ? (
        <div className="trailer">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
            title={TITLE}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <button type="button" className="trailer" onClick={() => setPlaying(true)}>
          <img src={`https://i.ytimg.com/vi/${VIDEO_ID}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="trailer-play">
            <FaPlay aria-hidden="true" /> Play the trailer
          </span>
        </button>
      )}
      <p className="game-hint">
        <a href={`https://www.youtube.com/watch?v=${VIDEO_ID}`} target="_blank" rel="noopener noreferrer">
          Watch it on YouTube
        </a>
      </p>
    </>
  );
}

export default Trailer;
