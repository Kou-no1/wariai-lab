import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const base = "https://kou-no1.github.io/wariai-lab/";
const site = "https://manabitane.jp/wariai-lab/";
const browser = await chromium.launch();
try {
  for (const suffix of [
    "",
    "?m=1-1&mode=teacher",
    "?m=1-3",
    "?m=3-3",
    "?m=5-1",
    "?m=3-1",
    "?m=3-2",
    "?m=3-2&mode=word",
    "?m=5-3&mode=word",
    "?m=5-3",
    "?m=5-3&mode=teacher",
  ]) {
    for (let attempt = 1; ; attempt++) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      const errors = [],
        assets = [];
      const icons = ["favicon.svg", "apple-touch-icon.png"];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("requestfailed", (r) => errors.push(r.url()));
      const entries = [
        base + suffix,
        site + suffix,
        "http://manabitane.jp/wariai-lab/" + suffix,
      ];
      page.on("request", (r) => {
        if (icons.some((name) => site + name === r.url())) return;
        if (
          r.resourceType() === "document" &&
          r.frame() === page.mainFrame() &&
          entries.includes(r.url())
        ) {
          console.log("navigation", r.url());
          return;
        }
        if (
          !r.url().startsWith(site + "assets/") ||
          !["stylesheet", "script"].includes(r.resourceType())
        )
          errors.push(r.url());
      });
      page.on("response", (r) => {
        if (
          r.request().resourceType() === "document" &&
          [301, 302, 303, 307, 308].includes(r.status())
        )
          return;
        if (!r.ok()) errors.push(r.status() + " " + r.url());
        if (["stylesheet", "script"].includes(r.request().resourceType()))
          assets.push(r);
      });
      try {
        const url = base + suffix;
        const response = await page.goto(url, {
          waitUntil: "networkidle",
          timeout: 20000,
        });
        assert.equal(response.status(), 200);
        assert.equal(page.url(), site + suffix);
        assert.deepEqual(errors, []);
        assert.deepEqual(assets.map((a) => a.request().resourceType()).sort(), [
          "script",
          "stylesheet",
        ]);
        for (const a of assets) {
          const file = a.url().slice(site.length);
          assert.match(file, /^assets\/[\w-]+\.(css|js)$/);
          assert.ok(
            (await a.body()).equals(await readFile("dist/" + file)),
            file,
          );
          console.log(a.status(), file);
        }
        if (!suffix)
          for (const [j, name] of icons.entries()) {
            const href = await page
              .locator('link[rel="' + (j ? "apple-touch-icon" : "icon") + '"]')
              .getAttribute("href");
            assert.equal(href, "./" + name);
            const res = await page.request.get(site + name);
            assert.equal(res.status(), 200);
            assert.ok(
              (await res.body()).equals(await readFile("dist/" + name)),
            );
            console.log(name, res.status(), "matches deployed build");
          }
        if (!suffix) {
          await page.locator("#stretch").click({ timeout: 5000 });
        }
        const body = await page.locator("main").innerText();
        assert.ok(body.includes(new URL(url).searchParams.get("m") ?? "1-1"));
        assert.equal(body.includes("せんせい"), suffix.includes("teacher"));
        if (suffix.endsWith("mode=word")) {
          const tap = async (a, v = "") =>
            page
              .locator('[data-act="' + a + '"][data-value="' + v + '"]')
              .click({ timeout: 3000 });
          const mix = suffix.startsWith("?m=5-3");
          for (let k = 1; k <= 2; k++) {
            for (const [j, role] of (mix ? [1, 0, 2] : [0, 1, 2]).entries()) {
              await tap("token", j);
              await tap("slot", role);
            }
          }
          if (!mix) {
            await tap("convert");
            for (const v of ["1000", "×", "0.3"]) await tap("card", v);
            await tap("test");
            assert.ok((await page.locator(".mistake").count()) === 1);
            await tap("clear");
          }
          for (const v of mix
            ? ["0.1x", "＋", "0.3(300−x)", "＝", "75"]
            : ["1000", "×", "0.7"])
            await tap("card", v);
          await tap("test");
          for (const v of mix ? "75" : "700") await tap("key", v);
          await tap("unit", mix ? "mL" : "円");
          await tap("finish");
          assert.equal(await page.locator(".step5").count(), 1);
          console.log("Word problem completed", suffix);
        } else {
          if (suffix.startsWith("?m=5-3"))
            await page.locator("#pick1").click({ timeout: 5000 });
          await page.locator("#figure").press("ArrowRight", { timeout: 5000 });
          assert.equal(
            await page.locator("#figure").getAttribute("role"),
            "slider",
          );
          if (suffix === "?m=1-3") {
            await page.locator("#clear").click({ timeout: 3000 });
            const less = page.locator('[data-less="0"]');
            assert.ok(await less.isDisabled());
            await page.locator('[data-cup="0"]').click({ timeout: 3000 });
            await less.click({ timeout: 3000 });
            assert.ok(await less.isDisabled());
            console.log("juice stepper PASS");
          }
          if (suffix === "?m=3-3" || suffix === "?m=5-1") {
            assert.ok(
              (await page.locator("#figure").textContent()).includes(
                "1（ぜんぶ）",
              ),
            );
          }
          if (["?m=1-3", "?m=3-1", "?m=3-2"].includes(suffix)) {
            const f = page.locator("#figure");
            await f.press("Home");
            if (suffix === "?m=1-3")
              await f.evaluate((el) => {
                const b = el.getBoundingClientRect();
                for (const type of ["pointerdown", "pointerup"])
                  el.dispatchEvent(
                    new PointerEvent(type, {
                      pointerId: 1,
                      bubbles: true,
                      clientX: b.left + b.width * 0.7,
                      clientY: b.top + (b.width * 105) / 320,
                    }),
                  );
              });
            else
              for (let k = 0; k < (suffix === "?m=3-1" ? 12 : 7); k++)
                await f.press("ArrowRight");
            await page.locator("#check").click({ timeout: 3000 });
            await page.locator("summary").click({ timeout: 3000 });
            assert.ok((await page.locator("header").boundingBox()).y >= 0);
            console.log(await page.locator(".formula").innerText());
          }
        }
        assert.deepEqual(errors, []);
        console.log("console errors 0, HTTP errors 0");
        console.log(
          "PASS",
          url,
          "HTTP 200, matching build, external requests 0",
        );
        break;
      } catch (e) {
        console.log("Attempt", attempt, e.message, errors);
        if (attempt >= 8) throw e;
        await new Promise((resolve) => setTimeout(resolve, 10000));
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
