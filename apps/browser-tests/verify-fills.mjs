import assert from "node:assert/strict";

export async function verifyFills(page) {
  const fixture = page.locator("[data-fills]");
  await fixture.scrollIntoViewIfNeeded();
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion });
    const { flips, middle, final } = await fixture.evaluate(async (root) => {
      const bars = [...root.querySelectorAll("[role=progressbar], [role=meter]")];
      const fills = bars.map((bar) => bar.querySelector(".ut-progress-indicator"));
      const frame = () => new Promise(requestAnimationFrame);
      const measure = (fill) => {
        const track = fill.parentElement;
        const left = track.getBoundingClientRect().left + track.clientLeft;
        const right = left + track.clientWidth;
        const rect = fill.getBoundingClientRect();
        const start = Math.max(left, rect.left);
        const end = Math.min(right, rect.right);
        return {
          width: Math.max(0, end - start),
          gap: document.dir === "rtl" ? right - end : start - left,
          track: track.clientWidth,
        };
      };
      const flips = [];
      const original = document.documentElement.getAttribute("dir");
      try {
        document.dir = "ltr";
        await frame();
        await Promise.all(fills.flatMap((f) => f.getAnimations().map((a) => a.finished)));
        for (const dir of ["rtl", "ltr"]) {
          document.dir = dir;
          const samples = [];
          const until = performance.now() + 250;
          do {
            samples.push(fills.map(measure));
            await frame();
          } while (performance.now() < until);
          samples.push(fills.map(measure));
          flips.push({ dir, samples, values: bars.map((bar) => Number(bar.getAttribute("aria-valuenow"))) });
        }
        document.dir = "rtl";
        fills.forEach(measure);
        root.querySelector("button").click();
        await Promise.resolve();
        const transitions = fills.slice(2).map((fill) => fill.getAnimations()[0]);
        for (const animation of transitions) {
          if (animation) animation.currentTime = animation.effect.getTiming().duration / 2;
        }
        const middle = fills.slice(2).map(measure);
        await Promise.all(transitions.map((a) => a?.finished));
        return { flips, middle, final: fills.slice(2).map(measure) };
      } finally {
        if (original === null) document.documentElement.removeAttribute("dir");
        else document.dir = original;
      }
    });
    const from = reducedMotion === "reduce" ? 75 : 25;
    for (const { dir, samples, values } of flips) {
      assert.deepEqual(values, [0, 0, from, from]);
      for (const sample of samples) {
        sample.forEach(({ width, gap, track }, i) => {
          const expected = (track * values[i]) / 100;
          assert(
            track > 0 && Math.abs(width - expected) < 1 && Math.abs(gap) < 1,
            JSON.stringify({ dir, i, width, gap, expected }),
          );
        });
      }
    }
    for (const { width, track, gap } of middle) {
      assert(Math.abs(gap) < 1);
      if (reducedMotion === "reduce") assert(Math.abs(width - track / 4) < 1);
      else assert(width > track / 4 && width < track * 0.75);
    }
    for (const { width, track } of final) assert(Math.abs(width - (track * (100 - from)) / 100) < 1);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  console.log("PASS [fills] Progress and Meter keep their values and leading edges in both directions");
}
