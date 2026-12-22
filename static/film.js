(() => {
  const story = JSON.parse(document.getElementById("story").textContent);
  const LAST = 6;
  const HOLD = [0, 3400, 5300, 4300, 4600, 3900, Infinity];
  const CARD_AT = [4, 500];
  const STARTED_AT = [5, 900];
  const READ_BY_AGENT_AT = [3, 1100];

  const crowd = [
    { who: "ana", name: "Ana", slot: { en: [-0.6, -0.62], es: [-0.98, -0.5] }, ring: [-9, -5.4], stack: [-0.5, -0.74], tilt: -6, wait: { wide: [-0.27, 0.2], tight: [-0.3, 0.2], narrow: [0.3, 0.6] }, docks: [2, 2100] },
    { who: "leo", name: "Leo", slot: { en: [0.5, -0.78], es: [1.08, -0.62] }, ring: [8.8, -5.2], stack: [0.62, -0.4], tilt: 4, wait: { wide: [1.26, 0.16], tight: [-0.42, 0.47], narrow: [0.68, 0.7] }, docks: [2, 3300] },
    { who: "codex", name: "Codex", agent: true, slot: { en: [0.92, 0.06], es: [1.2, 0.3] }, ring: [11.5, 1.2], stack: [0.4, 0.46], tilt: -3, wait: { wide: [0.86, 0.76], tight: [0.74, 0.79], narrow: [0.36, 0.78] }, docks: [3, 700] },
    { who: "marta", name: "Marta", slot: { en: [-0.86, 0.3], es: [-0.92, 0.42] }, ring: [-10.6, 1.6], stack: [-0.7, 0.1], tilt: 5, wait: { wide: [0.04, 0.75], tight: [-0.08, 0.76], narrow: [0.66, 0.92] }, docks: [4, 1700] },
    { who: "omar", name: "Omar", slot: { en: [0.12, 0.82], es: [0.16, 0.84] }, ring: [0.6, 6.4], stack: [-0.3, 0.82], tilt: -4, wait: { wide: [0.4, 0.98], tight: [0.3, 1], narrow: [0.28, 1.04] }, docks: [5, 1700] },
  ];

  const others = [
    { title: "invite", name: "Marta", state: "todo" },
    { title: "demo", name: "Omar", state: "doing" },
    { title: "site", name: "Codex", agent: true, state: "done" },
  ];

  const find = (selector) => document.querySelector(selector);
  const page = document.documentElement;
  const stage = find(".stage");
  const room = find(".room");
  const blue = find(".crowd");
  const wall = find(".wall");
  const word = find("[data-you]");
  const trace = find(".trace");
  const desk = find(".desk");
  const sheet = find(".sheet");
  const board = find("[data-board]");
  const tag = find("[data-tag]");
  const main = find("[data-main]");
  const leave = find("[data-leave]");
  const steps = find("[data-steps]");
  const pick = find("[data-pick]");
  const caption = find(".room .caption");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 48rem)");
  const tight = matchMedia("(max-width: 75rem)");
  const breadth = () => (narrow.matches ? "narrow" : tight.matches ? "tight" : "wide");

  const view = { lang: page.lang, step: 0, since: performance.now(), playing: false, paused: false, open: false, state: "doing" };
  const curtain = { from: 0, to: 0, since: 0, wait: 0 };
  const you = { x: 0, y: 0, vx: 0, vy: 0, weights: [] };
  const space = { width: 0, height: 0, home: { x: 0, y: 0 }, half: { x: 0, y: 0 }, font: 0, ink: 0, gone: 0, day: 0, letters: [], rem: 16, zone: [0, 0], frame: null, rest: null };
  let pointer = null;
  let last = performance.now();

  const text = () => story;
  const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
  const mix = (a, b, amount) => a + (b - a) * amount;
  const glide = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  const settle = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * Math.max(0, x)));
  const icon = (name) => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
  const badge = () => `<b class="badge">${text().agent}</b>`;

  const elapsed = (now) => (calm.matches ? Infinity : now - view.since);
  const reached = ([step, ms], now) => view.step > step || (view.step === step && elapsed(now) >= ms);

  for (const slip of crowd) {
    slip.element = document.createElement("li");
    slip.element.className = "slip";
    slip.element.dataset.who = slip.who;
    slip.element.innerHTML = '<i class="tail"></i><span class="body"><b></b><span></span></span>';
    slip.tail = slip.element.firstChild;
    slip.socket = slip.agent ? find(".reader") : find(`[data-row="${slip.who}"] .socket`);
    find("[data-slips]").append(slip.element);
    Object.assign(slip, { x: 0, y: 0, vx: 0, vy: 0, turn: 0, landed: false, docked: false, width: 0, height: 0, dock: null });
  }

  const roomHeader = room.querySelector(".top");
  roomHeader.innerHTML = blue.querySelector(".top").innerHTML;

  function offsetIn(element) {
    let x = 0;
    let y = 0;
    for (let node = element; node && node !== stage; node = node.offsetParent) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    return { x, y };
  }

  function measure() {
    const heading = find("h1");
    const offer = find(".offer");
    space.width = stage.clientWidth;
    space.height = stage.clientHeight;
    space.rem = parseFloat(getComputedStyle(page).fontSize);
    space.font = parseFloat(getComputedStyle(word).fontSize);
    space.zone = [heading.offsetTop + heading.offsetHeight, offer.offsetTop];
    const ink = view.lang === "en" ? 0.6 : 0.52;
    space.ink = (ink - 0.5) * space.font;
    space.home = { x: space.width / 2, y: mix(space.zone[0], space.zone[1], 0.5) };
    space.half = { x: word.offsetWidth / 2, y: space.font * 0.36 };
    space.letters = [...word.children].map((letter) => ({
      x: letter.offsetLeft + letter.offsetWidth / 2 - space.half.x,
      y: 0,
    }));
    if (desk.offsetParent) {
      space.frame = { ...offsetIn(sheet), width: sheet.offsetWidth, height: sheet.offsetHeight };
      for (const slip of crowd) {
        slip.width = slip.element.offsetWidth;
        slip.height = slip.element.offsetHeight;
        const anchor = offsetIn(slip.socket);
        const style = getComputedStyle(slip.socket);
        slip.dock = {
          x: anchor.x + (0.5 - Number(style.getPropertyValue("--ax"))) * slip.width,
          y: anchor.y + (0.5 - Number(style.getPropertyValue("--ay"))) * slip.height,
        };
      }
    }
    const ours = board.querySelector("button.card");
    space.rest = ours?.offsetParent ? { ...offsetIn(ours), width: ours.offsetWidth, height: ours.offsetHeight } : null;
    trace.style.transform = `translate(${space.home.x}px, ${space.home.y - space.ink}px) translate(-50%, -50%)`;
  }

  function speak() {
    const words = text();
    for (const place of [word, trace]) place.replaceChildren(...[...words.you].map((letter) => Object.assign(document.createElement("span"), { textContent: letter })));
    you.weights = [...words.you].map(() => 800);
    tag.textContent = words.tag;
    for (const slip of crowd) {
      const [name, question] = slip.element.querySelectorAll(".body > *");
      name.textContent = slip.name;
      if (slip.agent) name.append(Object.assign(document.createElement("i"), { textContent: words.agent }));
      question.textContent = words.questions[slip.who];
    }
    steps.innerHTML = words.steps.map((label, index) => `<li><button type="button" data-go="${index + 1}" aria-label="${label}">${label}</button></li>`).join("");
    pick.setAttribute("aria-label", words.stateLabel);
    pick.innerHTML = Object.entries(words.states).map(([state, label]) => `<button type="button" data-state="${state}">${icon(state)}${label}</button>`).join("");
    render();
    measure();
  }

  function drawBoard() {
    const words = text();
    const face = (name) => `<span class="face">${name[0]}</span>`;
    const ours = `<button class="card" type="button" data-open><strong>${words.decision.slice(0, -1)}</strong><span class="who">${face("Leo")}Leo</span><span class="invite">${words.open}${icon("next")}</span></button>`;
    board.innerHTML = Object.entries(words.states).map(([state, label]) => {
      const rest = others
        .filter((card) => card.state === state)
        .map((card) => `<div class="card"><strong>${words.cards[card.title]}</strong><span class="who">${face(card.name)}${card.name} ${card.agent ? badge() : ""}</span></div>`);
      return `<section class="column"><h3>${icon(state)}${label}</h3>${view.state === state ? ours : ""}${rest.join("")}</section>`;
    }).join("");
  }

  function render() {
    const words = text();
    const away = view.step >= 2;
    const onBoard = view.step === LAST && !view.open;
    stage.dataset.step = view.step;
    stage.classList.toggle("is-open", view.open);
    if (!away) blue.style.visibility = "visible";
    blue.inert = away;
    room.inert = !away;
    sheet.setAttribute("aria-hidden", String(view.step === 0 || onBoard));
    sheet.inert = view.step === 0 || onBoard;
    find("[data-caption]").textContent = view.open ? words.opened : words.captions[view.step];
    find("[data-subline]").textContent = view.open ? words.try : onBoard ? words.board : "";
    drawBoard();
    for (const button of pick.children) button.setAttribute("aria-pressed", String(button.dataset.state === view.state));
    for (const button of steps.querySelectorAll("button")) {
      const step = Number(button.dataset.go);
      if (step === view.step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      button.style.setProperty("--fill", step <= view.step ? 1 : 0);
    }
    renderControl();
  }

  function renderControl() {
    const words = text();
    const [symbol, label] = view.step === LAST ? ["again", words.again]
      : view.paused ? ["play", words.resume]
      : view.playing ? ["pause", words.pause]
      : ["next", words.next];
    main.innerHTML = `${icon(symbol)}<span>${label}</span>`;
  }

  function change(update, now = performance.now()) {
    const wasOnBoard = view.step === LAST;
    update();
    const paint = () => {
      render();
      measure();
      settleSlips(now);
    };
    if (view.step === LAST && document.startViewTransition && !calm.matches && !document.hidden) {
      share();
      const transition = document.startViewTransition(() => {
        paint();
        share();
      });
      transition.finished.finally(() => share(false));
      return transition.updateCallbackDone;
    }
    paint();
    if ((view.step > 2 || wasOnBoard) && !calm.matches) caption.animate([{ opacity: 0, translate: "0 .9rem", filter: "blur(6px)" }, {}], { duration: 700, easing: "cubic-bezier(.16, 1, .3, 1)" });
    return Promise.resolve();
  }

  function share(on = true) {
    const card = board.querySelector("button.card");
    for (const [face, title] of [[sheet, sheet.querySelector("h2 > span")], [card, card.querySelector("strong")]]) {
      const shown = on && face.offsetParent;
      face.style.viewTransitionName = shown ? "sheet" : "";
      title.style.viewTransitionName = shown ? "title" : "";
    }
  }

  function settleSlips(now) {
    if (!view.open && !calm.matches) return;
    for (const slip of crowd) Object.assign(slip, targetOf(slip, now), { vx: 0, vy: 0 });
  }

  function go(step, since = performance.now()) {
    if (view.paused) {
      view.paused = false;
      updatePlayback();
    }
    const before = view.step;
    return change(() => {
      Object.assign(view, { step, since, open: false });
      if (step < LAST) view.state = "doing";
      if (step >= LAST) view.playing = false;
      if (step === 0) for (const slip of crowd) slip.landed = false;
      const drawn = step >= 2 ? 1 : 0;
      if (drawn !== curtain.to) Object.assign(curtain, { from: before >= 2 ? 1 : 0, to: drawn, since, wait: drawn ? 350 : 0 });
    }, since);
  }

  function begin() {
    if (stage.getBoundingClientRect().top < -2) stage.scrollIntoView({ block: "start" });
    view.playing = !calm.matches;
    const focused = document.activeElement === leave;
    go(1);
    if (focused) main.focus({ preventScroll: true });
  }

  function advance() {
    if (view.step === LAST) {
      view.playing = false;
      go(0);
      requestAnimationFrame(() => leave.focus({ preventScroll: true }));
    } else if (view.playing) {
      view.paused = !view.paused;
      renderControl();
      updatePlayback();
    } else go(view.step + 1);
  }

  const curtainAt = (now) => (calm.matches ? curtain.to : mix(curtain.from, curtain.to, glide(clamp((now - curtain.since - curtain.wait) / 1150, 0, 1))));

  function seat(slip, now) {
    const { rem, home, half, zone, width } = space;
    const beat = calm.matches ? 0 : Math.min(1, Math.max(0, 5 - elapsed(now) / 1000)) * Math.max(0, Math.sin(now / 1000 * 1.7 + slip.slot[view.lang][0] * 9)) ** 6;
    if (pointer && !narrow.matches && !calm.matches) {
      const reach = slip.ring;
      const centre = { x: pointer.x, y: clamp(pointer.y, zone[0] + 5 * rem, zone[1] - 6 * rem) };
      return {
        x: clamp(centre.x + reach[0] * rem * (1 - beat * 0.12), slip.width / 2 + rem, width - slip.width / 2 - rem),
        y: clamp(centre.y + reach[1] * rem * (1 - beat * 0.12), zone[0], zone[1] - slip.height / 2),
      };
    }
    const [across, down] = narrow.matches ? slip.stack : slip.slot[view.lang];
    const tall = narrow.matches ? (zone[1] - zone[0]) / 2 : half.y;
    return {
      x: clamp(home.x + across * half.x * (1 - beat * 0.16), slip.width / 2 + rem, width - slip.width / 2 - rem),
      y: home.y + down * tall * (1 - beat * 0.2),
    };
  }

  function targetOf(slip, now) {
    if (view.step === 0) return { ...seat(slip, now), turn: slip.tilt };
    if (reached(slip.docks, now)) return { ...slip.dock, turn: 0 };
    const { frame, rem, width } = space;
    const spot = slip.wait[breadth()];
    const adrift = reached([2, 900], now) ? 1 : 0;
    const sway = calm.matches ? 0 : Math.sin(now / 900 + slip.tilt);
    const unfolded = reached(CARD_AT, now);
    const across = unfolded && !narrow.matches ? Math.min(spot[0], -0.3) : spot[0];
    const down = unfolded && narrow.matches ? spot[1] + 0.2 : spot[1];
    const wake = Math.sin(curtainAt(now) * Math.PI) * rem * 5;
    return {
      x: clamp(frame.x + across * frame.width + wake, slip.width / 2 + rem * 0.6, width - slip.width / 2 - rem * 0.6),
      y: frame.y + down * frame.height + adrift * (rem * 0.6 + sway * rem * 0.25),
      turn: slip.tilt * (1 - adrift * 0.4) + adrift * sway * 1.2,
    };
  }

  function follow(body, target, stiffness, damping, dt) {
    body.vx += (stiffness * (target.x - body.x) - damping * body.vx) * dt;
    body.vy += (stiffness * (target.y - body.y) - damping * body.vy) * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
  }

  function moveSlips(now, dt) {
    crowd.forEach((slip, index) => {
      const arrived = calm.matches || view.step > 0 || elapsed(now) >= 700 + index * 430;
      slip.element.classList.toggle("is-here", arrived);
      if (!arrived) {
        slip.x = space.home.x + slip.slot[view.lang][0] * space.width * 1.5;
        slip.y = space.home.y + slip.slot[view.lang][1] * space.height * 1.6;
        slip.vx = slip.vy = 0;
        return;
      }
      const called = view.step > 0 && reached(slip.docks, now);
      const target = targetOf(slip, now);
      if (calm.matches) Object.assign(slip, target);
      else {
        const stiffness = called ? 95 : view.step === 0 ? 74 - index * 7 : 46;
        const damping = called ? 17 : view.step === 0 ? 15 - index * 0.62 : 13;
        for (let part = 0; part < 2; part += 1) follow(slip, target, stiffness, damping, dt / 2);
        slip.turn += (target.turn + clamp(slip.vx * 0.012, -9, 9) - slip.turn) * Math.min(1, dt * 9);
      }
      if (view.step === 0 && !calm.matches && !slip.landed && Math.hypot(target.x - slip.x, target.y - slip.y) < 34) {
        slip.landed = true;
        you.vx -= slip.slot[view.lang][0] * 170;
        you.vy -= slip.slot[view.lang][1] * 130;
      }
      const docked = called && Math.hypot(target.x - slip.x, target.y - slip.y) < 0.9 * space.rem;
      if (docked !== slip.docked) {
        slip.docked = docked;
        slip.element.classList.toggle("is-docked", docked);
        if (!slip.agent) slip.socket.parentElement.classList.toggle("is-read", docked);
      }
      slip.element.style.transform = `translate(${slip.x.toFixed(2)}px, ${slip.y.toFixed(2)}px) translate(-50%, -50%) rotate(${slip.turn.toFixed(2)}deg)`;
      point(slip, aimOf(now), docked);
    });
  }

  function aimOf(now) {
    if (view.step === 0) return narrow.matches ? you : pointer ?? you;
    if (!reached([2, 1700], now)) return { x: you.x + space.gone, y: you.y };
    return { x: space.frame.x + space.frame.width / 2, y: space.frame.y + space.frame.height * 0.36 };
  }

  function point(slip, aim, docked) {
    const angle = Math.atan2(aim.y - slip.y, aim.x - slip.x) - (slip.turn * Math.PI) / 180;
    const across = Math.cos(angle);
    const down = Math.sin(angle);
    const wide = slip.width / 2;
    const tall = slip.height / 2;
    const reach = Math.min(wide / Math.max(Math.abs(across), 1e-4), tall / Math.max(Math.abs(down), 1e-4));
    const corner = Math.min(tall, space.rem * 1.7);
    const sideways = wide / Math.max(Math.abs(across), 1e-4) < tall / Math.max(Math.abs(down), 1e-4);
    const x = sideways ? across * reach : clamp(across * reach, corner - wide, wide - corner);
    const y = sideways ? clamp(down * reach, corner - tall, tall - corner) : down * reach;
    slip.tail.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(45deg) scale(${docked ? 0 : 1})`;
  }

  function moveWord(now, dt) {
    const drawn = curtainAt(now);
    const lean = view.step === 0 && pointer && !narrow.matches && !calm.matches ? { x: (pointer.x - space.home.x) * 0.05, y: (pointer.y - space.home.y) * 0.04 } : { x: 0, y: 0 };
    const target = { x: space.home.x + lean.x, y: space.home.y + lean.y };
    if (calm.matches) Object.assign(you, target);
    else follow(you, target, 120, 13, dt);
    const gone = drawn * space.width * 1.2;
    space.gone = gone;
    word.style.transform = `translate(${(you.x + gone).toFixed(2)}px, ${(you.y - space.ink).toFixed(2)}px) translate(-50%, -50%) skewX(${(-Math.sin(drawn * Math.PI) * 9).toFixed(2)}deg)`;
    word.style.visibility = drawn >= 1 ? "hidden" : "visible";
    blue.style.setProperty("--curtain", (drawn * 1.02).toFixed(4));
    blue.style.setProperty("--curtain-round", Math.min(1, drawn * 9).toFixed(3));
    blue.style.visibility = drawn >= 1 ? "hidden" : "visible";
    stage.classList.toggle("is-light", drawn > 0.12);
    press();
  }

  function press() {
    const spread = space.font * (narrow.matches ? 0.5 : 0.32);
    space.letters.forEach((letter, index) => {
      let load = 0;
      if (view.step === 0) {
        for (const slip of crowd) {
          const x = Math.max(0, Math.abs(slip.x - you.x - letter.x) - slip.width * 0.32) / spread;
          const y = Math.max(0, Math.abs(slip.y - you.y) - slip.height * 0.5) / spread;
          load += Math.exp(-(x * x + y * y));
        }
      }
      const aim = 880 - 560 * Math.min(1, load * 0.62);
      const eased = calm.matches ? aim : mix(you.weights[index], aim, 0.16);
      if (Math.abs(eased - you.weights[index]) < 0.4 && !calm.matches) return;
      you.weights[index] = eased;
      word.children[index].style.fontWeight = Math.round(eased);
    });
  }

  function moveTag(now) {
    if (view.step !== LAST) return;
    const { rem, width, height, rest } = space;
    const near = pointer && !narrow.matches && !calm.matches && pointer.y < height - 11 * rem && pointer.y > 4 * rem ? { x: pointer.x + 0.9 * rem, y: pointer.y + 1.1 * rem } : rest ? { x: rest.x + rest.width - 5 * rem, y: rest.y - 1.4 * rem } : { x: width, y: 0 };
    const entry = calm.matches ? 1 : settle(elapsed(now) / 1300);
    const x = clamp(mix(width * 1.02, near.x, entry), 0, width * 1.02);
    tag.style.transform = `translate(${x.toFixed(1)}px, ${mix(height * 0.35, near.y, entry).toFixed(1)}px) ${entry < 1 ? `scale(${mix(7, 1, entry).toFixed(3)})` : ""}`;
  }

  function mark(now) {
    const card = reached(CARD_AT, now);
    const state = view.step === LAST ? view.state : reached(STARTED_AT, now) ? "doing" : "todo";
    if (stage.classList.contains("is-card") !== card) {
      stage.classList.toggle("is-card", card);
      measure();
    }
    sheet.classList.toggle("is-blank", view.step === 0 || !reached([1, 700], now));
    sheet.classList.toggle("is-scanned", reached(READ_BY_AGENT_AT, now) && view.step === 3);
    const label = text().states[state];
    const shown = find("[data-state-name]");
    if (shown.textContent !== label) {
      shown.textContent = label;
      find("[data-state-icon]").setAttribute("href", `#${state}`);
    }
    if (view.playing) {
      const button = steps.children[view.step - 1]?.firstChild;
      button?.style.setProperty("--fill", clamp((now - view.since) / HOLD[view.step], 0, 1).toFixed(3));
    }
    const day = view.step < 2 ? 0 : view.step === LAST ? 1 : (view.step - 2 + (calm.matches ? 0 : clamp((now - view.since) / HOLD[view.step], 0, 1))) / 4;
    space.day = calm.matches ? day : mix(space.day, day, 0.04);
    wall.style.setProperty("--sun", space.day.toFixed(4));
    desk.style.setProperty("--sun", space.day.toFixed(4));
  }

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0.001, 0.032);
    last = now;
    while (view.playing && view.step > 0 && view.step < LAST && now - view.since >= HOLD[view.step]) go(view.step + 1, view.since + HOLD[view.step]);
    moveWord(now, dt);
    moveSlips(now, dt);
    moveTag(now);
    mark(now);
    animation = requestAnimationFrame(frame);
  }

  function locate(event) {
    const box = stage.getBoundingClientRect();
    if (event.pointerType !== "mouse" || calm.matches) return;
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  stage.addEventListener("pointermove", locate, { passive: true });
  stage.addEventListener("pointerdown", locate, { passive: true });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (event) => { if (event.pointerType !== "mouse") pointer = null; });
  stage.addEventListener("pointerleave", () => {
    pointer = null;
  });

  stage.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Escape" && view.open) show(false);
    if (event.key === "ArrowRight" && view.step < LAST) {
      view.playing = false;
      go(view.step + 1);
    }
    if (event.key === "ArrowLeft" && view.step > 0) {
      view.playing = false;
      go(view.step - 1);
      if (view.step === 0) requestAnimationFrame(() => leave.focus({ preventScroll: true }));
    }
  });

  async function show(open) {
    await change(() => { view.open = open; });
    (open ? find("[data-close]") : board.querySelector("button.card")).focus({ preventScroll: true });
  }

  stage.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button === leave) begin();
    if (button === main) advance();
    if (button.dataset.go) {
      view.playing = false;
      go(Number(button.dataset.go));
    }
    if ("open" in button.dataset) show(true);
    if ("close" in button.dataset) show(false);
    if (button.dataset.state) {
      view.state = button.dataset.state;
      render();
    }
  });

  addEventListener("resize", measure);
  let animation;
  let visible = false;
  let stoppedAt = null;
  let pausedEffects = [];
  function updatePlayback() {
    if (!visible || document.hidden || view.paused) {
      if (stoppedAt === null) {
        pausedEffects = stage.getAnimations({ subtree: true }).filter(effect => effect.playState === "running");
        for (const effect of pausedEffects) effect.pause();
      }
      cancelAnimationFrame(animation);
      stoppedAt ??= performance.now();
    } else {
      if (stoppedAt !== null) {
        const elapsed = performance.now() - stoppedAt;
        view.since += elapsed;
        curtain.since += elapsed;
        stoppedAt = null;
        for (const effect of pausedEffects) {
          if (effect.playState === "paused") effect.play();
        }
        pausedEffects = [];
      }
      cancelAnimationFrame(animation);
      animation = requestAnimationFrame(frame);
    }
  }

  document.fonts.load("800 100px Outfit").catch(() => []).then(() => {
    speak();
    Object.assign(you, space.home);
    view.since = performance.now();
    calm.addEventListener("change", () => {
      if (!calm.matches) return;
      view.playing = false;
      view.paused = false;
      renderControl();
      updatePlayback();
    });
    document.addEventListener("visibilitychange", updatePlayback);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(stage);
  });
})();
