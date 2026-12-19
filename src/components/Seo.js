import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { pageFor, SITE_URL } from "../content/seo";

function setTag(selector, create, attr, value) {
  let el = document.head.querySelector(selector);
  if (!value) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = create();
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

function meta(name) {
  const el = document.createElement("meta");
  el.setAttribute("name", name);
  return el;
}

// Keeps the title, description and canonical link right when the visitor moves between pages.
function Seo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page = pageFor(pathname);
    document.title = page.title;
    setTag('meta[name="description"]', () => meta("description"), "content", page.description);
    setTag('meta[name="robots"]', () => meta("robots"), "content", page.noindex ? "noindex" : null);
    setTag('link[rel="canonical"]', () => {
      const el = document.createElement("link");
      el.rel = "canonical";
      return el;
    }, "href", page.noindex ? null : SITE_URL + page.path);
  }, [pathname]);
  return null;
}

export default Seo;
