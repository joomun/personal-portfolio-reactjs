import React from "react";
import Navbar from "./components/Navbar";
import Home from "./components/Home/Home";
import About from "./components/About/About";
import Projects from "./components/Projects/Projects";
import Footer from "./components/Footer";
import Resume from "./components/Resume/ResumeNew";
import AnimationsPage from "./components/Animations/AnimationsPage";
import NetworkMonitor from "./components/Network/NetworkMonitor";
import GamePage from "./components/Game/GamePage";
import AdminPage from "./components/Admin/AdminPage";
import PrivacyPage from "./components/Game/PrivacyPage";
import PhotosRedirect from "./components/Photos/PhotosRedirect";
import GuidesPage from "./components/Guides/GuidesPage";
import GuidePage from "./components/Guides/GuidePage";
import PatchNotesPage from "./components/Guides/PatchNotesPage";
import ContactPage from "./components/Contact/ContactPage";
import NotFound from "./components/NotFound";
import Seo from "./components/Seo";
import {
  BrowserRouter as Router,
  Route,
  Routes,
} from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import "./style.css";
import "./App.css";
import "bootstrap/dist/css/bootstrap.min.css";

// Everything inside the router. Also rendered to plain HTML at build time (scripts/prerender.js).
export function AppContent() {
  return (
    <div className="App" id="scroll">
      <Seo />
      <Navbar />
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project" element={<Projects />} />
        <Route path="/about" element={<About />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/animations" element={<AnimationsPage />} />
        <Route path="/network" element={<NetworkMonitor />} />
        <Route path="/game" element={<GamePage />} />
        <Route path="/game/guides" element={<GuidesPage />} />
        <Route path="/game/guides/:slug" element={<GuidePage />} />
        <Route path="/game/patch-notes" element={<PatchNotesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/photos" element={<PhotosRedirect />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
