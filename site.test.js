import assert from "node:assert/strict";
import { test, before, after } from "node:test";
import { chromium } from "playwright";
import { resolve } from "node:path";

let browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => browser?.close());

async function visit(t, path, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(4000);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  await page.route("https://ground.taecontrol.com/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const file = path === "/" ? "index.html" : path === "/es" ? "es.html" : path.slice(1);
    return route.fulfill({ path: resolve("dist", file) });
  });
  await page.goto("https://ground.taecontrol.com" + path);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

for (const [lang, path, answer] of [
  ["en", "/", "one package"],
  ["es", "/es", "un solo paquete"],
]) {
  test(
    lang + " keeps the decision, board and installation guide usable without JavaScript",
    async (t) => {
      const page = await visit(t, path, {
        javaScriptEnabled: false,
        viewport: { width: 320, height: 640 },
      });
      assert.equal(await page.locator("html").getAttribute("lang"), lang);
      assert.equal(await page.locator("[rel=canonical]").getAttribute("href"), page.url());
      assert.ok((await page.locator("#example").innerText()).toLowerCase().includes(answer));
      assert.ok((await page.locator("h1").innerText()).includes("chats"));
      assert.ok((await page.locator("#line").innerText()).includes("Codex"));
      assert.ok(await page.locator("#play").isHidden());
      const sheet = await page.locator("#threads").boundingBox();
      assert.ok(
        sheet.x >= 0 && sheet.x + sheet.width <= 320,
        "The chat messages fit without scripts",
      );
      await page.locator("label[for=board-view]").click();
      const img = page.locator("figure:visible img");
      await img.scrollIntoViewIfNeeded();
      await img.evaluate((el) => el.decode());
      assert.ok((await img.evaluate((el) => el.currentSrc)).endsWith(lang + "-board-phone.webp"));
      await page.locator("summary").first().click();
      await page.locator("details[open] p").waitFor({ state: "visible" });
      assert.equal(
        await page.locator(".guide").getAttribute("href"),
        "https://github.com/taecontrol/ground#install",
      );
      await page.locator(".languages a:not([aria-current])").click();
      await page.waitForLoadState("load");
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator("html").getAttribute("lang"), lang === "en" ? "es" : "en");
    },
  );

  test(lang + " links the answer to the note and the final scene to the board", async (t) => {
    const page = await visit(t, path, {
      reducedMotion: "reduce",
      viewport: { width: 390, height: 844 },
    });
    const play = page.locator("#play");
    for (let i = 0; i < 3; i++) await play.click();
    const citation = page.getByRole("link", { name: /Ground.*142|142.*Ground/ });
    await citation.click();
    assert.equal(new URL(page.url()).hash, "#example");
    assert.ok(await page.locator("#card-view").isChecked());
    await play.click();
    await page.locator(".legend").click();
    assert.ok(await page.locator("#board-view").isChecked());
    const board = await page.locator("figure:visible figcaption").innerText();
    assert.match(board, /Ana/);
    assert.match(board, /Sol/);
  });

  test(lang + " advances one scene per keypress with reduced motion", async (t) => {
    const page = await visit(t, path, { reducedMotion: "reduce" });
    for (const [width, height] of [
      [320, 568],
      [320, 680],
      [390, 844],
      [540, 640],
      [700, 600],
      [701, 600],
      [1366, 768],
      [768, 720],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        () => document.querySelector("#board").viewBox.baseVal.width === innerWidth,
      );
      const play = page.locator("#play");
      const button = await play.boundingBox();
      assert.ok(button.y + button.height <= height, "Playback starts within the viewport");
      await play.focus();
      for (let n = 0; n < 5; n++) {
        const box = await page.locator(n < 2 ? "#threads" : ".s" + n).boundingBox();
        const c = await page.locator(".controls").boundingBox();
        const title = await page.locator("#line").boundingBox();
        assert.ok(
          box.y >= title.y + title.height &&
            box.y + box.height < c.y &&
            box.x >= 0 &&
            box.x + box.width <= width,
          lang + " " + width + " scene " + n + " fits between title and controls",
        );
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
        if (n === 3)
          assert.ok(
            (await page.locator("#description").textContent()).toLowerCase().includes(answer),
          );
        await page.keyboard.press("Enter");
      }
    }
  });
}

test("play, pause, resume and replay the 20-second example", async (t) => {
  const page = await visit(t, "/", {});
  await page.clock.install();
  const play = page.getByRole("button", { name: "Watch the example" });
  await play.click();
  await page.clock.fastForward(5400);
  await page.getByRole("button", { name: "Pause" }).click();
  const time = await page.locator("#time").textContent();
  await page.clock.fastForward(6000);
  assert.equal(await page.locator("#time").textContent(), time);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.fastForward(15100);
  await page.getByRole("button", { name: "Replay" }).click();
  assert.equal(await page.locator("#time").textContent(), "0:00");
});

for (const viewport of [
  { width: 1280, height: 820 },
  { width: 390, height: 844 },
]) {
  test(
    "the illustration and controls stay in place without a hover tooltip at " +
      viewport.width +
      "px",
    async (t) => {
      const page = await visit(t, "/es", { viewport });
      const board = page.locator("#board");
      const play = page.locator("#play");
      const opening = await board.boundingBox();
      const button = await play.boundingBox();
      await page.clock.install();
      await play.click();
      for (const offset of [1200, 5000, 5000, 5000]) {
        await page.clock.fastForward(offset);
        assert.deepEqual(await board.boundingBox(), opening);
        assert.deepEqual(await play.boundingBox(), button);
      }
      await board.hover();
      assert.equal(await board.locator("title").count(), 0);
      const description = await board.getAttribute("aria-labelledby");
      assert.match(await page.locator("#" + description).textContent(), /Ana.*Sol/);
    },
  );
}

test("open either in-progress card from the illustrated example", async (t) => {
  const page = await visit(t, "/", { viewport: { width: 390, height: 844 } });
  for (const name of ["card", "agent"]) {
    await page.locator('label[for="board-view"]').click();
    await page.locator('.shot label[for="' + name + '-view"]').click();
    assert.ok(await page.locator("#" + name + "-view").isChecked());
    await page.locator("#board-view + label + figure").waitFor({ state: "hidden" });
    const image = page.locator("figure:visible img");
    await image.scrollIntoViewIfNeeded();
    await image.evaluate((img) => img.decode());
    assert.ok((await image.evaluate((img) => img.currentSrc)).endsWith(name + "-phone.webp"));
  }
});
test("the first paint matches the interactive layout even with a delayed script", async (t) => {
  const page = await visit(t, "/es", { viewport: { width: 390, height: 844 } });
  let release;
  const hold = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/film.js", async (route) => {
    await hold;
    await route.fallback();
  });
  await page.reload({ waitUntil: "commit" });
  await page.locator("#threads").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const before = await page
    .locator("#guides,#threads,.legend")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  release();
  await page.locator("#play").waitFor();
  const after = await page
    .locator("#guides,#threads,.legend")
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
  for (let index = 0; index < before.length; index++)
    for (const prop of ["x", "y", "width", "height"])
      assert.ok(Math.abs(before[index][prop] - after[index][prop]) < 1, prop + " stays in place");
});

test("pausing mid-transition keeps a readable heading and the citation always opens its note", async (t) => {
  const page = await visit(t, "/", {});
  await page.clock.install({ time: new Date("2026-01-01T00:00:00") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:02"));
  const play = page.locator("#play");
  await play.click();
  await page.clock.runFor(350);
  await play.click();
  const heading = page.getByRole("heading", { level: 1 });
  await heading.waitFor();
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  assert.equal(await heading.evaluate((el) => getComputedStyle(el.parentNode).opacity), "1");
  await play.click();
  await page.clock.fastForward(11000);
  await page.locator("#citation").waitFor();
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const link = await page.locator("#citation").boundingBox();
  await page.clock.fastForward(3730);
  assert.equal(await page.locator(".film").getAttribute("data-scene"), "4");
  await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2);
  assert.ok(await page.locator("#card-view").isChecked());
});
