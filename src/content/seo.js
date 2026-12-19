// Title and description of every page. Used in the browser (Seo.js) and at build time (scripts/prerender.js).
import { GUIDES } from "./guides";

export const SITE_URL = "https://www.noorpersonalspace.africa";

const PAGES = [
  { path: "/", title: "Joomun Noor | Developer from Mauritius, maker of NEON RIFT", description: "Portfolio of Joomun Noor, a developer from Mauritius working with Linux, Bash and the web, and maker of the multiplayer browser game NEON RIFT." },
  { path: "/about", title: "About Joomun Noor", description: "Who I am, what I studied, the work I do with Linux and shell scripting, and the tools I use." },
  { path: "/project", title: "Projects | Joomun Noor", description: "NEON RIFT, my ten-player browser game, and my other projects, listed live from GitHub." },
  { path: "/resume", title: "Résumé | Joomun Noor", description: "View or download the CV of Joomun Noor, Package App Development Analyst in Mauritius." },
  { path: "/animations", title: "3D and animation experiments | Joomun Noor", description: "Interactive 3D scenes and animations built with React and Three.js." },
  { path: "/game", title: "NEON RIFT | Free multiplayer arena shooter in your browser", description: "Play NEON RIFT free in your browser: four classes, five bosses, co-op and versus modes for up to ten players. Watch the trailer and see open lobbies." },
  { path: "/game/guides", title: "NEON RIFT guides: classes, bosses, weapons and modes", description: "Guides for NEON RIFT written by its developer: how to play, class and boss guides, weapons, enemies, multiplayer and ranks." },
  { path: "/game/patch-notes", title: "NEON RIFT patch notes", description: "What changed in each version of NEON RIFT, from the first solo shooter to the current release." },
  { path: "/contact", title: "Contact Joomun Noor", description: "How to reach Joomun Noor about work, NEON RIFT feedback, bug reports or privacy requests." },
  { path: "/privacy", title: "Privacy policy | Joomun Noor and NEON RIFT", description: "What this website, the NEON RIFT game and its Android app collect, how ads and cookies work, and how to contact me." },
  // Tools for me, not for search results
  { path: "/network", title: "Network monitor | Joomun Noor", description: "Server status tool.", noindex: true },
  { path: "/admin", title: "Admin | Joomun Noor", description: "Sign-in page.", noindex: true },
  { path: "/photos", title: "Photo Lab | Joomun Noor", description: "Sign-in page.", noindex: true },
  ...GUIDES.map((g) => ({ path: `/game/guides/${g.slug}`, title: `${g.title} | NEON RIFT guide`, description: g.description })),
];

const NOT_FOUND = { title: "Page not found | Joomun Noor", description: "This page does not exist.", noindex: true };

export { PAGES };

export function pageFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PAGES.find((p) => p.path === path) || { path, ...NOT_FOUND };
}
