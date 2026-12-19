import React from "react";
import { Container } from "react-bootstrap";
import "./Game.css";

// Privacy policy for this website, NEON RIFT on the web and the Android app. Linked from the Google Play listing.
const UPDATED = "19 December 2026";
const GOOGLE_PARTNERS = "https://policies.google.com/technologies/partner-sites";
const EMAIL = "joomunmuddathir@gmail.com";

function PrivacyPage() {
  return (
    <Container fluid className="project-section game-page">
      <Container className="game-inner">
        <section className="game-card game-privacy">
          <h1 className="game-title" style={{ fontSize: "2rem", letterSpacing: 0 }}>
            Privacy policy
          </h1>
          <p className="game-copy">Last updated: {UPDATED}</p>

          <h2>Who we are</h2>
          <p className="game-copy">
            This website and the game NEON RIFT are made by Noor Joomun, in Mauritius. This policy covers
            noorpersonalspace.africa, game.noorpersonalspace.africa and the NEON RIFT app for Android. Contact:{" "}
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.
          </p>

          <h2>What we collect</h2>
          <p className="game-copy">
            Visitors and players don't need an account. We do not ask for your real name, email, contacts, precise
            location or photos.
          </p>
          <ul className="game-copy">
            <li>
              <b>Leaderboard.</b> When you finish a solo run, or play an online match with someone else, the game sends
              your result to our server: your callsign, a random device ID made by the game, and details of the run
              such as score, wave, kills, class and whether you played on the web or Android. Your callsign and results
              are shown publicly. The device ID is never shown. All-time results stay until they are beaten, removed or
              drop off the board. Choose a callsign that isn't your real name, and email us to have an entry removed.
            </li>
            <li>
              <b>Multiplayer.</b> The callsign you type is shared with the other players in your lobby and shown in the
              public list of open lobbies if you are the host.
            </li>
            <li>
              <b>Anonymous counts.</b> The game server keeps daily totals such as visits, app opens, solo runs and matches
              started. To count each visitor once per day, it creates a one-way scrambled code from your network
              address and device type that changes every day and cannot be turned back into them. Network addresses
              themselves are not stored in these statistics.
            </li>
            <li>
              <b>Server logs.</b> Like most servers, ours briefly records technical information (such as network
              address, callsign and time) to keep the service running and secure. These logs are not used to identify you
              and are not shared.
            </li>
            <li>
              <b>On your device.</b> Your settings, callsign, builds, progress and the colour theme of this website are
              saved in your browser or app. Uninstalling the app or clearing site data removes them.
            </li>
          </ul>

          <h2>Ads and cookies on the website</h2>
          <p className="game-copy">
            We use or plan to use Google AdSense to show ads on our web pages and in the web version of the game. When
            ads are shown:
          </p>
          <ul className="game-copy">
            <li>
              third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this
              website or other websites;
            </li>
            <li>
              Google's advertising cookies let Google and its partners show you ads based on your visits to this site
              and other sites on the internet;
            </li>
            <li>
              you can turn off personalised ads in{" "}
              <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google's Ads Settings</a>,
              or turn off some other vendors' cookies at{" "}
              <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>;
            </li>
            <li>
              where the law requires it (for example in the EEA, the UK and Switzerland), you will be asked for your
              consent first.
            </li>
          </ul>
          <p className="game-copy">
            More detail:{" "}
            <a href={GOOGLE_PARTNERS} target="_blank" rel="noopener noreferrer">
              how Google uses information from sites that use its services
            </a>
            .
          </p>

          <h2>Other services this website uses</h2>
          <p className="game-copy">
            The site is hosted by Vercel and loads fonts from Google Fonts, project information from GitHub, a script
            for the résumé page from cdnjs, and the trailer's picture from YouTube. These services receive your network
            address when your browser contacts them. The YouTube player itself only loads when you press play.
          </p>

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
            We do not sell or rent any data. Apart from the leaderboard, which is public, and the data that Google and
            the services above collect themselves, we do not share data with third parties.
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
