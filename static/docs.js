const $ = selector => document.querySelector(selector);
const menu = $(".mobile-menu");
const search = $(".search-open");
const dialog = $("dialog");
const input = $("dialog input");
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

const normalize = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
function filter() {
  const query = normalize(input.value);
  const exact = [], other = [];
  for (const [href, title, chapter, text] of index) {
    if (!query && chapter) continue;
    if (normalize(title).includes(query)) exact.push([href, title, chapter]);
    else if (normalize(text).includes(query)) other.push([href, title, chapter]);
  }
  results.replaceChildren();
  for (const [href, title, chapter] of [...exact, ...other]) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = title;
    if (chapter) {
      const label = document.createElement("small");
      label.textContent = chapter;
      link.append(label);
    }
    results.append(link);
  }
  $(".empty").hidden = results.childElementCount > 0;
  results.hidden = !$(".empty").hidden;
  dialog.scrollTop = 0;
}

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
$(".empty button").onclick = openSearch;
input.oninput = filter;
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
  if (event.target === input) {
    if (event.key === "Enter") results.firstElementChild?.click();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      results.firstElementChild?.focus();
    }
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
