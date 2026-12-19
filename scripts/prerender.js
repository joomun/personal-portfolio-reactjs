// Runs after "react-scripts build". Writes a ready-made HTML file for every page in src/content/seo.js,
// plus sitemap.xml, so search engines and Google's reviewers can read the site without running JavaScript.
// Visitors get the same React app as before. A page that cannot be rendered here keeps its title and
// description and loads in the browser as usual, so this step never blocks a deploy.
process.env.NODE_ENV = "production";
process.env.BABEL_ENV = "test"; // makes the React preset output code that Node can run

const fs = require("fs");
const path = require("path");
const babel = require("@babel/core");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src") + path.sep;
const BUILD = path.join(ROOT, "build");
const ASSET = /\.(png|jpe?g|svg|gif|webp|pdf|ico)$/i;
const files = Object.keys(JSON.parse(fs.readFileSync(path.join(BUILD, "asset-manifest.json"), "utf8")).files);

// Finds the file name the build gave to an image, e.g. about.png -> /static/media/about.1234.png
function assetUrl(file) {
  const { name, ext } = path.parse(file);
  const hit = files.find((f) => path.basename(f).startsWith(`${name}.`) && f.endsWith(ext));
  if (hit) return `/${hit.replace(/^\//, "")}`;
  const type = ext === ".svg" ? "image/svg+xml" : `image/${ext.slice(1).replace("jpg", "jpeg")}`;
  return `data:${type};base64,${fs.readFileSync(file).toString("base64")}`; // small images are built into the code
}

const loadJs = require.extensions[".js"];
const compile = (module, file) => {
  if (!file.startsWith(SRC)) return loadJs(module, file);
  const { code } = babel.transformFileSync(file, { presets: [require.resolve("babel-preset-react-app")], babelrc: false, configFile: false });
  return module._compile(code, file);
};
require.extensions[".js"] = compile;
require.extensions[".jsx"] = compile;
require.extensions[".css"] = () => {};
for (const ext of [".png", ".jpg", ".jpeg", ".svg", ".gif", ".webp", ".pdf", ".ico"]) {
  require.extensions[ext] = (module, file) => { module.exports = ASSET.test(file) ? assetUrl(file) : ""; };
}

const escape = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const { PAGES, SITE_URL } = require("../src/content/seo");
const template = fs.readFileSync(path.join(BUILD, "index.html"), "utf8");

let render = null;
try {
  const React = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const { StaticRouter } = require("react-router-dom/server");
  const { AppContent } = require("../src/App");
  const { ThemeProvider } = require("../src/context/ThemeContext");
  render = (url) => renderToStaticMarkup(
    React.createElement(ThemeProvider, null, React.createElement(StaticRouter, { location: url }, React.createElement(AppContent))),
  );
} catch (error) {
  console.warn(`Pages will load in the browser only: ${error.message}`);
}

const error = console.error;
for (const page of PAGES) {
  let body = "";
  console.error = () => {}; // React warns about useLayoutEffect on the server, which is harmless here
  try {
    if (render && !page.noindex) body = render(page.path);
  } catch (e) {
    console.warn(`${page.path} will load in the browser only: ${e.message}`);
  }
  console.error = error;

  const url = SITE_URL + page.path;
  const head = page.noindex ? '<meta name="robots" content="noindex">' : [
    `<link rel="canonical" href="${url}">`,
    `<meta property="og:title" content="${escape(page.title)}">`,
    `<meta property="og:description" content="${escape(page.description)}">`,
    `<meta property="og:url" content="${url}">`,
    '<meta property="og:type" content="website">',
  ].join("");
  const html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, () => `<meta name="description" content="${escape(page.description)}">`)
    .replace("</head>", () => `${head}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  const dir = path.join(BUILD, page.path);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  const words = body.replace(/<(style|script)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  console.log(`  ${page.path} (${page.noindex ? "not for search" : `${words} words`})`);
}

const urls = PAGES.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE_URL}${p.path}</loc></url>`).join("\n");
fs.writeFileSync(path.join(BUILD, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`Wrote ${PAGES.length} pages and sitemap.xml`);
process.exit(0);
