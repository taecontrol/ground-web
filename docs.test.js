import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { unstable_dev } from "wrangler";
import { chromium } from "playwright";

let worker, browser, origin;
before(async () => {
  worker = await unstable_dev("worker.js", {port: 0, persist: false, logLevel: "error", experimental: {disableExperimentalWarning: true}});
  origin = "http://127.0.0.1:" + worker.port;
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
});
after(async () => {
  await browser?.close();
  await worker?.stop();
});

for (const [lang, prefix] of [["es", "/es"], ["en", ""]]) {
  const base = prefix + "/docs/0.4/";
  test(lang + " keeps the 0.2 and 0.3 manuals available alongside the 0.4 beta", async t => {
    const previous = [prefix + "/docs/0.3/", prefix + "/docs/0.2/"];
    const index = await (await fetch(origin + prefix + "/llms.txt")).text();
    for (const path of previous) assert.ok(!index.includes(path));
    for (const [path, tag] of [[base, "v0.4.1"], [previous[0], "v0.3.0"], [previous[1], "v0.2.0"]]) {
      const entry = await fetch(origin + path);
      assert.equal(entry.url, origin + path + "installation");
      const text = await entry.text();
      assert.ok(text.includes("git clone --branch " + tag + " https://github.com/taecontrol/ground.git"));
      assert.doesNotMatch(text, /ground-preview|--branch main/);
    }
    const upgrade = await (await fetch(origin + base + "upgrades.md")).text();
    const warning = upgrade.indexOf("SEMANTIC_SEARCH_ENABLED=false");
    assert.ok(warning >= 0 && warning < upgrade.indexOf("git switch --detach v0.4.1"));
    assert.doesNotMatch(upgrade, /FETCH_HEAD|git fetch origin main/);
    for (const [path, version] of [[previous[0], "0.3.0"], [previous[1], "0.2.0"]]) {
      const names = readdirSync("dist" + path).filter(file => file.endsWith(".md"));
      assert.equal(names.length, 19);
      for (const file of names) {
        const url = origin + path + file.slice(0, -3);
        for (const accept of ["text/html", "text/markdown"]) {
          const response = await fetch(url, {headers: {accept}});
          assert.equal(response.status, 200, url);
          assert.ok(response.headers.get("content-type").startsWith(accept));
          const body = await response.text();
          if (accept === "text/markdown") {
            assert.equal(body, readFileSync("dist" + path + file, "utf8"));
            assert.doesNotMatch(body, /<nav|<button|\{#/);
          } else assert.ok(body.includes("Ground " + version + " Beta"));
        }
      }
    }
    const page = await browser.newPage({viewport:{width:390, height:844}});
    t.after(() => page.close());
    await page.goto(origin + base + "search");
    for (const target of [...previous, base]) {
      await page.locator(".mobile-menu").click();
      await page.locator(".editions summary").click();
      await page.locator(`.editions a[href="${target}search"]`).click();
      await page.waitForURL(origin + target + "search");
      assert.equal(await page.locator("#meaning").count(), target === previous[1] ? 0 : 1);
      assert.equal(await page.locator(".preview").count(), 0);
    }
  });
  test(lang + " keeps one article URL for HTML, raw Markdown and clients without a preference", async () => {
    const entry = await fetch(origin + prefix + "/docs", {redirect: "manual"});
    assert.equal(entry.status, 302);
    assert.equal(new URL(entry.headers.get("location")).pathname, base + "installation");
    const names = readdirSync("dist" + base).filter(name => name.endsWith(".md"));
    const index = await (await fetch(origin + prefix + "/llms.txt")).text();
    assert.equal(names.length, 19);
    for (const file of names) assert.ok(index.includes(base + file), file);
    for (const file of names) {
      const url = origin + base + file.slice(0, -3);
      const md = readFileSync("dist" + base + file, "utf8");
      assert.doesNotMatch(md, /<nav|<button|data:image|Ver Markdown|View Markdown|\{#/);
      for (const [suffix, accept, type] of [
        ["", "text/html, */*;q=0.8", "text/html"],
        ["", "text/markdown", "text/markdown"],
        ["", "*/*", "text/markdown"],
        [".md", "text/html", "text/markdown"],
      ]) {
        const response = await fetch(url + suffix, {headers: {accept}});
        assert.equal(response.status, 200, url + suffix);
        assert.ok(response.headers.get("content-type").startsWith(type), url + suffix);
        const body = await response.text();
        assert.doesNotMatch(body, /Ground 0\.4 · (Preview|Vista previa)|Ground null/);
        if (type === "text/markdown") assert.equal(body, md);
        else {
          assert.ok(body.includes("Ground 0.4.1 Beta"));
          assert.ok(body.includes('<html lang="' + lang + '">'));
          assert.ok(body.includes('<h1>' + md.split("\n")[0].slice(2) + '</h1>'));
          assert.match(response.headers.get("vary"), /accept/i);
        }
      }
    }
    const guide = origin + base + "installation";
    const headers = {accept: "text/markdown;q=0.5, text/html"};
    const preferred = await fetch(guide + "/", {headers});
    assert.equal(preferred.url, guide);
    assert.match(preferred.headers.get("content-type"), /^text\/html/);
    assert.equal((await fetch(guide, {headers: {accept: "application/json"}})).status, 406);
    const board = await fetch(origin + base + "notes-and-boards.md");
    assert.ok((await board.text()).includes("https://ground.taecontrol.com/" + lang + "-board-desktop.webp"));
    assert.equal((await fetch(origin + base + "missing")).status, 404);
  });

  test(lang + " follows the installation link to card ordering in the same edition", async t => {
    const edition = origin + base;
    const page = await browser.newPage({viewport:{width:390, height:844}});
    t.after(() => page.close());
    await page.goto(edition + "installation");
    await page.locator('#download a[href$="#order"]').click();
    assert.equal(page.url(), edition + "notes-and-boards#order");
    assert.ok(await page.locator("#order h2").isVisible());
    const source = await fetch(edition + "installation.md");
    assert.match(await source.text(), /\]\(notes-and-boards\.md\)/);
  });

  for (const width of [320, 390, 1024, 1440]) {
    test(lang + " " + width + " navigates, searches and changes language at the same section", async (t) => {
      const page = await browser.newPage({viewport:{width, height:844}, permissions:["clipboard-read","clipboard-write"]});
      page.setDefaultTimeout(3500);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      t.after(async () => {await page.close(); assert.deepEqual(errors, [])});
      await page.goto(origin + (prefix || "/"));
      await page.locator('.crowd a[href="' + prefix + '/docs"]').click();
      await page.waitForURL("**" + base + "installation");
      await page.evaluate(()=>document.fonts.ready);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth), width);
      assert.equal(await page.getByText(/Ver Markdown|View Markdown/).count(),0);
      await page.locator(".copy").first().click();
      assert.match(await page.evaluate(()=>navigator.clipboard.readText()), /git clone --branch v0\.4\.1/);
      if (width < 600) await page.locator(".mobile-menu").click();
      await page.locator('.chapter-nav a[href$="/configuration"]').click();
      await page.waitForURL("**" + base + "configuration");
      // Send the shortcut once the new document is interactive, after the browser transition.
      await page.locator(".search-open").click({ trial: true });
      await page.keyboard.press("Control+k");
      const field = page.locator('dialog input');
      await field.fill("zzzzzz");
      await page.locator("dialog .empty").waitFor();
      await field.fill("proxy");
      await field.press("Enter");
      await page.waitForURL("**/configuration#trusted-proxy");
      await page.locator('.language[href$="#trusted-proxy"]').click();
      const translated = (lang === "es" ? "" : "/es") + "/docs/0.4/configuration#trusted-proxy";
      await page.waitForURL(origin + translated);
      await page.waitForFunction(() => !document.activeViewTransition);
      await page.reload();
      assert.equal(await page.locator("html").getAttribute("lang"),lang === "es" ? "en":"es");
      assert.ok(page.url().endsWith("#trusted-proxy"));
      assert.ok(await page.locator("#trusted-proxy").evaluate(el=>el.getBoundingClientRect().top >= document.querySelector(".top").offsetHeight-1));
    });
  }
  test(lang + " provides chapter and section links without JavaScript", async t=>{
    const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:360,height:740}});
    t.after(()=>page.close());
    page.setDefaultTimeout(3500);
    await page.goto(origin + base + "installation");
    await page.locator(".local summary").click();
    await page.locator(".local a").last().click();
    assert.ok(page.url().includes("#"));
    await page.locator('.chapter-nav a[href$="/configuration"]').click();
    assert.ok(page.url().endsWith("/configuration"));
  });
}

test("an explicit Markdown charset gets the preferred representation", async () => {
  const headers = { accept: "text/markdown; charset=utf-8, text/html;q=0.3" };
  const response = await fetch(origin + "/docs/0.2/installation", { headers });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/markdown; charset=utf-8");
});

test("language switch keeps a selected section even when the whole page fits", async t => {
  const page = await browser.newPage({ viewport: {width: 1920, height: 1080}, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(origin + "/docs/0.2/search");
  await page.locator('.desktop a[href="#filters"]').click();
  await page.locator(".language").click();
  assert.equal(page.url(), origin + "/es/docs/0.2/search#filters");
  await page.waitForLoadState();
  assert.equal(await page.locator('.desktop a[aria-current]').getAttribute("href"), "#filters");
  await page.locator(".language").click();
  assert.equal(page.url(), origin + "/docs/0.2/search#filters");
});

test("large default type leaves the mobile header controls reachable", async t => {
  const page = await browser.newPage({ viewport: {width: 320, height: 568}, reducedMotion: "reduce" });
  t.after(() => page.close());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.setFontSizes", {fontSizes: {standard: 24}});
  for (const path of ["/es/docs", "/es"]) {
    await page.goto(origin + path);
    await page.evaluate(() => document.fonts.ready);
    const actions = page.locator(".top-inner button:visible, .top-inner a:visible, .crowd .top a:visible");
    for (const action of await actions.all()) {
      const box = await action.boundingBox();
      assert.ok(box.x >= 0 && box.x + box.width <= 320, await action.getAttribute("class"));
      await action.click({trial: true, timeout: 3000});
    }
  }
});

test("canceling search returns keyboard focus to the mobile chapter list", async t => {
  const page = await browser.newPage({ viewport: {width: 390, height: 844}, reducedMotion: "reduce" });
  t.after(() => page.close());
  await page.goto(origin + "/es/docs");
  await page.locator(".mobile-menu").press("Enter");
  await page.keyboard.press("Tab");
  const link = page.locator('.chapter-nav a[href$="/first-steps"]');
  assert.ok(await link.evaluate(el => el.matches(":focus")));
  await page.keyboard.press("Control+k");
  await page.locator("dialog input").press("Escape");
  await page.locator("dialog").waitFor({state: "hidden"});
  assert.ok(await link.evaluate(el => el.matches(":focus")));
});

test("search shows why sections match and keeps the field reachable through a long list", async t => {
  const page = await browser.newPage({viewport: {width: 390, height: 640}, reducedMotion: "reduce"});
  t.after(() => page.close());
  page.setDefaultTimeout(3500);
  await page.goto(origin + "/docs");
  await page.locator(".search-open").click();
  const input = page.locator("dialog input");
  await input.fill("requ");
  const links = page.locator("#results a");
  assert.match(await links.first().innerText(), /Requirements/);
  for (const text of await links.allTextContents()) assert.match(text, /requ/i);
  const top = (await input.boundingBox()).y;
  await input.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.ok(await links.nth(1).evaluate(el => el.matches(":focus")));
  await page.keyboard.press("ArrowUp");
  assert.ok(await links.first().evaluate(el => el.matches(":focus")));
  await links.last().scrollIntoViewIfNeeded();
  assert.equal((await input.boundingBox()).y, top);
  await page.getByRole("button", {name: "Clear", exact: true}).click();
  assert.equal(await input.inputValue(), "");
  assert.ok(await input.evaluate(el => el.matches(":focus")));
  assert.equal(await links.count(), 19);
});

test("clear and close leave room to edit the query at double text size", async t => {
  const page = await browser.newPage({viewport: {width: 320, height: 640}, reducedMotion: "reduce"});
  t.after(() => page.close());
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.setFontSizes", {fontSizes: {standard: 32}});
  for (const path of ["/docs", "/es/docs"]) {
    await page.goto(origin + path);
    await page.keyboard.press("Control+k");
    const input = page.locator("dialog input");
    await input.fill("requ");
    assert.ok(await input.evaluate(el => el.clientWidth >= el.scrollWidth));
    await page.locator(".search-clear").click();
    await page.locator(".dialog-close").click();
  }
});

test("Enter opens the highlighted search result after using arrows or the pointer", async t => {
  const page = await browser.newPage({reducedMotion: "reduce"});
  t.after(() => page.close());
  page.setDefaultTimeout(3500);
  await page.goto(origin + "/docs");
  await page.keyboard.press("Control+k");
  const input = page.locator("dialog input");
  await input.fill("requ");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowDown");
  const links = page.locator("#results a");
  assert.ok(await links.first().evaluate(el => el.getBoundingClientRect().top >= el.parentElement.getBoundingClientRect().top));
  await links.nth(1).hover();
  await input.press("Enter");
  await page.waitForURL("**/inbox#respond");
});
