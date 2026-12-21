import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const base = "https://kou-no1.github.io/wariai-lab/";
const browser = await chromium.launch();
try {
  for (const suffix of ["", "?m=1-1&mode=teacher", "?m=5-3"]) {
    for (let attempt = 1; ; attempt++) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      const errors = [],
        assets = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("requestfailed", (r) => errors.push(r.url()));
      page.on("request", (r) => {
        if (
          !r.url().startsWith(base) ||
          !["document", "stylesheet", "script"].includes(r.resourceType())
        )
          errors.push(r.url());
      });
      page.on("response", (r) => {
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
        assert.equal(page.url(), url);
        assert.deepEqual(errors, []);
        assert.deepEqual(assets.map((a) => a.request().resourceType()).sort(), [
          "script",
          "stylesheet",
        ]);
        for (const a of assets) {
          const file = a.url().slice(base.length);
          assert.match(file, /^assets\/[\w-]+\.(css|js)$/);
          assert.ok(
            (await a.body()).equals(await readFile("dist/" + file)),
            file,
          );
          console.log(a.status(), file);
        }
        if (!suffix) {
          await page.locator("#stretch").click({ timeout: 5000 });
        }
        const body = await page.locator("main").innerText();
        assert.ok(body.includes(suffix === "?m=5-3" ? "5-3" : "1-1"));
        assert.equal(body.includes("せんせい"), suffix.includes("teacher"));
        if (suffix === "?m=5-3")
          await page.locator("#pick1").click({ timeout: 5000 });
        await page.locator("#figure").press("ArrowRight", { timeout: 5000 });
        assert.equal(
          await page.locator("#figure").getAttribute("role"),
          "slider",
        );
        assert.deepEqual(errors, []);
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
