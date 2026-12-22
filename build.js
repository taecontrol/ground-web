import { cpSync, readFileSync, writeFileSync, rmSync } from "node:fs";

const origin = "https://ground.taecontrol.com";
const repo = "https://github.com/taecontrol/ground";
const read = (file) => readFileSync("src/" + file, "utf8");
const film = read("film.html").replace("{{board}}", read("board.svg"));
const escape = (text) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

function page(lang, path) {
  const c = JSON.parse(read(lang + ".json"));
  const url = origin + path;
  const words = {
    ...c,
    captions: c.movie.scenes
      .map(
        ([title, line]) =>
          `<div class="caption" aria-hidden="true"><p class="headline" role="heading" aria-level="1">${escape(title)}</p><p>${escape(line)}</p></div>`,
      )
      .join(""),
    threads: c.messages
      .map(
        ([name, stamp, text], i) => `
      <g class="message" transform="translate(${(i - 1) * 405} ${[30, -48, 30][i]}) rotate(-7)">
        <use href="#chat"/>
        <text x="-119" y="-48" font-size="21" font-weight="560">${escape(name)}</text>
        <text x="158" y="-49" text-anchor="end" font-size="17" class="mono">${stamp}</text>
        <text x="-157" y="26" font-size="29" font-weight="530" letter-spacing="-.65">${escape(text)}</text>
      </g>`,
      )
      .join(""),
    open: c.movie.open,
    currentEn: lang === "en" ? 'aria-current="page"' : "",
    currentEs: lang === "es" ? 'aria-current="page"' : "",
  };
  const stage = film.replace(/{{(\w+)}}/g, (_, key) => words[key]);
  function view(name, label, caption, alt) {
    const image = "/" + lang + "-" + name;
    return `<input class="sr" type="radio" name="view" id="${name}-view" ${name === "board" ? "checked" : ""}>
    <label for="${name}-view">${label}</label>
    <figure>
      <figcaption>${caption}</figcaption>
      <div class="shot">
        <picture>
          <source media="(max-width:700px)" srcset="${image}-phone.webp" width="390" height="640">
          <img src="${image}-desktop.webp" alt="${alt}" width="1200" height="640" loading="lazy">
        </picture>
        ${
          name === "board"
            ? `<label aria-hidden="true" class="hotspot ana" for="card-view"></label>
        <label aria-hidden="true" class="hotspot sol" for="agent-view"></label>`
            : ""
        }
        <a class="zoom" href="${image}-desktop.webp" aria-label="${c.zoom} · ${label}">
        <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.7" fill="none" aria-hidden="true"><path d="M14 4H20V10 M20 4L13 11 M10 20H4V14 M4 20L11 13"/></svg>
        </a>
      </div>
    </figure>`;
  }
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
<meta property="og:image:alt" content="${c.description}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg">
<link rel="preload" as="font" href="/outfit.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
<script type="application/json" id="scenes">${JSON.stringify(c.movie).replaceAll("<", "\\u003c")}</script>
<script src="/film.js" defer></script>
</head>
<body id="top">
<main>
<section class="film" data-scene="0" aria-label="Ground">${stage}</section>
<section class="example" id="example">
<div class="wrap">
<div class="pair"><h2>${c.example}</h2><p>${c.story}</p></div>
<fieldset>
<legend class="sr">${c.see}</legend>
${view("board", c.boardTab, c.boardText, c.boardAlt)}
${view("card", c.noteTab, c.noteText, c.noteAlt)}
${view("agent", c.agentTab, c.agentText, c.agentAlt)}
</fieldset>
<div class="pair use">
<div><h3>${c.follow}</h3><p>${c.after}</p></div>
<div><h3>${c.team}</h3><p>${c.handoff}</p></div>
</div>
</div>
</section>
<section id="install">
<div class="wrap pair">
<div><h2>${c.setup}</h2><p>${c.intro}</p>
<div class="actions"><a class="guide" href="${repo}#install">${c.guide}<svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" stroke="currentColor" stroke-width="1.5" fill="none"><path d="M3 13L13 3M4 3H13V12"/></svg></a>
<a href="${repo}">${c.source}</a></div></div>
<div class="faq">${c.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("\n")}</div>
</div>
</section>
</main>
<footer class="wrap"><a href="#top"><img src="/favicon.svg" alt="" width="26" height="26">Ground</a><a href="#top">${c.home}</a></footer>
</body>
</html>`;
}

rmSync("dist", { recursive: true, force: true });
cpSync("static", "dist", { recursive: true });
writeFileSync("dist/index.html", page("en", "/"));
writeFileSync("dist/es.html", page("es", "/es"));
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
writeFileSync(
  "dist/sitemap.xml",
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url><url><loc>${origin}/es</loc></url></urlset>`,
);
