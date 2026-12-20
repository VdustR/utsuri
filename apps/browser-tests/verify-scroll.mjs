import { setTransparency } from "../../scripts/verify-media.ts";
import assert from "node:assert/strict";

export async function verifyScroll(page) {
  const rows = Array.from({ length: 20 }, (_, i) => `<button style="height:40px">Item ${i}</button>`).join(
    "",
  );
  await page.evaluate((items) => {
    const host = document.createElement("div");
    host.id = "scroll-check";
    host.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--ut-canvas);padding:20px";
    host.innerHTML = `<div style="position:relative;display:flex;flex-direction:column;width:300px;height:280px">
      <header class="ut-scroll-header">Title</header>
      <div class="ut-scroll-body">${items}<input type="checkbox" tabindex="-1" style="position:absolute;top:650px;width:1px;height:1px;opacity:0"></div>
      <footer class="ut-scroll-footer">Actions</footer>
    </div>
    <div class="ut-menu-content" style="max-height:160px">${items}</div>`;
    document.body.append(host);
  }, rows);
  const host = page.locator("#scroll-check");
  const list = host.locator(".ut-scroll-body").locator("..");
  const edge = (selector, pseudo = "::before") =>
    host.locator(selector).evaluate((el, part) => {
      const style = getComputedStyle(el, part);
      return style.content !== "none" && style.backdropFilter !== "none" && Number(style.opacity) > 0;
    }, pseudo);
  const paint = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    );
  const scroll = async (el, y) => {
    await el.evaluate((node, top) => {
      node.scrollTop = top;
    }, y);
    await paint();
  };
  const position = () =>
    host.evaluate((el) => {
      const box = (selector) => el.querySelector(selector).getBoundingClientRect();
      return [box("header").bottom, box("footer").top, box(".ut-scroll-body").width];
    });
  await setTransparency(page, "reduce");
  await paint();
  assert.equal(await edge("footer"), false);
  assert.equal(await list.evaluate((el) => el.scrollHeight > el.clientHeight), true);
  await setTransparency(page);
  await paint();
  assert.ok(
    await list.evaluate(
      (el) =>
        el.scrollHeight > el.clientHeight &&
        getComputedStyle(el).overflowY === "auto" &&
        getComputedStyle(el.querySelector(".ut-scroll-body")).overflowY === "visible",
    ),
    "Only the frame should scroll",
  );
  const initial = await position();
  const range = () => list.evaluate((el) => el.scrollHeight - el.clientHeight);
  const initialRange = await range();
  await scroll(list, 6);
  assert.ok(
    await list.evaluate(
      (el) =>
        parseFloat(
          getComputedStyle(el.querySelector("header"), "::before").getPropertyValue("--ut-edge-depth"),
        ) <= 7,
    ),
  );
  await scroll(list, 0);
  assert.equal(await edge("header"), false);
  if (!(await edge("footer"))) {
    const detail = await host.locator("footer").evaluate((el) => {
      const style = getComputedStyle(el, "::before");
      return {
        content: style.content,
        opacity: style.opacity,
        blur: style.backdropFilter,
        timeline: style.animationTimeline,
        range: style.animationRange,
        depth: style.getPropertyValue("--ut-edge-depth"),
        transparency: matchMedia("(prefers-reduced-transparency: reduce)").matches,
        motion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      };
    });
    assert.fail("Missing footer edge " + JSON.stringify(detail));
  }
  for (const bar of ["header", "footer"]) {
    await host.locator(bar).hover();
    await page.mouse.wheel(0, 90);
    await page.waitForFunction(
      () => document.querySelector("#scroll-check header").parentElement.scrollTop > 0,
    );
    await scroll(list, 0);
  }
  await scroll(list, 120);
  assert.deepEqual(await position(), initial);
  assert.equal(await range(), initialRange);
  assert.ok(
    await list.evaluate(
      (el) =>
        parseFloat(
          getComputedStyle(el.querySelector("header"), "::before").getPropertyValue("--ut-edge-depth"),
        ) > 20,
    ),
  );
  assert.equal(await edge("header"), true);
  await scroll(list, 10000);
  assert.equal(await edge("footer"), false);
  assert.ok(
    await list.evaluate(
      (el) =>
        Math.abs(
          el.querySelector("button:last-of-type").getBoundingClientRect().bottom -
            el.querySelector("footer").getBoundingClientRect().top,
        ) <= 1,
    ),
  );
  const menu = host.locator(".ut-menu-content");
  await scroll(menu, 100);
  assert.equal(await edge(".ut-menu-content"), true);
  assert.equal(await edge(".ut-menu-content", "::after"), true);
  await menu
    .locator("button")
    .nth(10)
    .evaluate((el) => el.scrollIntoView({ block: "nearest" }));
  assert.ok(
    await menu.evaluate(
      (el) => el.getBoundingClientRect().bottom - el.children[10].getBoundingClientRect().bottom >= 20,
    ),
  );
  await host.locator(".ut-scroll-body").evaluate((el) => el.replaceChildren(el.firstElementChild));
  await paint();
  assert.equal(await edge("header"), false);
  assert.equal(await edge("footer"), false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await paint();
  assert.equal(await edge(".ut-menu-content"), false);
  assert.match(await menu.evaluate((el) => getComputedStyle(el).maskImage), /gradient/);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await host.evaluate((el) => el.remove());
  console.log("PASS [scroll] fixed edges, focus clearance, short content and fallback");
}

export async function verifyPinnedPixels(host, surface = "table") {
  const navigation = surface === "navigation";
  const selector = navigation ? ".ut-nav-list" : "tbody td:nth-child(2), tbody td:nth-child(3)";
  const samples = [];
  const pattern = "repeating-linear-gradient(90deg, black 0 2px, white 2px 4px)";
  for (const background of ["black", "white", pattern, ...(navigation ? [] : [pattern])]) {
    if (samples.length === 3) await host.evaluate((el) => el.style.setProperty("--ut-scroll-blur", "0px"));
    await host.evaluate(
      (el, { paint, selector }) => {
        for (const cell of el.querySelectorAll(selector)) {
          cell.style.background = paint;
        }
      },
      { paint: background, selector },
    );
    const png = await host.screenshot({ scale: "css" });
    samples.push(
      await host.evaluate(
        async (el, { data, navigation }) => {
          const bitmap = await createImageBitmap(
            new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: "image/png" }),
          );
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(bitmap, 0, 0);
          bitmap.close();
          const points = () => {
            if (navigation) {
              const edge = el.querySelector("header").offsetHeight;
              return [
                [140, edge - 24],
                [140, edge - 3],
                [140, edge + 8],
              ];
            }
            const left = el.querySelector("thead th").offsetWidth;
            const right = el.clientWidth - el.querySelector("thead th:last-child").offsetWidth;
            const top = el.querySelector("thead").offsetHeight;
            return [
              [left - 52, top - 16],
              [(left + right) / 2, top - 16],
              [left - 52, top + 54],
              [right + 92, top + 54],
              [(left + right) / 2, top + 2],
            ];
          };
          return points().map(([x, y]) => {
            const pixels = ctx.getImageData(x, y, 16, 6).data;
            let total = 0;
            let variation = 0;
            for (let i = 0; i < pixels.length; i += 4) {
              total += pixels[i];
              if (i % 64 >= 8) variation += Math.abs(pixels[i] - pixels[i - 8]);
            }
            return { mean: Math.round(total / (pixels.length / 4)), variation: variation / (14 * 6) };
          });
        },
        { data: png.toString("base64"), navigation },
      ),
    );
  }
  const [dark, light, stripes, unfiltered] = samples;
  if (unfiltered) await host.evaluate((el) => el.style.removeProperty("--ut-scroll-blur"));
  const labels = navigation ? ["header", "join", "parent"] : ["corner", "heading", "start", "end", "edge"];
  for (const [i, name] of labels.entries()) {
    const delta = light[i].mean - dark[i].mean;
    if (name !== "edge") {
      assert.ok(
        Math.abs(delta) < 2 && stripes[i].variation < 2,
        `${name} must block underlying content: ${delta}`,
      );
      continue;
    }
    assert.ok(delta > 20 && delta < 210, `Expected a partial fade at the moving edge: ${delta}`);
    assert.ok(
      stripes[i].mean > dark[i].mean + 2 &&
        stripes[i].mean < light[i].mean - 2 &&
        stripes[i].variation < unfiltered[i].variation * 0.8,
      `${name} must diffuse stripes ${JSON.stringify([dark[i], light[i], stripes[i], unfiltered[i]])}`,
    );
  }
  await host.evaluate((el, selector) => {
    for (const cell of el.querySelectorAll(selector)) cell.style.removeProperty("background");
  }, selector);
}

export async function verifyPinnedEdges(page) {
  const host = await page.evaluateHandle(() => {
    const frame = document.createElement("div");
    frame.className = "ut-scroll-y";
    frame.style.cssText =
      "position:fixed;inset:0 auto auto 0;width:580px;height:190px;overflow:auto;z-index:9999;background:var(--ut-canvas)";
    frame.innerHTML = `<table class="ut-table" data-sticky-header style="min-width:960px">
      <thead><tr><th class="ut-sticky-left">Service</th><th>Region</th><th>State</th><th class="ut-sticky-right">Action</th></tr></thead>
      <tbody>${Array.from(
        { length: 16 },
        (_, i) => `<tr>
        <td class="ut-sticky-left">Service ${i}</td><td><button>Region ${i}</button></td>
        <td>Ready</td><td class="ut-sticky-right">Inspect</td>
      </tr>`,
      ).join("")}</tbody></table>`;
    document.querySelector(".fixture-shell").append(frame);
    return frame;
  });
  const sample = async (dir, x, y, width = 580) => {
    await host.evaluate(
      (el, { dir, x, y, width }) => {
        el.dir = dir;
        el.style.width = width + "px";
        el.scrollTo(dir === "rtl" ? -x : x, y);
      },
      { dir, x, y, width },
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        ),
    );
    return host.evaluate((el) => {
      const effect = (selector, pseudo) => {
        const s = getComputedStyle(el.querySelector(selector), pseudo);
        if (s.content === "none" || s.opacity === "0") return false;
        if (s.pointerEvents !== "none" || s.backdropFilter === "none" || s.maskImage === "none")
          return "invalid";
        const start = selector.endsWith("left");
        const expected =
          pseudo === "::after" ? "to bottom" : start === (el.dir === "ltr") ? "to right" : "to left";
        if (s.getPropertyValue("--_edge-direction").trim() !== expected) return "reversed";
        return true;
      };
      const solidEdge = (cell, pseudo) => {
        const s = getComputedStyle(cell, pseudo);
        const base = getComputedStyle(cell);
        return (
          base.backgroundColor !== "rgba(0, 0, 0, 0)" &&
          base.backdropFilter === "none" &&
          s.backgroundColor !== "rgba(0, 0, 0, 0)" &&
          s.backgroundColor.includes("/") &&
          (pseudo === "::after"
            ? parseFloat(s.top) >= cell.clientHeight - 1
            : parseFloat(s.insetInlineStart) >= cell.clientWidth - 1 ||
              parseFloat(s.insetInlineEnd) >= cell.clientWidth - 1) &&
          s.backdropFilter === "blur(" + s.getPropertyValue("--ut-scroll-blur").trim() + ")"
        );
      };
      const surfaces = [
        solidEdge(el.querySelector("thead th:nth-child(2)"), "::after"),
        solidEdge(el.querySelector("tbody .ut-sticky-left"), "::before"),
        solidEdge(el.querySelector("tbody .ut-sticky-right"), "::before"),
        solidEdge(el.querySelector("thead th"), "::before"),
      ];
      const edges = [
        effect("thead th", "::after"),
        effect("tbody .ut-sticky-left", "::before"),
        effect("tbody .ut-sticky-right", "::before"),
      ];
      const start = el.querySelector("thead .ut-sticky-left").getBoundingClientRect();
      const end = el.querySelector("thead .ut-sticky-right").getBoundingClientRect();
      const left = el.getBoundingClientRect().left + el.clientLeft;
      const right = left + el.clientWidth;
      const pinned =
        Math.abs((el.dir === "rtl" ? end : start).left - left) <= 1 &&
        Math.abs((el.dir === "rtl" ? start : end).right - right) <= 1;
      const overlay = getComputedStyle(el, "::after");
      const inlineEdges = ["--_start", "--_end"].map((key, i) =>
        parseFloat(
          overlay.getPropertyValue(key) || overlay.getPropertyValue(i ? "--ut-fade-end" : "--ut-fade-start"),
        ),
      );
      return {
        edges,
        surfaces,
        pinned,
        inlineEdges,
        mask: getComputedStyle(el).maskImage,
        range: [el.scrollWidth, el.scrollHeight],
      };
    });
  };
  try {
    for (const dir of ["ltr", "rtl"]) {
      const first = await sample(dir, 0, 0);
      assert.deepEqual(first.edges, [false, false, true], dir + " start");
      await sample(dir, 5, 0);
      const depth = await host.evaluate((el) =>
        parseFloat(
          getComputedStyle(el.querySelector("tbody .ut-sticky-left"), "::before").getPropertyValue(
            "--ut-edge-depth",
          ),
        ),
      );
      assert.ok(depth > 0 && depth <= 6, dir + " edge grows with scroll distance");
      const middle = await sample(dir, 180, 110);
      assert.deepEqual(middle.edges, [true, true, true], dir + " middle");
      assert.equal(middle.mask, "none", "the viewport must not mask the scrollbar");
      assert.deepEqual(middle.inlineEdges, [0, 0], "pinned cells own their own transitions");
      assert.deepEqual(
        middle.surfaces,
        [true, true, true, true],
        dir + " fades stay outside pinned surfaces",
      );
      if (dir === "ltr") await verifyPinnedPixels(host);
      const last = await sample(dir, 9999, 9999);
      assert.deepEqual(last.edges, [true, true, false], dir + " end");
      assert.ok(first.pinned && middle.pinned && last.pinned, dir + " corner alignment");
      assert.deepEqual(first.range, middle.range);
      assert.deepEqual(first.range, last.range);
      const clearance = await host.evaluate((el) => {
        const target = el.querySelector("tbody button");
        target.blur();
        target.focus();
        const rect = target.getBoundingClientRect();
        const start = el.querySelector("thead .ut-sticky-left").getBoundingClientRect();
        const end = el.querySelector("thead .ut-sticky-right").getBoundingClientRect();
        return (
          rect.left >= Math.min(start.right, end.right) + 4 &&
          rect.right <= Math.max(start.left, end.left) - 4 &&
          rect.top >= start.bottom + 4
        );
      });
      assert.ok(clearance, dir + " keyboard focus clears both pinned axes");
      const narrow = await sample(dir, 150, 90, 360);
      assert.deepEqual(narrow.edges, [true, false, false], dir + " unpin");
      assert.deepEqual(narrow.inlineEdges, [24, 24], dir + " viewport resumes both edges after unpinning");
      assert.equal(
        await host.evaluate((el) => {
          const target = el.querySelector("tbody button");
          target.scrollIntoView({ inline: "start", block: "nearest", behavior: "instant" });
          const box = target.getBoundingClientRect();
          const frame = el.getBoundingClientRect();
          const left = frame.left + el.clientLeft;
          return Math.abs(el.dir === "rtl" ? left + el.clientWidth - box.right : box.left - left) < 2;
        }),
        true,
        "narrow tables release focus padding",
      );
      assert.deepEqual((await sample(dir, 0, 0, 1100)).edges, [false, false, false], dir + " fits");
    }
    const strip = await host.evaluateHandle((el) => {
      const row = document.createElement("div");
      row.className = "ut-scroll-x";
      row.style.cssText = "display:flex;width:480px";
      row.innerHTML =
        '<div class="ut-sticky-left">Start</div><div style="flex:none;width:800px">Content</div><div class="ut-sticky-right">End</div>';
      el.before(row);
      row.scrollLeft = 90;
      return row;
    });
    try {
      await page.waitForFunction((row) => row.style.getPropertyValue("--ut-start-size") !== "", strip, {
        timeout: 2000,
      });
      const result = await strip.evaluate((row) => {
        const edge = (el) => getComputedStyle(el, "::before");
        return [
          getComputedStyle(row).maskImage,
          edge(row.firstElementChild).content,
          edge(row.lastElementChild).content,
          getComputedStyle(row).scrollPaddingInlineStart !== "auto",
        ];
      });
      assert.deepEqual(result, ["none", '""', '""', true], "pinned controls replace the outer fade");
    } finally {
      await strip.evaluate((row) => row.remove());
      await strip.dispose();
    }
    for (const media of [
      { reducedMotion: "reduce" },
      { forcedColors: "active", reducedMotion: "no-preference" },
    ]) {
      await page.emulateMedia(media);
      const fallback = await sample("ltr", 180, 110);
      assert.ok(fallback.pinned);
      assert.ok(
        await host.evaluate((el) =>
          ["thead th", "tbody .ut-sticky-left", "tbody .ut-sticky-right"].every(
            (selector) => getComputedStyle(el.querySelector(selector)).backgroundColor !== "rgba(0, 0, 0, 0)",
          ),
        ),
      );
      assert.deepEqual(fallback.edges, [false, false, false]);
    }
  } finally {
    await host.evaluate((el) => el.remove());
    await host.dispose();
    await page.emulateMedia({ forcedColors: "none", reducedMotion: "no-preference" });
  }
  console.log("PASS [pinned edges] LTR, RTL, sticky corners, resize, stable range and solid fallbacks");
}

export async function verifyOpenEdges(page) {
  const host = await page.evaluateHandle(() => {
    const el = document.createElement("div");
    el.className = "ut-scroll-frame";
    el.style.cssText = "position:fixed;top:0;left:0;width:360px;z-index:9999";
    el.innerHTML = `<div class="ut-scroll-y" style="height:180px;overflow:auto">
      <div style="width:720px;height:440px;background:repeating-linear-gradient(90deg,black 0 2px,white 2px 4px)"></div>
    </div>`;
    document.body.append(el);
    return el;
  });
  const view = await host.$(".ut-scroll-y");
  const paint = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        ),
    );
  const capture = async (offset) => {
    await view.evaluate((el, offset) => el.scrollTo(offset, offset), offset);
    await paint();
    const png = await view.screenshot({ scale: "css" });
    return view.evaluate(async (el, data) => {
      const bitmap = await createImageBitmap(
        new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: "image/png" }),
      );
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const w = el.clientWidth;
      const h = el.clientHeight;
      const contrast = (x, y) => {
        const pixels = ctx.getImageData(x, y, 6, 4).data;
        const red = Array.from(pixels).filter((_, i) => i % 4 === 0);
        return Math.max(...red) - Math.min(...red);
      };
      const contrastAt = (d) => [
        contrast(w / 2, d),
        contrast(w / 2, h - d - 4),
        contrast(d, h / 2),
        contrast(w - d - 6, h / 2),
      ];
      const tracksClear = ["::before", "::after"].every((part) => {
        const s = getComputedStyle(el, part);
        return (
          s.content !== "none" &&
          s.pointerEvents === "none" &&
          s.backdropFilter !== "none" &&
          Math.abs(parseFloat(s.width) - w) <= 1 &&
          Math.abs(parseFloat(s.height) - h) <= 1
        );
      });
      return {
        edge: contrastAt(1),
        near: contrastAt(12),
        center: contrastAt(36),
        tracksClear,
        range: [el.scrollWidth, el.scrollHeight],
      };
    }, png.toString("base64"));
  };
  try {
    const first = await capture(0);
    const mid = await capture(120);
    const last = await capture(10000);
    assert.deepEqual(first.range, [720, 440]);
    assert.deepEqual(first.range, mid.range);
    assert.deepEqual(first.range, last.range);
    assert.ok(mid.tracksClear, "blur must cover the content area and leave native scrollbars clear");
    for (const [i, side] of ["top", "bottom", "left", "right"].entries()) {
      assert.ok(
        mid.edge[i] < mid.near[i] && mid.near[i] < mid.center[i] && mid.center[i] > 240,
        `${side} must soften toward the edge and leave the center sharp: ${JSON.stringify(mid)}`,
      );
      assert.ok((i % 2 ? last : first).edge[i] > 240, side + " stays sharp at its limit");
    }
    await view.evaluate((el) => (el.firstElementChild.style.cssText = "width:40px;height:40px"));
    await paint();
    assert.ok(
      await view.evaluate((el) =>
        ["::before", "::after"].every((part) => getComputedStyle(el, part).content === "none"),
      ),
    );
  } finally {
    await host.evaluate((el) => el.remove());
    await host.dispose();
  }
  console.log("PASS [open edges] Four-way pixel diffusion, native tracks, endpoint clarity and resize");
}
