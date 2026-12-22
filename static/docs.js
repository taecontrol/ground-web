const $ = selector => document.querySelector(selector);
const menu = $(".mobile-menu");
const search = $(".search-open");
const dialog = $("dialog");
const input = $("dialog input");
const clear = $(".search-clear");
const results = $("#results");
const index = JSON.parse($("#search-data").textContent);
const sections = [...document.querySelectorAll("article section")];
const language = $(".language");

function toggleMenu(open) {
  $("#chapters").toggleAttribute("data-open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("use").setAttribute("href", open ? "#close" : "#menu");
  for (const region of document.querySelectorAll(".hero,main,.right,.skip")) region.inert = open;
  if (open) {
    const current = $('.chapter-nav [aria-current="page"]');
    current.closest("details").open = true;
    current.focus();
  }
}

menu.hidden = false;
menu.onclick = () => toggleMenu(!$("#chapters").hasAttribute("data-open"));
matchMedia("(max-width:37.5rem)").onchange = () => toggleMenu(false);
window.addEventListener("pageshow", () => toggleMenu(false));

const normalize = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

function showMatch(element, text, query, excerpt = false) {
  const start = normalize(text).indexOf(query);
  if (!query || start < 0) {
    element.textContent = text;
    return;
  }
  const end = start + query.length;
  const mark = document.createElement("mark");
  mark.textContent = text.slice(start, end);
  let before = text.slice(0, start);
  let after = text.slice(end);
  if (excerpt) {
    before = before.split(/[.!?] /).at(-1);
    after = after.split(/(?<=[.!?]) /, 1)[0];
    if (before.length > 48) before = "…" + before.slice(-48).replace(/^\S*\s/, "");
    if (after.length > 64) after = after.slice(0, 64).replace(/\s\S*$/, "") + "…";
  }
  element.append(before, mark, after);
}

function filter() {
  const query = normalize(input.value.trim());
  clear.hidden = !input.value;
  const exact = [], other = [];
  for (const [href, title, chapter, text] of index) {
    if (!query && chapter) continue;
    if (normalize(title).includes(query)) exact.push([href, title, chapter]);
    else if (normalize(text).includes(query)) other.push([href, title, chapter, text]);
  }
  results.replaceChildren();
  for (const [href, title, chapter, text] of [...exact, ...other]) {
    const link = document.createElement("a");
    link.href = href;
    const heading = document.createElement("strong");
    showMatch(heading, title, query);
    link.append(heading);
    if (chapter) {
      const label = document.createElement("small");
      label.textContent = chapter;
      link.append(label);
    }
    if (text) {
      const excerpt = document.createElement("span");
      showMatch(excerpt, text, query, true);
      link.append(excerpt);
    }
    results.append(link);
  }
  $(".empty").hidden = results.childElementCount > 0;
  results.hidden = !$(".empty").hidden;
  suggestFirst();
}

function suggestFirst() {
  results.scrollTop = 0;
  suggest(results.firstElementChild);
}

function suggest(link) {
  results.querySelector(".suggested")?.classList.remove("suggested");
  link?.classList.add("suggested");
}

results.onpointermove = event => {
  if (event.pointerType !== "mouse") return;
  const link = event.target.closest("a");
  if (link) suggest(link);
};

function openSearch() {
  input.value = "";
  filter();
  dialog.showModal();
  input.focus();
}
search.hidden = false;
search.onclick = openSearch;
if (navigator.platform.includes("Mac")) $("kbd").textContent = "⌘ K";
$(".dialog-close").onclick = () => dialog.close();
clear.onclick = openSearch;
$(".empty button").onclick = openSearch;
input.oninput = filter;
input.onfocus = suggestFirst;
dialog.onclick = event => {
  if (event.target.closest("a")) toggleMenu(false);
  if (event.target === dialog || event.target.closest("a")) dialog.close();
};
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !dialog.open && $("#chapters").hasAttribute("data-open")) {
    toggleMenu(false);
    menu.focus();
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const item = event.target.closest("#results a");
  if (event.target !== input && !item) return;
  if (event.key === "Enter" && !item) results.querySelector(".suggested")?.click();
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const down = event.key === "ArrowDown";
    const next = item ? (down ? item.nextElementSibling : item.previousElementSibling)
                      : (down ? results.firstElementChild : results.lastElementChild);
    (next || input).focus();
  }
});

function highlight() {
  const top = $(".top").offsetHeight + 50;
  const active = sections.findLast(s => s.getBoundingClientRect().top <= top) || sections[0];
  const target = sections.find(s => "#" + s.id === location.hash);
  const rect = target?.getBoundingClientRect();
  const current = rect && rect.top < innerHeight && rect.bottom > top ? target : active;
  for (const link of document.querySelectorAll(".contents a")) {
    if (link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  language.hash = scrollY || target ? current.id : "";
}
$(".local").onclick = event => {
  if (event.target.closest("a")) $(".local").open = false;
};
window.addEventListener("scroll", highlight, {passive: true});
window.addEventListener("hashchange", highlight);
highlight();

const status = $("[data-copied]");
for (const button of document.querySelectorAll(".copy")) {
  button.hidden = false;
  const label = button.querySelector("span");
  const original = label.textContent;
  button.onclick = async () => {
    const code = button.closest(".codebox").querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent);
      label.textContent = status.textContent = status.dataset.copied;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = status.textContent = status.dataset.failed;
    }
  };
  button.onblur = button.onpointerleave = () => { label.textContent = original; };
}
