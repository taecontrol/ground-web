const get = (selector) => document.querySelector(selector);
const film = get(".film");
const copy = JSON.parse(get("#scenes").textContent);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const board = get("#board");
const headline = get("#headline");
const opening = headline.innerHTML;
const description = get("#description");
const initialDescription = description.textContent;
const play = get("#play");
const bars = document.querySelectorAll(".track i");
const duration = 5000;
const last = copy.scenes.length;
const end = duration * last;
let time = 0;
let frame;
let start;
let scene = 0;

const line = get("#line");
const intro = line.textContent;
const link = get(".legend span");
const explore = link.textContent;
const messages = document.querySelectorAll(".message");
const clamp = (value) => Math.min(1, Math.max(0, value));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function position() {
  const w = board.clientWidth,
    h = board.clientHeight;
  const small = w <= 700;
  const progress = reduced.matches || !scene ? 1 : clamp((time - (scene - 1) * duration) / 1350);
  const slide = ease(progress);
  const merging = scene < 2 ? 0 : scene === 2 ? slide : 1;
  const scale = small ? Math.min(w / 462, h / 554) : Math.min(w / 1300, h / 367, 1.5);
  get("#guides").setAttribute("opacity", 0.65 * (1 - merging));
  get("#threads").setAttribute("opacity", 1 - clamp((merging - 0.42) * 2));
  if (merging < 1) {
    messages.forEach((card, i) => {
      const open = 1 - ease(clamp(merging * 1.25 - i * 0.11));
      const lift = scene === 1 ? Math.sin(Math.PI * clamp(progress * 2 - i * 0.47)) : 0;
      const x = small ? [-35, 35, -35][i] : (i - 1) * 405;
      const y = small ? (i - 1) * 175 : [30, -48, 30][i];
      card.setAttribute(
        "transform",
        `scale(${scale}) translate(${x * open} ${y * open - 24 * lift}) rotate(${(small ? -4 : -7) * open}) scale(${1 + 0.04 * lift})`,
      );
    });
  }
  get("#world").setAttribute("opacity", clamp((merging - 0.48) * 2.5));
  if (!merging) return;
  const reveal = scene === last ? slide : 0;
  const flat = Math.min((w - 30) / 415, h / 305, 1.95);
  const wide = Math.min(w / (small ? 555 : 1150), h / 398, 1.55);
  const size = flat + (wide - flat) * reveal;
  const angle =
    scene === 2 ? -0.08 * (1 - slide) : scene === 3 ? 0.04 * Math.sin(Math.PI * slide) : 0;
  get("#stage").setAttribute("opacity", 0.14 + 0.86 * reveal);
  get("#world").setAttribute(
    "transform",
    `scale(${size}) matrix(1 ${angle - 0.17 * reveal} ${0.4 * reveal - angle} ${1 - 0.14 * reveal} 0 0)`,
  );
  get("#sheet").setAttribute("transform", `translate(0 ${-12 + 10 * reveal})`);
  const text = get(".s" + scene + " text:last-child");
  text.style.opacity = clamp((progress - 0.36) / 0.64);
  text.setAttribute("transform", `translate(0 ${14 * (1 - slide)})`);
}

function controls() {
  const action = reduced.matches
    ? scene === 0
      ? copy.open
      : scene === last
        ? copy.reset
        : copy.next
    : frame
      ? copy.pause
      : time >= end
        ? copy.replay
        : scene
          ? copy.resume
          : copy.open;
  get("#label").textContent = action;
  get("#glyph").setAttribute("d", frame ? "M4 2H8V16H4ZM11 2H15V16H11Z" : "M4 2 15 9 4 16Z");
}

function render(next) {
  if (scene !== next) {
    scene = next;
    film.dataset.scene = scene;
    link.textContent = scene === last ? copy.boardLink : scene >= 2 ? copy.noteLink : explore;
    line.textContent = scene ? copy.scenes[scene - 1][1] : intro;
    if (scene) headline.textContent = copy.scenes[scene - 1][0];
    else headline.innerHTML = opening;
    description.textContent = scene ? copy.scenes[scene - 1][2] : initialDescription;
    get("#status").textContent = description.textContent;
  }
  position();
  const stamp = "0:" + String(Math.floor(time / 1000)).padStart(2, "0");
  if (get("#time").textContent !== stamp) get("#time").textContent = stamp;
  bars.forEach((bar, i) =>
    bar.style.setProperty("--played", Math.max(0, Math.min(1, (time - i * duration) / duration))),
  );
}

function pause() {
  cancelAnimationFrame(frame);
  frame = undefined;
  controls();
}

function advance(now) {
  time = Math.min(end, Math.max(0, now - start));
  render(Math.min(last, 1 + Math.floor(time / duration)));
  if (time === end) pause();
  else frame = requestAnimationFrame(advance);
}

function toggle() {
  if (reduced.matches) {
    const next = (scene + 1) % (last + 1);
    time = next === last ? end : Math.max(0, next - 1) * duration;
    render(next);
    controls();
  } else if (frame) pause();
  else {
    if (time === end) time = 0;
    start = performance.now() - time;
    advance(start + time);
    controls();
  }
}

function resize() {
  const w = board.clientWidth,
    h = board.clientHeight;
  board.setAttribute("viewBox", [-w / 2, -h / 2, w, h].join(" "));
  position();
}
play.addEventListener("click", toggle);
function exploreExample() {
  pause();
  get(scene === last ? "#board-view" : "#card-view").checked = true;
}
get(".legend").addEventListener("click", exploreExample);
get("#citation").addEventListener("click", exploreExample);
get("#citation").addEventListener("focus", pause);
reduced.addEventListener("change", () => {
  pause();
  position();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
new ResizeObserver(resize).observe(board);
play.hidden = false;
resize();
controls();
