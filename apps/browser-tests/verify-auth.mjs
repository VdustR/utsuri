import assert from "node:assert/strict";

/** Walks the simulated sign-in template. Pass a browser and the site root with a trailing slash. */
export async function verifyAuth(browser, url) {
  const html = await browser.newPage({ javaScriptEnabled: false });
  await html.goto(url + "templates/auth/");
  const form = html.locator(".auth-template form");
  assert.deepEqual(await form.evaluate((el) => [...new FormData(el).keys()]), []);
  assert(await form.getByRole("button", { name: "Continue" }).isDisabled());
  await html.close();

  const open = async (options = {}) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options });
    page.setDefaultTimeout(8000);
    const problems = [];
    page.on("pageerror", (error) => problems.push(error.message));
    await page.addInitScript(() => {
      window.calls = [];
      for (const name of ["get", "create", "store"]) {
        if (navigator.credentials)
          navigator.credentials[name] = () => {
            window.calls.push("credentials." + name);
            return Promise.reject(new Error("Unexpected credential request"));
          };
      }
    });
    await page.goto(url + "templates/auth/");
    const demo = page.locator("astro-island:not([ssr]) .auth-template");
    await demo.waitFor();
    await demo.locator("button[type=submit]:enabled").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const view = demo.locator(".ut-flow-view:not([data-leaving])");
    const button = (name) => view.getByRole("button", { name, exact: true });
    const heading = (name) => view.getByRole("heading", { name, exact: true }).waitFor();
    const focused = (target) => target.and(page.locator(":focus")).waitFor();
    const press = async (name, next) => {
      await button(name).click();
      if (next) await heading(next);
    };
    return { page, demo, view, button, heading, focused, press, problems };
  };
  const paste = (cell, text) =>
    cell.evaluate((el, value) => {
      const data = new DataTransfer();
      data.setData("text/plain", value);
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data });
      if (!event.clipboardData?.getData("text/plain"))
        Object.defineProperty(event, "clipboardData", { value: data });
      el.dispatchEvent(event);
    }, text);
  const START = "Sign in to Utsuri Studio";
  const DONE = "Welcome back, Mika";
  const METHODS = "Choose how to sign in";
  const TEXT_CODE = "Get a code by text Number ending in 0142";

  const paintedEdges = async () => {
    const t = await open({ colorScheme: "light", deviceScaleFactor: 2 });
    const { page, button, press, demo } = t;
    await press("Continue", METHODS);
    await demo.locator("[data-leaving]").waitFor({ state: "detached" });
    const flow = demo.locator(".ut-flow");
    const check = async (name, state) => {
      const target = button(name);
      await target.hover();
      if (state === "focus") {
        await target.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await target.and(page.locator(":focus-visible")).waitFor();
      }
      await page.waitForTimeout(400);
      const box = await target.boundingBox();
      const clip = {
        x: Math.floor(box.x) - 18,
        y: Math.floor(box.y) - 8,
        width: Math.ceil(box.width) + 36,
        height: Math.ceil(box.height) + 30,
      };
      const capture = async () => (await page.screenshot({ clip })).toString("base64");
      const actual = await capture();
      await flow.evaluate((el) => el.style.setProperty("overflow", "visible"));
      const reference = await capture();
      await flow.evaluate((el) => el.style.removeProperty("overflow"));
      const difference = await page.evaluate(
        async (images) => {
          const pixels = await Promise.all(
            images.map(async (image) => {
              const img = new Image();
              img.src = "data:image/png;base64," + image;
              await img.decode();
              const canvas = document.createElement("canvas");
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext("2d");
              ctx.drawImage(img, 0, 0);
              return ctx.getImageData(0, 0, img.width, img.height).data;
            }),
          );
          let changed = 0;
          for (let i = 0; i < pixels[0].length; i += 4) {
            if (Math.abs(pixels[0][i] - pixels[1][i]) > 3) changed++;
          }
          return changed;
        },
        [actual, reference],
      );
      assert(difference < 16, name + " " + state + " clipped " + difference + " pixels");
    };
    await check("Back", "hover");
    await check("Back", "focus");
    await check(TEXT_CODE, "hover");
    return t;
  };

  const paths = async () => {
    const t = await open();
    const { page, demo, view, button, heading, focused, press } = t;
    const requests = [];
    page.on("request", (request) => requests.push(request.url()));
    const cookies = await page.evaluate(() => [document.cookie, location.href]);
    const email = view.getByLabel("Email", { exact: true });
    await email.fill("someone@real-company.test");
    await press("Continue");
    await view.getByText("Enter an address that ends in @example.com.").waitFor();
    await heading(START);
    await email.fill("mika@example.com");
    await email.press("Enter");
    await heading(METHODS);
    await focused(view.getByRole("heading"));

    // Password: rejection, a dropped request, recovery and sign-out.
    await press("Enter your password", "Enter your password");
    const password = view.getByLabel("Password", { exact: true });
    await focused(password);
    await password.fill("wrong");
    await button("Show password").click();
    assert.equal(await password.getAttribute("type"), "text");
    // The simulated request can finish before the driver reads the field again.
    await password.evaluate((el) => {
      const submit = el.form.querySelector("button[type=submit]");
      const observer = new MutationObserver(() => {
        if (submit.getAttribute("aria-busy") !== "true") return;
        window.pendingPassword = [el.readOnly, el.type];
        observer.disconnect();
      });
      observer.observe(submit, { attributes: true, attributeFilter: ["aria-busy"] });
    });
    await press("Sign in");
    await view.getByText("That password doesn't match. Try again.").waitFor();
    assert.deepEqual(await page.evaluate(() => window.pendingPassword), [true, "password"]);
    assert.equal(await password.evaluate((el) => el.readOnly), false);
    assert.equal(await password.getAttribute("aria-invalid"), "true");
    await focused(password);
    await password.fill("quiet-frame");
    await demo.getByRole("checkbox", { name: "Fail the next request" }).click();
    await press("Sign in");
    await view.getByText("The demo request failed. Try again.").waitFor();
    assert.equal(await password.inputValue(), "quiet-frame");
    await press("Sign in", DONE);
    await view.getByText("You signed in with your password.").waitFor();
    await press("Sign out", START);

    // Reset: expired link, a new link, then a new password.
    await press("Continue", METHODS);
    await press("Enter your password", "Enter your password");
    await press("Forgot password?", "Reset your password");
    await press("Send reset link", "Check the demo inbox");
    await button("Skip 10 minutes").click();
    await view.getByRole("status").filter({ hasText: "Link expired. Send a new one." }).waitFor();
    await press("Open reset link");
    await view.getByText("This link expired. Send a new one.").waitFor();
    await press("Send a new link");
    await view.getByText("It works for 10 minutes.").waitFor();
    assert.equal(await button("Skip 10 minutes").isEnabled(), true);
    await press("Open reset link", "Choose a new password");
    const fresh = view.getByLabel("New password", { exact: true });
    await fresh.fill("short");
    await press("Save and sign in");
    await view.getByText("Use at least 8 characters.").waitFor();
    await fresh.fill("made-up-phrase");
    await press("Save and sign in", DONE);
    await press("Sign out", START);

    // Text code: paste, rejection, countdown, a replaced code and the new code.
    await press("Continue", METHODS);
    await press(TEXT_CODE, "Enter the code");
    await view.getByText("Your code is 482913").waitFor();
    const cells = view.locator(".ut-otp .ut-input");
    await paste(cells.first(), "11 11-11");
    await view.getByText("That code doesn't match. Try again.").waitFor();
    assert.equal(await cells.first().getAttribute("aria-invalid"), "true");
    await focused(cells.first());
    const resend = view.getByRole("button", { name: /^New code in \d+ s$/ });
    assert.equal(await resend.getAttribute("aria-disabled"), "true");
    await button("Send a new code").click({ timeout: 20000 });
    await view.getByText("Your code is 305718").waitFor();
    await paste(cells.first(), "482913");
    await view.getByText("A newer code replaced this one.").waitFor();
    await paste(cells.first(), "305718");
    await heading(DONE);
    await press("Sign out", START);

    const extra = requests.filter((entry) => !/\.(js|css|woff2|svg)(\?|$)/.test(entry));
    assert.deepEqual(extra, [], "The demo must not contact a service");
    assert.deepEqual(await page.evaluate(() => [document.cookie, location.href]), cookies);
    const stored = await page.evaluate(() =>
      [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(
        (key) => !/^utsuri-preferences(-vars)?$/.test(key),
      ),
    );
    assert.deepEqual(stored, []);
    return t;
  };

  const alternatives = async () => {
    const t = await open({ colorScheme: "dark" });
    const { view, button, focused, press } = t;
    await view.getByLabel("Email", { exact: true }).fill("alexandra.montgomery+studio@example.com");
    await press("Continue", METHODS);
    await press("Back", START);
    await press("Use a passkey", "Use your passkey");
    await press("Cancel", "Passkey request canceled");
    await focused(button("Try again"));
    await press("Try again", "Use your passkey");
    await press("No passkey found", "No passkey on this device");
    await press("Use a connected account", "Choose a connected account");
    await press("Lantern", "Continue with Lantern?");
    await press("Cancel", "Choose a connected account");
    await view.getByText("You canceled Lantern. Nothing was shared.").waitFor();
    await focused(button("Lantern"));
    await press("Lantern", "Continue with Lantern?");
    await press("Allow", DONE);
    await view.getByText("mika@example.com", { exact: true }).waitFor();
    await press("Sign out", START);
    await press("Use a passkey", "Use your passkey");
    await press("Approve", DONE);
    await press("Sign out", START);
    await press("Continue", METHODS);
    await press("Get a link by email", "Check the demo inbox");
    await press("Open sign-in link", DONE);
    return t;
  };

  const reversal = async () => {
    const t = await open();
    const { demo, heading } = t;
    // Reverse the first transition midway. The same node must continue from where it is.
    const result = await demo.evaluate(async (root) => {
      const flow = root.querySelector(".ut-flow");
      const click = (name) =>
        [...flow.querySelectorAll(".ut-flow-view:not([data-leaving]) button")]
          .find((el) => el.textContent.trim() === name)
          .click();
      const first = flow.querySelector(".ut-flow-view");
      const x = () => first.getBoundingClientRect().left;
      const rest = x();
      click("Use a passkey");
      await new Promise((resolve) => queueMicrotask(resolve));
      // Sample a fixed point before a busy renderer can finish the outgoing transition.
      for (const animation of first.getAnimations()) {
        animation.pause();
        animation.currentTime = animation.effect.getComputedTiming().duration * 0.2;
      }
      const inert = first.inert;
      const clipped = getComputedStyle(flow).overflow === "clip";
      const moved = x() - rest;
      const before = Number(getComputedStyle(first).opacity);
      click("Back");
      await new Promise((resolve) => queueMicrotask(resolve));
      const fade = first.getAnimations().find((animation) => animation.transitionProperty === "opacity");
      const after = Number(fade?.effect.getKeyframes()[0].opacity);
      return { inert, clipped, moved, before, after, same: first.isConnected && !first.inert };
    });
    assert(result.clipped, "Keep the outgoing view behind the mask during travel");
    assert(result.inert && result.same, "A quick return must revive the leaving step");
    assert(result.moved < 0 && result.moved > -16.5, "Expected travel, got " + result.moved);
    assert(result.before > 0 && result.before < 1, "The outgoing fade must be in progress");
    assert(Math.abs(result.after - result.before) < 0.01, "The reversal jumped: " + JSON.stringify(result));
    await heading(START);
    return t;
  };

  const interruption = async () => {
    const t = await open();
    const { page, view, button, heading, press } = t;
    const settled = () =>
      page.waitForFunction(() => document.querySelectorAll(".auth-template .ut-flow-view").length === 1);
    await settled();

    // At this size the next step can place a different action under the same pointer.
    await page.evaluate(() => (document.documentElement.style.fontSize = "18px"));
    await button("Use a passkey").dblclick();
    await heading("Use your passkey");
    await settled();

    // Leaving cancels the pending answer. Both clicks run in the page to stay inside the request.
    const leaveDuring = (name) =>
      view.evaluate(async (el, label) => {
        const find = (text) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(text));
        find(label).click();
        while (!el.querySelector('[aria-busy="true"]')) await new Promise(requestAnimationFrame);
        find("Back").click();
      }, name);
    await leaveDuring("Approve");
    await heading(START);
    await page.waitForTimeout(1100);
    await heading(START);
    await press("Continue", METHODS);
    await press("Enter your password", "Enter your password");
    await view.getByLabel("Password", { exact: true }).fill("quiet-frame");
    await press("Show password");
    await view.evaluate(async (el) => {
      el.querySelector(".ut-flow-back").click();
      await new Promise(requestAnimationFrame);
      document.querySelector('[data-flow-return="password"]').click();
    });
    await heading("Enter your password");
    const returned = view.getByLabel("Password", { exact: true });
    assert.equal(await returned.getAttribute("type"), "password");
    assert.equal(await returned.inputValue(), "");
    await returned.fill("quiet-frame");
    await leaveDuring("Sign in");
    await heading(METHODS);
    await page.waitForTimeout(1100);
    await heading(METHODS);
    await press(TEXT_CODE, "Enter the code");
    await press("Back", METHODS);
    await page.waitForTimeout(1100);
    await press(TEXT_CODE, "Enter the code");
    await view.getByText("Your code is 482913").waitFor();
    const outside = t.demo.getByRole("checkbox");
    await paste(view.locator(".ut-otp .ut-input").first(), "111111");
    await outside.focus();
    await view.getByText("That code doesn't match. Try again.").waitFor();
    await t.focused(outside);
    return t;
  };

  const stability = async (width, colorScheme) => {
    const t = await open({ viewport: { width, height: 844 }, colorScheme });
    const { page, view, press, button } = t;
    // Watch the frame, the note below it and the page width on every animation frame.
    await page.evaluate(() => {
      const root = document.querySelector(".auth-template");
      const frame = root.querySelector(".auth-frame");
      const note = root.querySelector(".auth-note");
      const read = () =>
        [frame.offsetHeight, note.offsetTop, document.documentElement.scrollWidth, innerWidth].join(" ");
      window.layouts = [read()];
      const watch = () => {
        const now = read();
        if (now !== window.layouts.at(-1)) window.layouts.push(now);
        requestAnimationFrame(watch);
      };
      watch();
    });
    await press("Use a passkey", "Use your passkey");
    await press("No passkey found", "No passkey on this device");
    await press("Use a connected account", "Choose a connected account");
    await press("Harbor Workspace", "Continue with Harbor Workspace?");
    await press("Back", "Choose a connected account");
    await press("Back", START);
    await press("Continue", METHODS);
    await press("Get a link by email", "Check the demo inbox");
    const inbox = view.locator(".auth-inbox");
    const waiting = await inbox.evaluate((el) => el.offsetHeight);
    await button("Skip 10 minutes").click();
    assert.equal(
      await inbox.evaluate((el) => el.offsetHeight),
      waiting,
      width + "px: the message moved the actions",
    );
    await press("Open sign-in link");
    await view.getByText("This link expired. Send a new one.").waitFor();
    await press("Back", METHODS);
    await press(TEXT_CODE, "Enter the code");
    const texts = await inbox.evaluate((el) => el.offsetHeight);
    await view.getByText("Your code is").waitFor();
    assert.equal(await inbox.evaluate((el) => el.offsetHeight), texts, "The code moved the field");
    const flow = page.locator(".auth-template .ut-flow");
    await page.waitForFunction(() => {
      const el = document.querySelector(".auth-template .ut-flow");
      const height = Math.ceil(el.querySelector(".ut-flow-track").getBoundingClientRect().height);
      return !el.getAnimations().length && el.offsetHeight === height;
    });
    await flow.evaluate((el) => {
      window.stepHeights = [el.offsetHeight];
      const sample = () => {
        if (el.offsetHeight !== window.stepHeights.at(-1)) window.stepHeights.push(el.offsetHeight);
        requestAnimationFrame(sample);
      };
      sample();
    });
    await view.locator(".ut-otp .ut-input").first().click();
    await page.keyboard.type("111111");
    await view.getByText("That code doesn't match. Try again.").waitFor();
    const heights = await flow.evaluate((el) => [
      ...window.stepHeights,
      el.offsetHeight,
      Math.ceil(el.querySelector(".ut-flow-track").getBoundingClientRect().height),
    ]);
    assert.equal(new Set(heights).size, 1, width + "px: the error moved the step " + heights.join(" / "));
    const layouts = await page.evaluate(() => window.layouts);
    assert.equal(layouts.length, 1, width + "px layout changed: " + layouts.join(" / "));
    const [, , scroll, inner] = layouts[0].split(" ").map(Number);
    assert(scroll <= inner, "The page scrolls sideways at " + width);
    return t;
  };

  const preferences = async () => {
    const t = await open({ reducedMotion: "reduce", viewport: { width: 390, height: 420 } });
    const { page, view, button, heading, focused } = t;
    // The short viewport stands in for the space left above an on-screen keyboard.
    await button("Continue").focus();
    await page.keyboard.press("Enter");
    await heading(METHODS);
    const views = await page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return document.querySelectorAll(".auth-template .ut-flow-view").length;
    });
    assert.equal(views, 1, "Reduced motion must replace the step at once");
    await button("Enter your password").focus();
    await page.keyboard.press("Enter");
    const password = view.getByLabel("Password", { exact: true });
    await focused(password);
    const boxes = await Promise.all([password.boundingBox(), button("Sign in").boundingBox()]);
    for (const box of boxes)
      assert(box.y >= 0 && box.y + box.height <= 420, "Covered: " + JSON.stringify(box));
    await button("Back").focus();
    await page.keyboard.press("Enter");
    await heading(METHODS);
    await focused(button("Enter your password"));

    await page.setViewportSize({ width: 320, height: 420 });
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await button(TEXT_CODE).click();
    await view.getByText("Your code is 482913").waitFor();
    const cells = view.locator(".ut-otp .ut-input");
    const rows = await cells.evaluateAll((inputs) => inputs.map((input) => input.offsetTop));
    assert.equal(rows.length, 6);
    assert.equal(new Set(rows).size, 1, "Keep the six digits together at double text size");

    // The static site omits the floating toolbar that occupies the bottom of the development preview.
    await page.evaluate(() => {
      if (document.querySelector("astro-dev-toolbar")) return;
      const bar = document.createElement("astro-dev-toolbar");
      bar.style.cssText = "position:fixed;inset:auto 20% 0;height:60px;z-index:9999";
      document.body.append(bar);
    });
    await page.setViewportSize({ width: 320, height: 600 });
    for (const name of [TEXT_CODE, "Continue"]) {
      await button("Back").focus();
      await page.keyboard.press("Enter");
      await focused(button(name));
      const clear = await button(name).evaluate((target) => {
        const box = target.getBoundingClientRect();
        const x = box.left + box.width / 2;
        return [box.top + 1, box.bottom - 1].every((y) => target.contains(document.elementFromPoint(x, y)));
      });
      assert(clear, name + " must remain visible above the toolbar after Back");
    }
    return t;
  };

  // Timing within one transition needs a quiet page. The other scenarios can share the browser.
  const edges = await paintedEdges();
  const first = await reversal();
  const runs = await Promise.all([
    edges,
    first,
    paths(),
    alternatives(),
    interruption(),
    stability(1280, "light"),
    stability(390, "dark"),
    stability(320, "light"),
    preferences(),
  ]);
  for (const { page, problems } of runs) {
    assert.deepEqual(problems, []);
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    await page.close();
  }
  console.log("[auth] Five sign-in paths, recovery, interruption, stable layout, focus and reduced motion");
}
