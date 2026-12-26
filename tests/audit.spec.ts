import { test, expect } from "@playwright/test";
import ms from "../src/content/missions.json" with { type: "json" };
test("full path", async ({ page: p }, info) => {
  test.setTimeout(120000);
  const external: string[] = [];
  p.on("console", (m) => {
    if (m.type() === "error") external.push(m.text());
  });
  p.on("pageerror", (e) => external.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) external.push(r.url());
  });

  p.on("request", (r) => {
    if (
      new URL(r.url()).origin === info.project.use.baseURL &&
      ["/favicon.svg", "/apple-touch-icon.png"].includes(
        new URL(r.url()).pathname,
      )
    )
      return;
    if (
      new URL(r.url()).origin !== info.project.use.baseURL ||
      !["document", "stylesheet", "script"].includes(r.resourceType())
    )
      external.push(r.url());
  });
  const click = (id: string) =>
    info.project.name === "phone" ? p.tap("#" + id) : p.click("#" + id);
  async function audit(name = "") {
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(0);
    expect(
      await p.locator("button,input,[role=slider]").evaluateAll((es) =>
        es
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.width < 48 ||
              r.height < 48 ||
              r.left < 0 ||
              r.right > innerWidth ||
              !e.ariaLabel
            );
          })
          .map((e) => e.outerHTML),
      ),
    ).toEqual([]);
    expect(
      await p.evaluate(() => {
        const errors: string[] = [];
        for (const el of document.querySelectorAll(
          "header, header button,article,article button,summary,.formula,.solution, .why",
        )) {
          const r = el.getBoundingClientRect();
          if (
            r.left < 0 ||
            r.right > innerWidth + 0.5 ||
            r.top < -0.5 ||
            r.bottom > document.documentElement.scrollHeight + 1 ||
            (el.closest("header") && r.bottom > innerHeight)
          )
            errors.push(el.tagName + ":" + r.top);
        }
        for (const g of document.querySelectorAll(".vessel")) {
          const t = g.querySelector("text")!,
            b = g.querySelector("rect")!;
          if (
            +t.getAttribute("x")! !==
            +b.getAttribute("x")! + +b.getAttribute("width")! / 2
          )
            errors.push("misaligned");
        }
        return errors;
      }),
    ).toEqual([]);
    if (name && process.env.CAPTURE !== "0")
      await p.screenshot({
        path: "shots/" + info.project.name + "-" + name + ".png",
        fullPage: true,
      });
  }
  await p.goto("/");
  await audit("top");
  await click("stretch");
  const times: number[] = [];
  const samples: {
    id: string;
    round: number;
    tick: number;
    axis: string;
    total: number;
    sync: number;
  }[] = [];
  const move = async (
    id: string,
    round: number,
    t: number,
    limit: number,
    vertical: boolean,
    h: number,
  ) => {
    const sample = await p.locator("#figure").evaluate(
      async (el, [n, max, vert, height]) => {
        const b = el.getBoundingClientRect(),
          s = b.width / 320;
        await new Promise(requestAnimationFrame);
        const t = performance.now();
        const e = {
          bubbles: true,
          clientX:
            b.left +
            (vert ? (height === 120 ? 68 : 160) : 16 + (288 * n) / max) * s,
          clientY: b.top + (vert ? 185 - (height * n) / max : 123) * s,
          pointerId: 1,
        };
        el.dispatchEvent(new PointerEvent("pointerdown", e));
        el.dispatchEvent(new PointerEvent("pointerup", e));
        if (el.getAttribute("aria-valuenow") !== String(n))
          throw Error(el.outerHTML.slice(0, 200));
        const sync = performance.now() - t;
        await new Promise(requestAnimationFrame);
        return { total: performance.now() - t, sync };
      },
      [t, limit, +vertical, h],
    );
    times.push(sample.total);
    samples.push({
      id,
      round,
      tick: t,
      axis: vertical ? "vertical" : "horizontal",
      ...sample,
    });
  };
  for (const [idx, m] of ms.entries()) {
    for (const [j, r] of (
      m.rounds as import("../src/round").Round[]
    ).entries()) {
      await expect(p.locator("header b")).toContainText(m.id);
      if (r.predict) {
        await audit(m.id + "-predict");
        await click("pick0");
      }
      await expect(p.locator("input")).toHaveCount(0);
      await expect(p.locator(".formula,details")).toHaveCount(0);
      const g = [r.target.value].flat(2) as number[];
      if (idx < 2) {
        if (await p.evaluate(() => "speechSynthesis" in window))
          await expect(p.locator("#read")).toBeVisible();
        if (idx === 1 && j === 1)
          await expect(p.locator("#figure")).not.toContainText("½");
      }
      await audit(m.id + "-play-" + (j + 1));
      await expect(p.locator(".badge")).toBeVisible();
      if (r.setup.unknownBase) {
        await expect(p.locator("#figure")).not.toContainText("？");
        await expect(p.locator("#figure")).toContainText("1（ぜんぶ）");
      }
      if (await p.locator("#doses").count()) {
        expect(
          await p
            .locator("#doses button")
            .evaluateAll((es) =>
              es.every(
                (e) =>
                  e.getBoundingClientRect().bottom <= innerHeight &&
                  e.scrollWidth <= e.clientWidth,
              ),
            ),
        ).toBe(true);
      }
      if (idx === 18 && j > 0) await audit("5-3-round" + (j + 1));
      if (idx === 2 && !j) {
        await move(m.id, j + 1, 400, 1000, true, 160);
        await click("check");
        await expect(p.locator("h2")).toHaveText("おしい！");
        await audit("1-3-close");
        await click("retry");
      }
      if (idx === 0 && j === 1) {
        await move(m.id, j + 1, 8, 12, false, 0);
        await click("check");
        await expect(p.locator(".line")).toHaveCount(2);
        await click("retry");
      }
      if (r.setup.pourUnit === "cup") {
        for (const [u, v] of g.entries()) {
          const button = p.locator('[data-cup="' + u + '"]');
          const mine = r.setup.cups!.filter((c) => c.role === "mine")[
            Math.floor(u / 2)
          ];
          if (await button.count())
            for (let z = (u % 2 ? mine.water : mine.juice) ?? 0; z < v; z++)
              await button.evaluate((e) => (e as HTMLElement).click());
        }
        await click("check");
      } else
        for (const val of g) {
          const t =
            idx === 18
              ? [500, 250, 750][j]
              : idx === 19
                ? [40, 20, 60][j]
                : m.play === "pour"
                  ? Math.round(val * 1000)
                  : val;
          await move(
            m.id,
            j + 1,
            t,
            idx === 14
              ? r.setup.baseTape!
              : r.setup.compareTape
                ? Math.max(
                    m.max,
                    Math.ceil(
                      (m.max * r.setup.compareTape) / r.setup.baseTape!,
                    ),
                  )
                : m.max,
            m.play === "pour",
            [3, 18].includes(idx) ? 120 : 160,
          );
          await click("check");
        }
      await expect(p.locator(".PERFECT")).toHaveCount(1);
      if (r.predict)
        await expect(p.locator(".answer")).toContainText(
          r.predict.options[r.predict.correct].display,
        );
      await expect(p.locator(".formula")).toBeVisible();
      await expect(p.locator(".formula")).toHaveCount(1);
      if (m.stage === 1 || ["3-1", "4-4"].includes(m.id))
        await expect(p.locator("article")).not.toContainText(
          /2\.04|[%％]|ぴったりの れい/,
        );

      await expect(p.locator(".solution svg")).toBeVisible();
      if (m.play === "pour")
        await expect(p.locator(".vessel").first()).toBeVisible();
      else
        expect(
          await p
            .locator(".reference")
            .evaluate((el) => el.getBoundingClientRect().height),
        ).toBeGreaterThan(50);
      if (r.setup.unknownBase)
        await expect(p.locator(".joined")).toHaveCount(1);
      if (idx < 2)
        await expect(p.locator(".division.row0")).toHaveCount(
          r.setup.baseTape! + 1,
        );
      await audit(m.id + "-perfect-" + (j + 1));
      await p
        .locator(".solution summary")
        .evaluate((el) => (el as HTMLElement).click());
      await expect(p.locator("details[open] div").first()).toBeVisible();
      await audit(m.id === "3-2" && !j ? "3-2-details" : "");
      await p.locator("#next").scrollIntoViewIfNeeded();
      await expect(p.locator("#next")).toBeInViewport({ ratio: 0.99 });
      await click("next");
    }
    await expect(p.locator(".NAMING .formula")).toBeVisible();
    await audit(m.id + "-naming");
    await click("next");
    await audit(m.id + "-real");
    await expect(p.locator('[id^="word-"]')).toBeVisible();
    if (idx === 19) {
      await click("map");
      await expect(p.locator(".pots div")).toHaveCount(5);
      await audit();
      await click("home");
    } else await click("next");
  }
  expect(
    await p.evaluate(
      () => JSON.parse(localStorage.getItem("manabitane:wariai-lab:v1")!).done,
    ),
  ).toHaveLength(20);
  if (process.env.FRAME_LOG)
    console.log("FRAME_LOG " + JSON.stringify(samples));
  console.log("frames", times.length, "maximum ms", Math.max(...times));
  expect(Math.max(...times)).toBeLessThanOrEqual(100);
  await click("pour");
  await expect(p.locator("header b")).toContainText("1-3");
  expect(external).toEqual([]);
});
test("teacher and reset", async ({ page: p }) => {
  await p.goto("/");
  await p.evaluate(() => {
    localStorage.setItem("other", "ok");
    localStorage.setItem("manabitane:wariai-lab:v1", '{"done":["1-2"]}');
  });
  const snapshot = () => p.evaluate(() => JSON.stringify(localStorage));
  const before = await snapshot();
  await p.goto("/?m=1-1&mode=teacher");
  await p.locator("input").press("End");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.press("ArrowLeft");
  await p.click("#check");
  await expect(p.locator(".PERFECT")).toBeVisible();
  await p.click("#mute");
  expect(await snapshot()).toEqual(before);
  await p.goto("/?m=bad");
  await p.focus("#adult");
  await p.keyboard.down("Enter");
  await p.waitForTimeout(2100);
  await p.keyboard.up("Enter");
  await p.click("#reset");
  await p.click("#confirm");
  expect(await snapshot()).toBe('{"other":"ok"}');
});
test("direct drag and audio request", async ({ page: p }) => {
  await p.addInitScript(() => {
    const original = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (t) {
      performance.mark("sound");
      original.call(this, t);
    };
    document.addEventListener(
      "pointerdown",
      () => performance.mark("touch"),
      true,
    );
  });
  await p.goto("/?m=1-3");
  const box = (await p.locator("#figure").boundingBox())!;
  const x = box.x + box.width * 0.75;
  await p.mouse.move(x, box.y + box.height * 0.8);
  await p.mouse.down();
  await p.mouse.move(x, box.y + box.height * 0.55);
  await p.mouse.up();
  expect(Number(await p.locator("#figure").getAttribute("aria-valuenow"))).toBe(
    Math.round(((185 - 210 * 0.55) * 20) / 160) * 50,
  );
  const ms = await p.evaluate(
    () =>
      performance.getEntriesByName("sound")[0].startTime -
      performance.getEntriesByName("touch")[0].startTime,
  );
  console.log("audio request ms", ms);
  expect(ms).toBeLessThanOrEqual(100);
});
test("hold and keyboard", async ({ page: p }) => {
  await p.goto("/?m=1-3");
  const b = p.locator("#figure");
  await b.hover();
  await p.mouse.down();
  await p.waitForTimeout(420);
  await p.mouse.up();
  const n = Number(await b.getAttribute("aria-valuenow"));
  expect(n).toBeGreaterThan(20);
  await p.waitForTimeout(100);
  await expect(b).toHaveAttribute("aria-valuenow", String(n));
  await b.press("ArrowRight");
  await expect(b).toHaveAttribute("aria-valuenow", String(n + 50));
});
test("visual feedback and adult guidance", async ({ page: p }) => {
  await p.goto("/?m=1-1");
  for (let k = 0; k < 4; k++) {
    await p.click("#check");
    await expect(p.locator("h2")).toHaveText("もうすこし");
    if (k === 3) await expect(p.locator(".ghost")).toHaveCount(1);
    await p.click("#retry");
  }
  await p.click("#home");
  await p.focus("#adult");
  await p.keyboard.down("Space");
  await p.waitForTimeout(2100);
  await p.keyboard.up("Space");
  await p.locator("summary").first().click();
  await expect(p.getByText(/平成29年告示/)).toBeVisible();
  await expect(p.locator(".directory button")).toHaveCount(20);
});
test("5-2 can enter 11 and 12, retry, and solve", async ({ page: p }) => {
  await p.goto("/?m=5-2");
  const add = async (n: number) => {
    for (let j = 0; j < n; j++)
      await p
        .locator('[data-cup="0"]')
        .evaluate((el) => (el as HTMLElement).click());
  };
  await add(4);
  await p.click("#check");
  await p.click("#next");
  await add(11);
  await p.click("#check");
  await expect(p.locator(".line")).toHaveCount(2);
  await p.click("#retry");
  await p.click("#clear");
  await add(8);
  await p.click("#check");
  await expect(p.locator(".PERFECT")).toBeVisible();
});
test("5-3 complementary pitchers", async ({ page: p }) => {
  await p.goto("/?m=5-3");
  await p.click("#pick1");
  const b = p.locator("#figure");
  const box = (await b.boundingBox())!;
  for (const [x, expected] of [
    [68, 250],
    [250, 750],
  ]) {
    await p.mouse.click(
      box.x + (box.width * x) / 320,
      box.y + (box.width * 155) / 320,
    );
    expect(
      Math.abs(Number(await b.getAttribute("aria-valuenow")) - expected),
    ).toBeLessThan(10);
  }
});
test("relative icons return 200", async ({ page }) => {
  await page.goto("/");
  for (const [rel, file] of [
    ["icon", "favicon.svg"],
    ["apple-touch-icon", "apple-touch-icon.png"],
  ]) {
    const path = await page
      .locator('link[rel="' + rel + '"]')
      .getAttribute("href");
    expect(path).toBe("./" + file);
    const res = await page.request.get(new URL(path!, page.url()).href);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/");
    console.log(file, res.status());
  }
});
test("step back and reset individual cups", async ({ page: p }) => {
  for (const id of ["1-3", "4-4", "5-2"]) {
    await p.goto("/?m=" + id);
    if (await p.locator("#pick0").count()) await p.click("#pick0");
    for (const j of id === "4-4" ? [0, 1, 2, 3] : [0]) {
      const plus = p.locator('[data-cup="' + j + '"]'),
        less = p.locator('[data-less="' + j + '"]');
      await expect(less).toBeDisabled();
      await plus.press("Enter");
      await expect(less).toBeEnabled();
      await less.click();
      await expect(less).toBeDisabled();
      await plus.click();
    }
    await p.click("#clear");
    await expect(p.locator("[data-less]:enabled")).toHaveCount(0);
    if (id === "5-2") await expect(p.locator('[data-cup="1"]')).toBeDisabled();
  }
});
test("fill, correct, and solve without resetting", async ({ page: p }) => {
  await p.goto("/?m=1-3");
  const add = async (j: number, n: number) => {
    for (let k = 0; k < n; k++)
      await p
        .locator('[data-cup="' + j + '"]')
        .evaluate((el) => (el as HTMLElement).click());
  };
  await add(0, 11);
  await add(1, 9);
  await expect(p.locator("[data-cup]:enabled")).toHaveCount(0);
  await p.click('[data-less="0"]');
  await expect(p.locator("#check")).toBeDisabled();
  await add(1, 1);
  await p.click("#check");
  await expect(p.locator(".formula")).toHaveText("200 ÷ 400 ＝ 1/2");
});
test("accepted pitcher input snaps to exact mixture", async ({ page: p }) => {
  await p.goto("/?m=5-3");
  await p.click("#pick1");
  const f = p.locator("#figure");
  for (let i = 0; i < 9; i++) await f.press("ArrowRight");
  await expect(f).toHaveAttribute("aria-valuenow", "450");
  await p.click("#check");
  await expect(p.locator(".formula")).toHaveText(
    "0.1 × 150 ＋ 0.3 × 150 ＝ 60",
  );
  await expect(p.locator(".solution")).not.toContainText(
    /135mL|165mL|ぴったりの れい/,
  );
});
import wp from "../src/content/word-problems.json" with { type: "json" };
test("word problems all steps", async ({ page: p }, info) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!r.url().startsWith(info.project.use.baseURL!)) errors.push(r.url());
  });
  const check = async (name = "") => {
    const geometry = await p.locator(".model svg").evaluate((svg) => {
      const { width, height } = (svg as SVGSVGElement).viewBox.baseVal;
      const labels = Array.from(svg.querySelectorAll("text"), (el) => ({
        v: el.textContent,
        r: el.getBBox(),
      }));
      const issues: string[] = [];
      labels.forEach(({ v, r }, i) => {
        if (
          r.x < 0 ||
          r.y < 0 ||
          r.x + r.width > width ||
          r.y + r.height > height
        )
          issues.push(v + " outside: " + [r.x, r.y, r.width, r.height]);
        for (const { v: t, r: b } of labels.slice(i + 1)) {
          if (
            r.x < b.x + b.width &&
            b.x < r.x + r.width &&
            r.y < b.y + b.height &&
            b.y < r.y + r.height
          )
            issues.push(v + " overlaps " + t);
        }
      });
      return issues;
    });
    expect(geometry, p.url() + " " + name).toEqual([]);

    expect(
      await p.evaluate(() => {
        const h = document.querySelector("header")!.getBoundingClientRect();
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          h.top + scrollY >= -1 &&
          h.bottom + scrollY <= innerHeight &&
          [...document.querySelectorAll("button")].every((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.left >= 0 &&
              r.right <= innerWidth + 1 &&
              r.width >= 44 &&
              r.height >= 44
            );
          })
        );
      }),
      name,
    ).toBeTruthy();
    if (
      name &&
      process.env.CAPTURE !== "0" &&
      ["phone", "laptop"].includes(info.project.name)
    )
      await p.screenshot({
        path: "shots/" + info.project.name + "-word-" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  };
  const click = async (a: string, v: string | number = "") => {
    const el = p.locator('[data-act="' + a + '"][data-value="' + v + '"]');
    await el.evaluate((e) => (e as HTMLButtonElement).click(), undefined, {
      timeout: 2500,
    });
  };
  const formula = async (f: string) => {
    for (const t of f.split(" ")) await click("card", t);
    await click("test");
  };
  for (const [i, w] of wp.entries()) {
    const sample = [
      "1-1",
      "2-1",
      "2-2",
      "4-2",
      "4-4",
      "3-2",
      "3-3",
      "4-3",
      "5-1",
      "5-3",
      "5-4",
    ].includes(w.id);
    await p.goto("/?m=" + w.id + "&mode=word");
    await expect(p.locator(".step1")).toBeVisible();
    await check(sample ? w.id + "-read" : "");
    for (const s of [1, 2]) {
      if (s === 2) await check(sample ? w.id + "-line" : "");
      for (const j of [1, 0, 2]) {
        await click("token", j);
        await click("slot", w.roles[j]);
      }
    }
    for (const _ of w.conversion) {
      const c = p.locator(".conversion button");
      await expect(c).toBeEnabled();
      await c.scrollIntoViewIfNeeded();
      await expect(c).toBeInViewport({ ratio: 0.99 });
      if (info.project.use.hasTouch) await c.tap();
      else await c.click();
    }
    await check();
    for (const [k, err] of w.wrong.entries()) {
      await formula(err.formula);
      await expect(p.locator(".mistake")).toHaveCount(1);
      await expect(p.locator(".feedback")).toHaveText(err.hint);
      await check(sample ? w.id + "-wrong-" + k : "");
      await click("clear");
    }
    await formula(w.equivalentFormulas[0] ?? w.formula);
    await check(sample ? w.id + "-answer" : "");
    for (const k of w.id === "4-4" ? "3/2" : w.answer) await click("key", k);
    await click("unit", w.units[0]);
    await click("finish");
    await expect(p.locator(".step5")).toBeVisible();
    await check(sample ? w.id + "-done" : "");
  }
  await p.click("#map");
  await expect(p.locator(".pair .challenge", { hasText: "✓" })).toHaveCount(20);
  await p.click("#word-9");
  await expect(p.locator(".step1")).toBeVisible();
  expect(errors).toEqual([]);
});
test("word progress persists apart from play and resets", async ({
  page: p,
}) => {
  await p.goto("/?m=3-2&mode=word");
  const tap = async (a: string, v: string | number = "") =>
    p
      .locator('[data-act="' + a + '"][data-value="' + v + '"]')
      .click({ timeout: 3000 });
  for (let k = 0; k < 2; k++)
    for (const j of [0, 1, 2]) {
      await tap("token", j);
      await tap("slot", j);
    }
  await tap("convert");
  for (const v of ["1000", "×", "0.7"]) await tap("card", v);
  await tap("test");
  for (const v of "700") await tap("key", v);
  await tap("unit", "円");
  await tap("finish");
  await p.reload();
  const read = () =>
    p.evaluate(() =>
      JSON.parse(localStorage.getItem("manabitane:wariai-lab:v1") || "{}"),
    );
  expect(await read()).toMatchObject({ words: ["3-2"], done: [] });
  await p.click("#home");
  await p.focus("#adult");
  await p.keyboard.down("Space");
  await p.waitForTimeout(2100);
  await p.keyboard.up("Space");
  await p.click("#reset");
  await p.click("#confirm");
  expect(await read()).toEqual({});
});
test("read prompt once without ruby duplication", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: "ja-JP", localService: true }],
        cancel() {},
        speak(u: { text: string }) {
          document.body.dataset.spoken = u.text;
        },
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    });
  });
  await page.goto("/?m=1-1&mode=word");
  await expect(page.locator(".prompt rt").first()).toBeAttached();
  await page.click("#read");
  const spoken = await page.locator("body").getAttribute("data-spoken");
  expect(spoken).toContain("赤いテープ");
  expect(spoken).not.toMatch(/赤あか|青あお|何なん/);
  expect(spoken?.match(/30cm/g)).toHaveLength(1);
});

test("compare tapes: counts, handle, idle guide and exact ratios", async ({
  page: p,
}) => {
  await p.clock.install();
  for (const [id, rows] of [
    [
      "2-1",
      [
        [10, 6, "0.6"],
        [8, 5, "0.625"],
        [4, 3, "0.75"],
      ],
    ],
    [
      "2-4",
      [
        [8, 6, "0.75"],
        [8, 10, "1.25"],
        [5, 6, "1.2"],
      ],
    ],
  ] as const) {
    await p.goto("/?m=" + id);
    for (const [base, n, value] of rows) {
      const f = p.locator("#figure");
      await expect(f).not.toContainText(/→|0\./);
      await expect(f.locator(".shot")).toHaveCount(id === "2-1" ? base : 0);
      if (id === "2-1")
        await expect(f.locator('.shot:not([fill="white"])')).toHaveCount(n);
      else await expect(f.locator(".tomato")).toHaveCount(base + n);
      async function verifyCells(result = false) {
        let step = 0;
        for (const [row, cells] of [base, n].entries()) {
          const edges = result
            ? await p
                .locator(".solution .division.row" + row)
                .evaluateAll((lines) =>
                  lines.map(
                    (line) => (line as SVGPathElement).getPointAtLength(0).x,
                  ),
                )
            : await f
                .locator(".marks")
                .nth(row)
                .evaluate((group) => {
                  const bar = group.previousElementSibling as SVGRectElement;
                  const start = bar.x.baseVal.value;
                  return [
                    start,
                    ...Array.from(
                      group.querySelectorAll("rect"),
                      (line) =>
                        line.x.baseVal.value + line.width.baseVal.value / 2,
                    ),
                    start + bar.width.baseVal.value,
                  ];
                });
          expect(edges.length).toBe(cells + 1);
          if (row === 0) step = (edges[cells] - edges[0]) / cells;
          expect(step).toBeGreaterThan(0);
          for (let j = 1; j <= cells; j++)
            expect(edges[j] - edges[j - 1]).toBeCloseTo(step, 3);
        }
      }
      await verifyCells();
      const grip = await f.locator(".grip").boundingBox();
      const goal = await f.locator(".goal-shadow").boundingBox();
      expect(grip!.width).toBeGreaterThanOrEqual(48);
      const y = grip!.y + grip!.height / 2;
      await p.mouse.move(grip!.x + grip!.width / 2, y);
      await p.mouse.down();
      await expect(f.locator(".pull-guide")).toHaveCSS("display", "none");
      if (base === 10) {
        await p.mouse.up();
        await p.clock.fastForward(5100);
        await expect(f.locator(".pull-guide")).toHaveCSS("display", "inline");
        await p.emulateMedia({ reducedMotion: "reduce" });
        await expect(f.locator(".still-arrow")).toBeVisible();
        await expect(f.locator(".pull-hand")).toHaveCSS(
          "animation-name",
          "none",
        );
        await p.mouse.down();
      }
      await p.mouse.move(goal!.x + goal!.width, y, { steps: 3 });
      await p.mouse.up();
      await expect(f).toHaveAttribute("aria-valuenow", "40");
      await verifyCells();
      await p.locator("#check").click();
      await expect(p.locator(".solution svg text")).toHaveText([
        id === "2-1" ? "うった" : "きょねん",
        id === "2-1" ? "はいった" : "ことし",
        "1",
        value,
      ]);
      await verifyCells(true);
      await p.locator("#next").click();
    }
  }
});

test("warm audio once per page, respect mute and direct entry", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor() {
        super();
        performance.mark("audio-init");
      }
    };
  });
  const count = () =>
    page.evaluate(() => performance.getEntriesByName("audio-init").length);
  for (const entry of ["stretch", "pour"]) {
    await page.goto("/");
    expect(await count()).toBe(0);
    await page.click("#" + entry);
    expect(await count()).toBe(1);
    await page.locator("#figure").press("ArrowRight");
    expect(await count()).toBe(1);
  }
  // Reach the map without initializing audio, then restore support at entry.
  await page.goto("/?m=1-1");
  await page.evaluate(() => {
    Object.defineProperty(window, "testAudio", { value: window.AudioContext });
    Object.defineProperty(window, "AudioContext", {
      value: undefined,
      configurable: true,
    });
  });
  for (const n of [8, 12, 10]) {
    await page.locator("#figure").evaluate((el, tick) => {
      const b = el.getBoundingClientRect();
      const e = {
        bubbles: true,
        clientX: b.left + ((16 + (288 * tick) / 12) * b.width) / 320,
        clientY: b.top + 90,
        pointerId: 1,
      };
      for (const type of ["pointerdown", "pointerup"])
        el.dispatchEvent(new PointerEvent(type, e));
    }, n);
    await page.click("#check");
    await page.click("#next");
  }
  await page.click("#next");
  await page.click("#map");
  await page.evaluate(() => {
    Object.defineProperty(window, "AudioContext", {
      value: Reflect.get(window, "testAudio"),
    });
  });
  expect(await count()).toBe(0);
  await page.click("#go4");
  expect(await count()).toBe(1);
  await page.goto("/?m=1-1");
  expect(await count()).toBe(0);
  await page.locator("#figure").press("ArrowRight");
  expect(await count()).toBe(1);
  await page.click("#mute");
  await page.goto("/");
  await page.click("#stretch");
  await page.locator("#figure").press("ArrowRight");
  expect(await count()).toBe(0);
  await page.click("#mute");
  expect(await count()).toBe(1);
  await page.click("#mute");
  await page.click("#mute");
  expect(await count()).toBe(1);
});
test("audio unavailable or blocked still allows playing", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", {
      value: location.search
        ? class {
            constructor() {
              throw Error("blocked");
            }
          }
        : undefined,
    });
  });
  for (const path of ["/", "/?blocked=1"]) {
    await page.goto(path);
    await page.click("#stretch");
    const f = page.locator("#figure"),
      before = await f.getAttribute("aria-valuenow");
    await f.press("ArrowRight");
    await expect(f).not.toHaveAttribute("aria-valuenow", before!);
  }
  expect(errors).toEqual([]);
});
