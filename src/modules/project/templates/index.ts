import type { ProjectTemplate, TemplateId, TemplateInfo } from '../types';

const BASE_CSS = `:root { color-scheme: light dark; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body {
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  line-height: 1.5;
  color: #1a1a1a;
  background: #ffffff;
}
img { max-width: 100%; display: block; }
a { color: inherit; }
`;

function html(title: string, body: string, extraHead = ''): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <link rel="stylesheet" href="style.css" />
    ${extraHead}
  </head>
  <body>
${body}
    <script src="app.js" defer></script>
  </body>
</html>
`;
}

const APP_JS = `// DevPlot Studio project. Real JavaScript, edited freely.
document.addEventListener('DOMContentLoaded', () => {
  // eslint-disable-next-line no-console
  console.log('DevPlot Studio project ready');
});
`;

/* ---------------- templates ---------------- */

const blank: ProjectTemplate = {
  id: 'blank',
  info: { id: 'blank', nameKey: 'templates.blank', descriptionKey: 'templates.blankDesc', category: 'basic' },
  files: (name) => ({
    'index.html': html(name, `    <main>\n      <h1>${name}</h1>\n      <p>Start building.</p>\n    </main>`),
    'style.css': BASE_CSS,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const landingPage: ProjectTemplate = {
  id: 'landing-page',
  info: { id: 'landing-page', nameKey: 'templates.landingPage', descriptionKey: 'templates.landingPageDesc', category: 'marketing' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <header class="site-header">
      <nav class="nav">
        <a class="brand" href="#">${name}</a>
        <div class="nav-links"><a href="#features">Features</a><a href="#pricing">Pricing</a></div>
        <a class="btn" href="#cta">Get started</a>
      </nav>
    </header>
    <section class="hero">
      <h1>Build something great</h1>
      <p class="lead">A modern landing page. Edit visually or in code.</p>
      <a class="btn btn-primary" href="#cta">Start free</a>
    </section>
    <section id="features" class="features">
      <h2>Features</h2>
      <div class="grid">
        <div class="card"><h3>Fast</h3><p>Optimized output.</p></div>
        <div class="card"><h3>Simple</h3><p>Clean markup.</p></div>
        <div class="card"><h3>Flexible</h3><p>Full CSS control.</p></div>
      </div>
    </section>
    <section id="cta" class="cta">
      <h2>Ready to start?</h2>
      <a class="btn btn-primary" href="#">Get started</a>
    </section>
    <footer class="site-footer"><p>© ${name}</p></footer>`,
    ),
    'style.css':
      BASE_CSS +
      `
.site-header { border-bottom: 1px solid #e5e5e5; padding: 1rem 1.5rem; }
.nav { display: flex; align-items: center; gap: 1rem; max-width: 1100px; margin: 0 auto; }
.brand { font-weight: 700; }
.nav-links { margin-left: auto; display: flex; gap: 1rem; }
.btn { display: inline-block; padding: .5rem 1rem; border: 1px solid #ccc; border-radius: 8px; text-decoration: none; }
.btn-primary { background: #3b5bdb; color: #fff; border-color: #3b5bdb; }
.hero { text-align: center; padding: 5rem 1.5rem; }
.hero h1 { font-size: 2.75rem; margin: 0 0 .5rem; }
.lead { color: #555; font-size: 1.15rem; }
.features { max-width: 1100px; margin: 0 auto; padding: 3rem 1.5rem; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
.card { border: 1px solid #e5e5e5; border-radius: 12px; padding: 1.25rem; }
.cta { text-align: center; padding: 3rem 1.5rem; background: #f6f6f7; }
.site-footer { text-align: center; padding: 2rem; color: #777; }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const portfolio: ProjectTemplate = {
  id: 'portfolio',
  info: { id: 'portfolio', nameKey: 'templates.portfolio', descriptionKey: 'templates.portfolioDesc', category: 'marketing' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <header class="hero"><h1>${name}</h1><p>Creative portfolio</p></header>
    <main class="wrap">
      <section class="projects">
        <article class="project"><h3>Project One</h3><p>Short description.</p></article>
        <article class="project"><h3>Project Two</h3><p>Short description.</p></article>
        <article class="project"><h3>Project Three</h3><p>Short description.</p></article>
      </section>
      <section class="about"><h2>About</h2><p>Tell your story here.</p></section>
    </main>
    <footer class="site-footer">Contact: you@example.com</footer>`,
    ),
    'style.css':
      BASE_CSS +
      `
.hero { padding: 4rem 1.5rem; text-align: center; background: #0f0f10; color: #fff; }
.wrap { max-width: 1000px; margin: 0 auto; padding: 2rem 1.5rem; }
.projects { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px,1fr)); gap: 1rem; }
.project { border: 1px solid #e5e5e5; border-radius: 12px; padding: 1.25rem; }
.site-footer { text-align: center; padding: 2rem; color: #777; }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const dashboard: ProjectTemplate = {
  id: 'dashboard',
  info: { id: 'dashboard', nameKey: 'templates.dashboard', descriptionKey: 'templates.dashboardDesc', category: 'app' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <div class="app">
      <aside class="sidebar"><h2>${name}</h2><nav><a href="#">Overview</a><a href="#">Reports</a><a href="#">Settings</a></nav></aside>
      <main class="content">
        <header class="topbar"><h1>Overview</h1></header>
        <section class="stats">
          <div class="stat"><span>Users</span><strong>1,240</strong></div>
          <div class="stat"><span>Revenue</span><strong>$8.2k</strong></div>
          <div class="stat"><span>Orders</span><strong>312</strong></div>
          <div class="stat"><span>Conversion</span><strong>3.1%</strong></div>
        </section>
        <section class="panel"><h2>Recent activity</h2><p>No activity yet.</p></section>
      </main>
    </div>`,
    ),
    'style.css':
      BASE_CSS +
      `
.app { display: grid; grid-template-columns: 220px 1fr; min-height: 100vh; }
.sidebar { background: #0f0f10; color: #fff; padding: 1.25rem; }
.sidebar nav { display: flex; flex-direction: column; gap: .5rem; margin-top: 1rem; }
.sidebar a { color: #cbd5e1; text-decoration: none; }
.content { padding: 1.5rem; background: #f6f6f7; }
.topbar { display: flex; align-items: center; margin-bottom: 1rem; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px,1fr)); gap: 1rem; margin-bottom: 1rem; }
.stat { background: #fff; border-radius: 12px; padding: 1rem; display: flex; flex-direction: column; }
.stat strong { font-size: 1.5rem; }
.panel { background: #fff; border-radius: 12px; padding: 1.25rem; }
@media (max-width: 720px) { .app { grid-template-columns: 1fr; } }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const blog: ProjectTemplate = {
  id: 'blog',
  info: { id: 'blog', nameKey: 'templates.blog', descriptionKey: 'templates.blogDesc', category: 'content' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <header class="site-header"><a class="brand" href="index.html">${name}</a><nav><a href="index.html">Home</a></nav></header>
    <main class="wrap">
      <article class="post"><h2><a href="posts/first-post.html">First post</a></h2><p>Welcome to your blog.</p><time>2026-01-01</time></article>
    </main>
    <footer class="site-footer">© ${name}</footer>`,
    ),
    'posts/first-post.html': html(
      'First post',
      `    <header class="site-header"><a class="brand" href="../index.html">${name}</a></header>
    <main class="wrap"><article><h1>First post</h1><p>Your first article. Edit me.</p></article></main>`,
    ).replace('href="style.css"', 'href="../style.css"').replace('src="app.js"', 'src="../app.js"'),
    'style.css':
      BASE_CSS +
      `
.site-header { display: flex; justify-content: space-between; padding: 1rem 1.5rem; border-bottom: 1px solid #e5e5e5; }
.brand { font-weight: 700; text-decoration: none; }
.wrap { max-width: 720px; margin: 0 auto; padding: 2rem 1.5rem; }
.post { border-bottom: 1px solid #eee; padding: 1.5rem 0; }
time { color: #777; font-size: .85rem; }
.site-footer { text-align: center; padding: 2rem; color: #777; }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const documentation: ProjectTemplate = {
  id: 'documentation',
  info: { id: 'documentation', nameKey: 'templates.documentation', descriptionKey: 'templates.documentationDesc', category: 'content' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <div class="docs">
      <aside class="sidebar"><h2>${name}</h2><nav><a href="#intro">Introduction</a><a href="#usage">Usage</a></nav></aside>
      <main class="content">
        <h1 id="intro">Introduction</h1><p>Documentation site.</p>
        <h2 id="usage">Usage</h2><pre><code>npm install</code></pre>
      </main>
    </div>`,
    ),
    'style.css':
      BASE_CSS +
      `
.docs { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
.sidebar { border-right: 1px solid #e5e5e5; padding: 1.25rem; }
.sidebar nav { display: flex; flex-direction: column; gap: .5rem; margin-top: 1rem; }
.content { padding: 2rem; max-width: 800px; }
pre { background: #0f0f10; color: #e5e5e5; padding: 1rem; border-radius: 8px; overflow: auto; }
@media (max-width: 720px) { .docs { grid-template-columns: 1fr; } }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const store: ProjectTemplate = {
  id: 'store',
  info: { id: 'store', nameKey: 'templates.store', descriptionKey: 'templates.storeDesc', category: 'marketing' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <header class="site-header"><a class="brand" href="#">${name}</a><a class="cart" href="#">Cart (0)</a></header>
    <main class="wrap">
      <h1>Shop</h1>
      <section class="products">
        <article class="product"><h3>Product One</h3><p>$19.00</p><button>Add to cart</button></article>
        <article class="product"><h3>Product Two</h3><p>$29.00</p><button>Add to cart</button></article>
        <article class="product"><h3>Product Three</h3><p>$39.00</p><button>Add to cart</button></article>
      </section>
    </main>
    <footer class="site-footer">© ${name}</footer>`,
    ),
    'style.css':
      BASE_CSS +
      `
.site-header { display: flex; justify-content: space-between; padding: 1rem 1.5rem; border-bottom: 1px solid #e5e5e5; }
.brand { font-weight: 700; text-decoration: none; }
.wrap { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem; }
.products { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px,1fr)); gap: 1rem; }
.product { border: 1px solid #e5e5e5; border-radius: 12px; padding: 1.25rem; }
.product button { margin-top: .5rem; padding: .4rem .8rem; border-radius: 8px; border: 1px solid #3b5bdb; background: #3b5bdb; color: #fff; }
.site-footer { text-align: center; padding: 2rem; color: #777; }
`,
    'app.js': APP_JS,
    'assets/.gitkeep': '',
  }),
};

const webApplication: ProjectTemplate = {
  id: 'web-application',
  info: { id: 'web-application', nameKey: 'templates.webApplication', descriptionKey: 'templates.webApplicationDesc', category: 'app' },
  files: (name) => ({
    'index.html': html(
      name,
      `    <div id="app">
      <header class="topbar"><h1>${name}</h1></header>
      <main id="view"><p>Loading…</p></main>
    </div>`,
    ),
    'style.css':
      BASE_CSS +
      `
.topbar { padding: 1rem 1.5rem; border-bottom: 1px solid #e5e5e5; }
#view { padding: 1.5rem; }
`,
    'app.js':
      `// ${name} — vanilla web application scaffold.
const view = document.getElementById('view');

function render() {
  view.innerHTML = '<h2>Home</h2><p>Edit app.js to build your app.</p>';
}

document.addEventListener('DOMContentLoaded', render);
`,
    'assets/.gitkeep': '',
  }),
};

export const TEMPLATES: readonly ProjectTemplate[] = [
  blank,
  landingPage,
  portfolio,
  dashboard,
  blog,
  documentation,
  store,
  webApplication,
];

export const TEMPLATE_INFOS: readonly TemplateInfo[] = TEMPLATES.map((t) => t.info);

export function getTemplate(id: TemplateId): ProjectTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
