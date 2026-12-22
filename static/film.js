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

function pose(n) {
  const w = board.clientWidth,
    h = board.clientHeight;
  const slim = w <= 540;
  if (n === 0 || n === 4) {
    const s = slim ? w / 556 : Math.min(w / 1030, (h - 230) / 370, 1.5);
    return [
      s,
      -0.21 * s,
      0.49 * s,
      0.78 * s,
      w * (slim ? 0.5 : 0.56),
      h * (slim ? 0.6 : 0.632),
      n === 4 ? -2 : -11,
    ];
  }
  const s = slim ? (w - 33) / 410 : Math.min((w - 125) / 470, (h - 233) / 300, 1.95);
  const angle = (n === 1 ? -0.038 : n === 3 ? 0.03 : 0) * (slim ? 0.45 : 1);
  const scale = s * (n === 1 ? 0.96 : n === 3 ? 0.98 : 1);
  return [
    scale,
    angle * scale,
    -angle * scale,
    scale,
    w * 0.5,
    h * (slim ? 0.55 : 0.552),
    n === 3 ? -5 : 0,
  ];
}

function position() {
  const progress =
    reduced.matches || !scene ? 1 : Math.min(1, (time - (scene - 1) * duration) / 1200);
  const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
  const from = pose(scene - 1);
  const target = pose(scene);
  const p = target.map((v, i) => from[i] + (v - from[i]) * eased);
  if (scene) {
    const settled = Math.max(0, (progress - 0.45) / 0.55);
    const answer = get(".s" + scene + " text:last-child");
    answer.style.opacity = settled;
    answer.setAttribute("transform", "translate(0 " + 10 * (1 - settled) ** 2 + ")");
  }
  get("#world").setAttribute("transform", "matrix(" + p.slice(0, 6).join(" ") + ")");
  get("#sheet").setAttribute("transform", "translate(0 " + p[6] + ")");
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
    film.classList.toggle("live", !!scene);
    if (scene) headline.textContent = copy.scenes[scene - 1][0];
    else headline.innerHTML = opening;
    description.textContent = scene ? copy.scenes[scene - 1][1] : initialDescription;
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
    time = next * duration;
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
  board.setAttribute("viewBox", "0 0 " + board.clientWidth + " " + board.clientHeight);
  position();
}
play.addEventListener("click", toggle);
get("#sheet").addEventListener("click", () => {
  if (!scene) toggle();
});
reduced.addEventListener("change", () => {
  pause();
  position();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
new ResizeObserver(resize).observe(board);
resize();
controls();
play.hidden = false;
