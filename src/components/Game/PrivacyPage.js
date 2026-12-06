import React from "react";
import { Container } from "react-bootstrap";
import "./Game.css";

// Privacy policy for NEON RIFT (website and Android app). Linked from the Google Play listing.
const UPDATED = "7 December 2026";
const GOOGLE_PARTNERS = "https://policies.google.com/technologies/partner-sites";
const EMAIL = "joomunmuddathir@gmail.com";

function PrivacyPage() {
  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <section className="game-card game-privacy">
          <h1 className="game-title" style={{ fontSize: "2rem" }}>
            NEON RIFT · Privacy policy
          </h1>
          <p className="game-copy">Last updated: {UPDATED}</p>

          <h2>Who we are</h2>
          <p className="game-copy">
            NEON RIFT is a game made by Noor Joomun. This policy covers the game at
            game.noorpersonalspace.africa and the NEON RIFT app for Android. Contact:{" "}
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>

          <h2>What we collect</h2>
          <p className="game-copy">
            There are no accounts and no sign-up. We do not collect your name, email, contacts, precise location,
            photos or any other personal information. The website has no ads. The Android app shows ads from Google
            AdMob (see below).
          </p>
          <ul className="game-copy">
            <li>
              <b>Multiplayer.</b> When you host or join a lobby, the game connects to our server. The callsign you
              type is shared with the other players in that lobby while it is open. It is not stored.
            </li>
            <li>
              <b>Anonymous counts.</b> The server keeps daily totals such as visits, app opens, solo runs and matches
              started. To count each visitor once per day, it creates a one-way scrambled code from your network
              address and device type that changes every day and cannot be turned back into them. Network addresses
              themselves are not stored in these statistics.
            </li>
            <li>
              <b>Server logs.</b> Like most servers, ours briefly records technical information (such as network
              address and time) to keep the service running and secure. These logs are not used to identify you and
              are not shared.
            </li>
            <li>
              <b>On your device.</b> Your settings, callsign and builds are saved only on your device. Uninstalling
              the app or clearing site data removes them.
            </li>
          </ul>

          <h2>Ads in the Android app</h2>
          <p className="game-copy">
            The Android app shows a small banner on menu screens and, occasionally, a full-screen ad between solo
            runs. Ads never appear during gameplay. They are provided by Google AdMob, which collects and shares the
            following with Google to show and measure ads, for analytics and to prevent fraud:
          </p>
          <ul className="game-copy">
            <li>your IP address, which may be used to estimate your general location;</li>
            <li>interactions with ads and the app, such as app launches and ad taps;</li>
            <li>diagnostic information, such as crash logs and performance data;</li>
            <li>device identifiers: the Android advertising ID and app set ID.</li>
          </ul>
          <p className="game-copy">
            Where the law requires it (for example in the EEA and the UK), the app asks for your consent before
            showing personalised ads. You can change your choice at any time in the app under{" "}
            <b>Settings → Ad privacy</b>, and you can reset or delete your advertising ID in your phone's settings
            (Google → Ads). Learn how Google uses this data:{" "}
            <a href={GOOGLE_PARTNERS} target="_blank" rel="noopener noreferrer">
              How Google uses information from apps that use its services
            </a>
            .
          </p>

          <h2>Sharing</h2>
          <p className="game-copy">
            We do not sell or rent any data. Apart from the ad data that Google AdMob collects in the Android app
            (above), we do not share data with third parties.
          </p>

          <h2>Children</h2>
          <p className="game-copy">
            The game does not knowingly collect personal information from anyone, including children under 13.
          </p>

          <h2>Changes and questions</h2>
          <p className="game-copy">
            If this policy changes, the new version will be posted on this page with a new date. Questions or
            requests: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>
        </section>
      </Container>
    </Container>
  );
}

export default PrivacyPage;
