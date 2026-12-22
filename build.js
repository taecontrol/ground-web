import { buildDocs } from "./docs.js";
import { cpSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";

const origin = "https://ground.taecontrol.com";
const repo = "https://github.com/taecontrol/ground";
const read = (file) => readFileSync("src/" + file, "utf8");
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

function page(lang, path) {
  const c = JSON.parse(read(lang + ".json"));
  const url = origin + path;
  const language = lang === "en"
    ? '<a class="lang" href="/es" lang="es" hreflang="es">Español</a>'
    : '<a class="lang" href="/" lang="en" hreflang="en">English</a>';
  const stage = read("film.html").replace(/{{([\w.]+)}}/g, (_, key) => {
    if (key === "docsPath") return lang === "en" ? "/docs" : "/es/docs";
    if (key === "language") return language;
    return escape(key.startsWith("demo.") ? c.demo[key.slice(5)] : c[key]);
  });
  const headline = ([first, last]) => `<h2>${first} <span>${last}</span></h2>`;
  const icon = (name) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const question = ([name, label, title], index) => `
    <input class="unseen" type="radio" id="${name}" name="view" aria-describedby="${name}-description" ${index === 0 ? "checked" : ""}>
    <label for="${name}">${icon(name + "-icon")}<span>${label}</span><strong>${title}</strong></label>`;
  const screen = ([name, label, title, description, alt]) => `
    <figure class="${name}-screen">
      <figcaption id="${name}-description"><strong>${title}</strong>${description}</figcaption>
      <a class="shot" href="/${lang}-${name}-desktop.webp" aria-label="${c.zoom} · ${label}">
        <picture>
          <source media="(max-width: 36rem)" srcset="/${lang}-${name}-phone.webp" width="390" height="640">
          <img src="/${lang}-${name}-desktop.webp" alt="${alt}" width="1200" height="640" loading="lazy">
        </picture>
        <span>${icon("expand")}</span>
      </a>
    </figure>`;
  const item = ([title, description], i) => `
    <article>
      ${icon(["pages", "guide", "relay"][i])}
      <h3>${title}</h3>
      <p>${description}</p>
    </article>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${c.title}</title>
<meta name="description" content="${escape(c.summary)}">
<meta name="theme-color" content="#2146ed">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${origin}/">
<link rel="alternate" hreflang="es" href="${origin}/es">
<link rel="alternate" hreflang="x-default" href="${origin}/">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:site_name" content="Ground">
<meta property="og:title" content="${c.title}">
<meta property="og:description" content="${escape(c.summary)}">
<meta property="og:image" content="${origin}/share-${lang}.png">
<meta property="og:image:alt" content="${escape(c.summary)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg">
<link rel="preload" as="font" href="/outfit.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/film.css">
<link rel="stylesheet" href="/site.css">
<script type="application/json" id="story">${JSON.stringify(c.demo).replaceAll("<", "\\u003c")}</script>
<script src="/film.js" defer></script>
<script src="/site.js" defer></script>
</head>
<body id="top">
${read("symbols.svg")}
<main>
${stage}
<section id="product" class="wrap section">
  ${headline(c.heading)}
  <fieldset class="screens">
    <legend class="unseen">${c.product}</legend>
    ${c.views.map(question).join("")}
    ${c.views.map(screen).join("")}
  </fieldset>
  <dialog aria-label="${c.product}">
    <button type="button" aria-label="${c.close}">${icon("cross")}</button>
  </dialog>
</section>
<section class="handoff" id="agents">
  <div class="wrap section split">
    <div>
      ${headline(c.handoff)}
      <p>${c.bridge}</p>
    </div>
    <div class="exchange">
      <div class="source-note">
        <p>${icon("mark")}Ground · ${c.demo.note}</p>
        <strong>${c.demo.decision}</strong>
        <p>${c.demo.reason}</p>
        <span>${c.saved}</span>
      </div>
      <div class="agent">
        <strong>Codex</strong>
        <div class="lookup">
          <p>${c.prompt}</p>
        <div class="response" aria-live="polite">
          <p>${c.reply}</p>
          <a href="#product">${c.reference} · ${c.demo.note}${icon("next")}</a>
        </div>
        </div>
        <button type="button" hidden data-reset="${c.reset}" data-ask="${c.ask}"><span>${c.ask}</span>${icon("next")}</button>
      </div>
    </div>
  </div>
</section>
<section id="uses" class="wrap section">
  ${headline(c.scenarios)}
  ${c.cases.map(item).join("")}
</section>
<section id="faq">
  <div class="wrap section split">
    <h2>${c.questions}</h2>
    <div>${c.faq.map(([q, a]) => `<details><summary>${q}${icon("plus")}</summary><p>${a}</p></details>`).join("\n")}</div>
  </div>
</section>
<section id="install">
  <div class="wrap section">
    <h2>${c.start}</h2>
    <p>${c.setup}</p>
    <div class="actions">
      <a href="${lang === "en" ? "/docs" : "/es/docs"}">${c.guide}${icon("next")}</a>
      <a href="${repo}">${c.source}${icon("out")}</a>
    </div>
  </div>
</section>
</main>
<footer class="wrap end">
  <a class="brand" href="#top">${icon("mark")}Ground</a>
  ${language}
  <a href="#top">${c.home}${icon("next")}</a>
</footer>
</body>
</html>`;
}

rmSync("dist", { recursive: true, force: true });
cpSync("static", "dist", { recursive: true });
for (const file of readdirSync("src/screens")) {
  if (file.endsWith(".webp")) cpSync("src/screens/" + file, "dist/" + file);
}
writeFileSync("dist/index.html", page("en", "/"));
writeFileSync("dist/es.html", page("es", "/es"));
const urls = ["/", "/es", ...buildDocs(origin)];
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
writeFileSync(
  "dist/sitemap.xml",
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(path => `<url><loc>${origin}${path}</loc></url>`).join("")}</urlset>`,
);
