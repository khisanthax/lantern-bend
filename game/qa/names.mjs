import { mkdirSync } from "node:fs";
mkdirSync("evidence/names", { recursive: true });
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const browser = process.argv.includes("webkit")
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROMIUM || undefined,
      args: ["--enable-unsafe-swiftshader"],
    });
try {
  const p = await browser.newPage({
    viewport: { width: 950, height: 680 },
    hasTouch: true,
  });
  const failures = [];
  p.on("pageerror", (e) => {
    failures.push(e.message);
    console.log(e.message);
  });
  const go = (key) =>
    p
      .locator('button[data-do="' + key + '"]:visible')
      .first()
      .tap({ timeout: 45000 });
  const ready = () =>
    p.waitForFunction(
      () => window.lb && !document.querySelector("#player-tag").hidden,
      undefined,
      {
        timeout: 60000,
      },
    );
  await p.goto("http://127.0.0.1:5177/");
  await ready();
  await go("menu");
  await go("username");
  const fields = p.locator("#username-settings select");
  await fields.nth(0).selectOption("River");
  await fields.nth(1).selectOption("Otter");
  await p.locator("#username-settings button").tap();
  await p.waitForSelector('#username-settings [role=status]:has-text("Saved")');
  await p.screenshot({ path: "evidence/names/name-settings.png" });
  await go("close");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "evidence/names/name-game.png" });
  const check = async () => {
    const ok = await p.evaluate(() => {
      const v = lb.view,
        h = v.hero.position,
        xy = v.screen(h, h.y - v.height + 2.14);
      const e = document.querySelector("#player-tag"),
        r = e.getBoundingClientRect();
      return (
        !e.hidden &&
        Math.abs(r.x + r.width / 2 - xy.x) < 2 &&
        Math.abs(r.bottom + 5 - xy.y) < 2 &&
        getComputedStyle(e).pointerEvents === "none" &&
        e.textContent === "River Otter"
      );
    });
    assert(ok);
  };
  await check();
  await p.evaluate(() => {
    lb.view.yaw += 1;
    lb.view.zoom = 20;
    lb.g.s.p.x += 1;
  });
  await p.waitForTimeout(900);
  await check();
  await p.reload();
  await ready();
  await check();
  console.log("Touch rename, avatar tracking, orbit, zoom and reload passed");
  await go("menu");
  await go("practice");
  await p.waitForFunction(() => lb.g.s.slot === "practice");
  await p.waitForTimeout(600);
  await check();
  await go("menu");
  await go("return");
  await p.waitForFunction(() => lb.g.s.slot === "normal");
  await p.waitForTimeout(600);
  await check();
  await go("look");
  await p.waitForFunction(() => document.querySelector("#player-tag").hidden);
  await go("close");
  await ready();
  await p.evaluate(() => lb.view.zoom = 65);
  await p.waitForFunction(() => lb.view.span > 50 && document.querySelector("#player-tag").hidden);
  await p.evaluate(() => lb.view.zoom = 14);
  await ready();
  await p.evaluate(() => lb.g.s.p.dead = 120);
  await p.waitForFunction(() => lb.g.s.p.dead && document.querySelector("#player-tag").hidden);
  await p.evaluate(() => lb.g.s.p.dead = 0);
  await ready();
  console.log("Badge hidden during preview, distant zoom and death and restored afterward");
  const id = "A".repeat(26);
  await p.route("**/access/nickname", (route) =>
    route.fulfill({ json: { managed: true, name: "Sunny Fox" } }),
  );
  await p.route("**/access/profile", (route) =>
    route.fulfill({ json: { id } }),
  );
  await p.route("**/managed-test", async (route) => {
    const r = await p.request.get("http://127.0.0.1:5177/");
    await route.fulfill({
      contentType: "text/html",
      body: (await r.text()).replace(
        "<head>",
        '<head><meta name="lb-player" content="' + id + '">',
      ),
    });
  });
  await p.goto("http://127.0.0.1:5177/managed-test");
  await ready();
  assert.equal(await p.locator("#player-tag").textContent(), "Sunny Fox");
  await go("menu");
  await go("username");
  assert.equal(await fields.count(), 0);
  assert(
    (await p.locator("#username-settings").textContent()).includes("Manager assigned"),
  );
  assert.deepEqual(failures, []);
  console.log("Managed fixture alias and read-only controls passed");
} finally {
  await browser.close();
}
