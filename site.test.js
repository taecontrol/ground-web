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
const step = (page) => page.locator(".stage").getAttribute("data-step");
const reducedMotion = "reduce";
const sizes = [[320, 568], [360, 640], [375, 667], [390, 844], [768, 1024], [844, 390], [1024, 768], [1440, 900]];

for (const [lang, path] of [["en", "/"], ["es", "/es"]]) {
  test(lang + " offers the whole product tour without scripts or an account", async (t) => {
    const page = await visit(t, path, { javaScriptEnabled: false, reducedMotion, viewport: {width: 360, height: 640} });
    assert.equal(await page.locator("html").getAttribute("lang"), lang);
    assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://ground.taecontrol.com" + path);
    assert.equal(await page.locator("link[hreflang]").count(), 3);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator("[data-leave]").isVisible(), false);
    await page.click(".explore");
    await page.click('label[for="card"]');
    await page.locator(".card-screen .shot").waitFor();
    assert.ok((await page.locator(".card-screen img").evaluate(el => el.currentSrc)).endsWith(lang + "-card-phone.webp"));
    assert.ok(await page.isVisible(".response"));
    assert.equal(await page.locator("#uses article").count(), 3);
    assert.equal(await page.locator("#faq summary").count(), 5);
    await page.locator("summary").last().click();
    assert.match(await page.locator("details[open] p").innerText(), /Apache 2.0/);
    assert.equal(await page.locator(".actions a").first().getAttribute("href"), lang === "en" ? "/docs" : "/es/docs");
    await page.click(".end .lang");
    assert.notEqual(await page.locator("html").getAttribute("lang"), lang);
  });

  for (const [width, height] of sizes) {
    test(lang + " " + width + " fits the launch, card and controls, including keyboard navigation", async (t) => {
      const page = await visit(t, path, { viewport: { width, height }, reducedMotion });
      assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
      assert.equal(await step(page), "0");
      await page.focus("[data-leave]");
      await page.keyboard.press("Enter");
      for (let i = 1; i <= 6; i++) {
        if (i > 1) await page.keyboard.press("ArrowRight");
        await page.waitForSelector('.stage[data-step="' + i + '"]');
        await page.waitForTimeout(85);
        const frame = await page.evaluate((i) => {
          const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
          const {top, bottom, left, right} = rect(i === 6 ? ".board" : ".sheet");
          return {top, bottom, left, right, title: rect(i === 1 ? ".saving" : ".room .caption").bottom, controls: rect(".tour").top};
        }, i);
        assert.ok(frame.top >= frame.title - 2 && frame.bottom <= frame.controls + 1 && frame.left >= 0 && frame.right <= width, i + " " + JSON.stringify(frame));
        assert.equal(await page.locator("[title]").count(), 0);
        if (width <= 390 && i >= 2 && i <= 5) {
          const rectangles = await page.evaluate(() => {
            const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
            return [
              rect('.slip[data-who="leo"]').bottom,
              rect(".why p").top,
              rect('.slip[data-who="codex"]').bottom,
              getComputedStyle(document.querySelector('.slip[data-who="codex"]')).visibility,
            ];
          });
          assert.ok(rectangles[0] <= rectangles[1], "Leo's question clears the answer " + rectangles);
          if (rectangles[3] === "visible") assert.ok(rectangles[2] < frame.controls, "Codex clears playback " + rectangles);
          if (i >= 4) assert.ok(await page.evaluate(() => document.querySelector(".why p").getBoundingClientRect().bottom < document.querySelector(".flap").getBoundingClientRect().top), "the fold clears the decision");
        }
      }
      await page.click("[data-open]");
      await page.click('[data-state="done"]');
      assert.equal(await page.locator('[data-state="done"]').getAttribute("aria-pressed"), "true");
      await page.keyboard.press("Escape");
      assert.ok(await page.isVisible(".column:last-child [data-open]"));
      await page.focus("[data-main]");
      await page.keyboard.press("Enter");
      await page.waitForSelector("[data-leave]:focus");
      assert.equal(await step(page), "0");
    });
  }

  for (const [width, height] of [[390, 844], [1280, 820]]) {
    test(lang + " " + width + " explores every real screen and changes agents without moving the page", async (t) => {
      const page = await visit(t, path, { reducedMotion, viewport: {width, height} });
      await page.click(".explore");
      await page.focus("#board");
      const start = await page.locator("#agents").boundingBox();
      for (const name of ["board", "card", "work", "inbox"]) {
        if (name !== "board") await page.keyboard.press("ArrowRight");
        assert.equal(await page.isChecked("#" + name), true);
        const link = page.locator("." + name + "-screen .shot");
        await link.click();
        const photo = page.locator("dialog[open] img");
        await photo.evaluate(img => img.decode());
        assert.ok((await photo.getAttribute("src")).endsWith(lang + "-" + name + (width < 576 ? "-phone" : "-desktop") + ".webp"));
        await page.keyboard.press("Escape");
        assert.equal(await page.isVisible("dialog"), false);
        assert.equal((await page.locator("#agents").boundingBox()).height, start.height);
        await page.focus("#" + name);
      }
      assert.equal(await step(page), "0");
      await page.click(".agent button");
      await page.locator(".response").waitFor();
      assert.match(await page.locator(".response").innerText(), /Tuesday|martes/);
      assert.equal((await page.locator("#agents").boundingBox()).height, start.height);
      await page.click(".response a");
      assert.equal(await page.isChecked("#card"), true);
      await page.click(".agent button");
      await page.locator(".response").waitFor({state:"hidden"});
      await page.locator("summary").first().click();
      assert.ok(await page.locator("details[open] p").isVisible());
    });
  }
}

test("the demo waits for consent, plays through the board and replays", async (t) => {
  const page = await visit(t, "/", { viewport: {width: 1366, height: 768} });
  await page.clock.install();
  await page.clock.fastForward(12000);
  assert.equal(await step(page), "0");
  await page.click("[data-leave]");
  await page.clock.fastForward(4200);
  assert.equal(await step(page), "2");
  await page.click("[data-main]");
  const frozen = await page.locator(".crowd").getAttribute("style");
  await page.clock.fastForward(8000);
  assert.equal(await page.locator(".crowd").getAttribute("style"), frozen);
  assert.equal(await page.locator("[data-main]").innerText(), "Resume");
  assert.equal(await step(page), "2");
  await page.click("[data-main]");
  assert.equal(await step(page), "2");
  await page.clock.fastForward(4750);
  assert.equal(await step(page), "3");
  assert.match(await page.locator(".sheet").ariaSnapshot(), /Monday is a holiday/);
  await page.click('[data-go="6"]');
  await page.locator("[data-open]").waitFor();
  await page.click("[data-main]");
  await page.click("[data-leave]");
  await page.clock.fastForward(23000);
  await page.locator("[data-open]").waitFor();
  assert.equal(await step(page), "6");
});

test("the film animates nothing that Safari 27.3 fails to paint while the page updates every frame", async (t) => {
  const page = await visit(t, "/", { viewport: {width: 390, height: 640} });
  const animated = () => page.evaluate(() => {
    const keys = document.querySelector(".stage").getAnimations({ subtree: true }).filter((animation) => !animation.effect.target.closest("a, .leave")).flatMap((animation) => animation.effect.getKeyframes().flatMap(Object.keys));
    return { film: keys.includes("--away"), stalled: keys.filter((key) => ["opacity", "transform", "translate", "rotate", "scale", "filter"].includes(key)) };
  });
  await page.click("[data-leave]");
  assert.deepEqual(await animated(), { film: true, stalled: [] });
  for (const control of [2, 3, 4, 5, 1, 6].map((number) => `[data-go="${number}"]`).concat("[data-open]", "[data-close]")) {
    await page.click(control);
    assert.deepEqual((await animated()).stalled, [], control);
  }
});

test("a reduced-motion scene stays still between keyboard actions", async (t) => {
  const page = await visit(t, "/es", { reducedMotion, viewport: {width: 390, height: 844} });
  await page.click("[data-leave]");
  await page.click('[data-go="2"]');
  const positions = () => page.evaluate(() =>
    Array.from(document.querySelectorAll(".slip, .wall"), el => el.getAttribute("style")),
  );
  await page.waitForTimeout(100);
  const atRest = await positions();
  await page.waitForTimeout(350);
  assert.deepEqual(await positions(), atRest);
});
