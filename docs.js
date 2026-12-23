import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { marked } from "marked";
import { editions, releases } from "./edition.js";

const groups = [
  ["Getting started", "Primeros pasos", ["installation", "first-steps", "configuration"]],
  ["Guides", "Guías", ["spaces", "notes-and-boards", "files-and-history", "search", "inbox", "work"]],
  ["Your community", "Tu comunidad", ["members", "account", "devices"]],
  ["Integrations", "Integraciones", ["agents", "api", "operations", "webhooks"]],
  ["Administration", "Administración", ["server", "upgrades", "troubleshooting"]],
];
const ui = {
  en: {
    preview: "Preview", branch: "Branch", edition: "Edition",
    docs: "Documentation", skip: "Skip to article", menu: "Guides", contents: "On this page",
    search: "Search documentation", clear: "Clear", close: "Close search", empty: "No results", again: "Try another search",
    copy: "Copy", copied: "Copied", failed: "Select and copy the command", next: "Next",
    language: "Español", other: "es",
  },
  es: {
    preview: "Vista previa", branch: "Rama", edition: "Edición",
    docs: "Documentación", skip: "Ir al artículo", menu: "Guías", contents: "En esta página",
    search: "Buscar documentación", clear: "Borrar", close: "Cerrar búsqueda", empty: "Sin resultados", again: "Probar otra búsqueda",
    copy: "Copiar", copied: "Copiado", failed: "Selecciona y copia el comando", next: "Siguiente",
    language: "English", other: "en",
  },
};
const icons = readFileSync("src/docs-icons.svg", "utf8");
const icon = name => `<svg class="icon ${name}" aria-hidden="true"><use href="#${name}"/></svg>`;
const guideLink = /\]\(([a-z-]+)\.md(#[a-z0-9-]+)?\)/g;
const home = lang => lang === "es" ? "/es" : "";
const base = (lang, edition) => `${home(lang)}/docs/${edition}/`;
const editionName = (lang, edition) => `${edition} · ${releases[edition] ? "Beta" : ui[lang].preview}`;
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

// Search the text people read, without Markdown syntax or link destinations.
function searchText(body) {
  const fragments = [];
  marked.walkTokens(marked.lexer(body), token => {
    if (["paragraph", "list_item", "code", "space"].includes(token.type)) fragments.push(" ");
    if (!token.tokens && ["text", "codespan", "code", "escape"].includes(token.type)) fragments.push(token.text);
  });
  return fragments.join("").replace(/\s+/g, " ").trim();
}

// Keep section identifiers stable across translations, even when a heading changes.
function readGuide(lang, slug, origin, edition) {
  const file = `docs/${edition}/${lang}/${slug}.md`;
  const source = readFileSync(file, "utf8").trim();
  const [lead, ...parts] = source.split(/^## /m);
  const [heading, intro, ...extra] = lead.trim().split("\n\n");
  const title = heading.slice(2);
  const sections = parts.map(part => {
    const match = part.match(/^(.+) \{#([a-z0-9-]+)\}\n\n([\s\S]+)$/);
    if (!match) throw new Error(`${file}: missing section ID or body in ${part.slice(0,50)}`);
    const [, name, id, body] = match;
    return {name, id, body: body.trim(), text: searchText(body)};
  });
  if (!heading.startsWith("# ") || extra.length || !intro || !sections.length || new Set(sections.map(s => s.id)).size !== sections.length)
    throw new Error(`Invalid article or duplicate sections in ${file}`);
  const notice = releases[edition] ? "" : `Ground ${editionName(lang, edition)} · ${ui[lang].branch} main`;
  const raw = source.replace(/ \{#[a-z0-9-]+\}$/gm, "")
    .replace(heading, () => notice ? `${heading}\n\n> ${notice}` : heading)
    .replace(/!\[([^\]]+)\]\((\/[^)]+)\)/g, `[$1](${origin}$2)`);
  return {slug, title, intro, sections, raw, notice};
}

function page(lang, guides, guide, origin, edition) {
  const c = ui[lang];
  const {title, intro, sections, slug, notice} = guide;
  const version = releases[edition] ? `${releases[edition]} Beta` : editionName(lang, edition);
  const versions = editions.map(id => `<li><a href="${base(lang, id)}${slug}"${id === edition ? ' aria-current="true"' : ""}>${editionName(lang, id)}</a></li>`).join("");
  const path = base(lang, edition) + slug;
  const other = base(c.other, edition) + slug;
  const nav = groups.map(([en, es, names]) => `
    <details ${names.includes(slug) ? "open" : ""}>
      <summary>${lang === "es" ? es : en}${icon("chevron")}</summary>
      <ul>${names.map(name => `<li><a href="${base(lang, edition)}${name}" ${name === slug ? 'aria-current="page"' : ""}>${escape(guides.get(name).title)}</a></li>`).join("")}</ul>
    </details>`).join("");
  const contents = `<ul>${sections.map(s => `<li><a href="#${s.id}">${escape(s.name)}</a></li>`).join("")}</ul>`;
  const label = `<span class="contents-title">${icon("list")}${c.contents}</span>`;
  const article = sections.map(({id, name, body}) => {
    const html = marked.parse(body.replace(guideLink, "]($1$2)"))
      .replace(/<pre><code class="language-(\w+)">([\s\S]*?)<\/code><\/pre>/g,
        (_, kind, code) => `<div class="codebox"><div class="codebar"><span>${kind === "sh" ? "Terminal" : kind.toUpperCase()}</span>
        <button class="copy" hidden>${icon("copy-icon")}<span>${c.copy}</span></button></div>
        <pre tabindex="0"><code>${code.trimEnd()}</code></pre></div>`);
    return `<section id="${id}" tabindex="-1"><h2><a href="#${id}">${escape(name)}</a></h2>${html}</section>`;
  }).join("\n");
  const order = [...guides.keys()];
  const next = guides.get(order[order.indexOf(slug) + 1]);
  const search = [...guides.values()].flatMap(g => [
    [g.slug, g.title, "", g.intro],
    ...g.sections.map(s => [g.slug + "#" + s.id, s.name, g.title, s.text]),
  ]);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} · Ground ${version}</title>
<meta name="description" content="${escape(intro)}">
<meta name="theme-color" content="#2146ed">
<link rel="canonical" href="${origin}${path}">
<link rel="alternate" type="text/markdown" href="${origin}${path}.md">
${["en","es"].map(l => `<link rel="alternate" hreflang="${l}" href="${origin}${base(l, edition)}${slug}">`).join("\n")}
<link rel="icon" href="/favicon.svg">
<link rel="preload" as="font" href="/outfit.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/docs.css">
<script defer src="/docs.js"></script>
</head>
<body>
${icons}
<a class="skip" href="#article">${c.skip}</a>
<header class="top">
  <div class="top-inner">
    <a class="brand" href="${home(lang) || "/"}"><img src="/favicon.svg" alt="">Ground</a>
    <span class="vertical" aria-hidden="true">/</span>
    <a class="brand-title" href="${base(lang, edition)}installation">${c.docs}</a>
    <span class="beta">${notice ? edition : "Beta"}</span>
    <div class="tools">
      <button class="tool search-open" aria-label="${c.search}" aria-haspopup="dialog" hidden>${icon("search-icon")}<span>${c.search}</span><kbd>Ctrl K</kbd></button>
      <a class="tool language" href="${other}" hreflang="${c.other}" lang="${c.other}" aria-label="${c.language}" data-code="${c.other.toUpperCase()}">${icon("globe")}<span>${c.language}</span></a>
      <button class="mobile-menu" aria-controls="chapters" aria-expanded="false" aria-label="${c.menu}" hidden>${icon("menu")}</button>
    </div>
  </div>
</header>
<div class="hero">
  <div class="banner">
    <img class="water" alt="" src="/favicon.svg">
    ${notice ? `<p class="preview">${notice}</p>` : ""}
    <h1>${escape(title)}</h1>
    <p id="intro">${escape(intro)}</p>
  </div>
</div>
<div class="layout">
  <aside class="left" id="chapters"><nav class="chapter-nav" aria-label="${c.menu}">
    <details class="editions">
      <summary>${c.edition} ${edition}${icon("chevron")}</summary>
      <ul>${versions}</ul>
    </details>
    ${nav}
  </nav></aside>
  <main><article id="article" tabindex="-1">
    <details class="local contents"><summary>${label}${icon("chevron")}</summary>${contents}</details>
    ${article}
    <footer class="chapter-end">
      ${next ? `<a href="${base(lang, edition)}${next.slug}">${c.next} · ${escape(next.title)}${icon("arrow")}</a>` : ""}
      <small>Ground ${version}</small>
    </footer>
  </article></main>
  <aside class="right"><nav class="contents desktop" aria-label="${c.contents}">${label}${contents}</nav></aside>
</div>
<dialog aria-label="${c.search}">
  <div class="search-head">
    ${icon("search-icon")}
    <input type="text" role="searchbox" inputmode="search" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-controls="results" aria-label="${c.search}" placeholder="${c.search}" autofocus>
    <button class="search-clear" hidden>${c.clear}</button>
    <button class="dialog-close" aria-label="${c.close}">${icon("close")}</button>
  </div>
  <div id="results"></div>
  <div class="empty" hidden><strong role="status">${c.empty}</strong><button>${c.again}</button></div>
</dialog>
<span class="visually-hidden" role="status" data-copied="${c.copied}" data-failed="${c.failed}"></span>
<script type="application/json" id="search-data">${JSON.stringify(search).replaceAll("<","\\u003c")}</script>
</body>
</html>`;
}

export function buildDocs(origin) {
  const paths = [];
  for (const edition of editions) paths.push(...buildEdition(origin, edition));
  return paths;
}

function buildEdition(origin, edition) {
  const paths = [];
  const ids = new Map();
  for (const lang of ["en", "es"]) {
    const folder = "dist" + base(lang, edition);
    mkdirSync(folder, {recursive:true});
    const guides = new Map(groups.flatMap(([, , names]) =>
      names.map(name => [name, readGuide(lang, name, origin, edition)])));
    if (edition === editions[0]) {
      const links = [...guides.values()].map(g => `- [${g.title}](${origin}${base(lang, edition)}${g.slug}.md)`);
      writeFileSync(`dist${home(lang)}/llms.txt`, `# Ground ${edition} · ${ui[lang].docs}\n\n${links.join("\n")}\n`);
    }
    for (const guide of guides.values()) {
      const { slug, raw, sections } = guide;
      for (const [, name, fragment] of raw.matchAll(guideLink)) {
        const target = guides.get(name);
        if (!target || (fragment && !target.sections.some(s => s.id === fragment.slice(1))))
          throw new Error(`Broken guide link in ${lang}/${slug}: ${name}${fragment ?? ""}`);
      }
      const keys = sections.map(s => s.id).join(",");
      if (lang === "en") ids.set(slug, keys);
      else if (ids.get(slug) !== keys) throw new Error(`Mismatched sections in ${slug}`);
      writeFileSync(folder + slug + ".html", page(lang, guides, guide, origin, edition));
      writeFileSync(folder + slug + ".md", raw.replace(guideLink, "]($1.md)") + "\n");
      paths.push(base(lang, edition) + slug);
    }
  }
  return paths;
}
