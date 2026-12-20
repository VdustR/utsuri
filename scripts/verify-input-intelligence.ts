import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

async function candidateKeys(field: Locator) {
  const before = await field.inputValue();
  for (const props of [{ isComposing: true }, { keyCode: 229 }, { repeat: true }]) {
    await field.dispatchEvent("keydown", { key: "Enter", code: "Enter", ...props });
    assert.equal(await field.inputValue(), before);
  }
}

async function compose(page: Page, field: Locator, verify: () => Promise<void>) {
  const session = await page.context().newCDPSession(page);
  try {
    await field.focus();
    await session.send("Input.imeSetComposition", { text: "候選", selectionStart: 2, selectionEnd: 2 });
    assert.equal(await field.inputValue(), "候選");
    await verify();
    await session.send("Input.insertText", { text: "台北" });
    assert.equal(await field.inputValue(), "台北");
  } finally {
    await session.detach();
  }
}

export async function verifyInputIntelligence(page: Page, base: string) {
  page.setDefaultTimeout(5000);
  const go = (path: string) => page.goto(base + path, { waitUntil: "networkidle" });
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const paste = (field: Locator, text: string) =>
    field.evaluate((node, value) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", value);
      return node.dispatchEvent(
        new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData }),
      );
    }, text);
  for (const width of [320, 1150]) {
    await page.setViewportSize({ width, height: 840 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await go("/fixtures/input-intelligence");
    const city = page.getByLabel("Find a studio", { exact: true });
    const list = page.getByRole("list", { name: "Matching studios" });
    await compose(page, city, async () => {
      assert.equal(await list.locator("li").count(), 4);
    });
    await list.getByText("Taipei").waitFor();
    assert.equal(await list.locator("li").count(), 1);
    const message = page.getByLabel("Studio message");
    await message.fill("A👩🏽‍💻B");
    await message.press("End");
    await message.press("ArrowLeft");
    await message.press("Shift+ArrowLeft");
    await page.getByText("1 selected", { exact: true }).waitFor();
    await button("Insert 東京").click();
    assert.equal(await message.inputValue(), "A東京B");
    assert(
      await message.evaluate(
        (el: HTMLTextAreaElement) =>
          el === document.activeElement && el.selectionStart === 3 && el.selectionEnd === 3,
      ),
    );
    await message.press("ControlOrMeta+z");
    assert.equal(await message.inputValue(), "A👩🏽‍💻B");
    await page.evaluate(() => {
      Object.defineProperty(document, "execCommand", { configurable: true, value: undefined });
    });
    try {
      await message.fill("AXB");
      await message.press("End");
      await message.press("ArrowLeft");
      await message.press("Shift+ArrowLeft");
      await button("Insert 東京").click();
      assert.equal(await message.inputValue(), "A東京B");
      assert(
        await message.evaluate(
          (el: HTMLTextAreaElement) =>
            el === document.activeElement && el.selectionStart === 3 && el.selectionEnd === 3,
        ),
      );
    } finally {
      await page.evaluate(() => {
        Reflect.deleteProperty(document, "execCommand");
      });
    }
    await message.fill("第一行");
    await candidateKeys(message);
    await message.press("Shift+Enter");
    await page.keyboard.insertText("第二行");
    assert.equal(await message.inputValue(), "第一行\n第二行");
    await message.press("Enter");
    assert.equal(await message.inputValue(), "");
    assert.equal(await page.locator(".input-delivery output").textContent(), "第一行\n第二行");
    const tags = page.getByRole("textbox", { name: "Studio tags" });
    const values = () =>
      page
        .locator('input[name="studio-tags"]')
        .evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value));
    await tags.fill("Keep");
    assert(await paste(tags, "A\nB"));
    assert.deepEqual(await values(), ["Design"]);
    await tags.fill("");
    assert(await paste(tags, "Research, UX"));
    assert.equal(await paste(tags, "台北\r\nDesign\tCafé\nCafe\u0301\nResearch, UX"), false);
    assert.deepEqual(await values(), ["Design", "台北", "Café", "Research, UX"]);
    await button("Undo paste").click();
    assert.deepEqual(await values(), ["Design"]);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.setViewportSize({ width: 1500, height: 950 });
  await go("/components/timeline");
  const note = page.getByLabel("New timeline event");
  await note.fill("選字中");
  await candidateKeys(note);
  await note.press("/");
  assert.equal(await note.inputValue(), "選字中/");
  await note.dispatchEvent("keydown", { key: "k", ctrlKey: true });
  assert(await page.locator(".site-search-dialog").isHidden());
  await note.press("Enter");
  assert.equal(await note.inputValue(), "");
  await page.locator(".site-search-trigger").click();
  const search = page.getByLabel("Search Utsuri");
  await search.fill("table");
  await candidateKeys(search);
  assert.equal(page.url(), base + "/components/timeline");
  await search.press("Escape");
  await go("/components/command-palette");
  await page.keyboard.press("Control+k");
  const command = page.getByRole("combobox", { name: "Command palette" });
  await command.fill("diagnostics");
  await page.getByRole("option", { name: /Diagnostics/ }).waitFor();
  await candidateKeys(command);
  await command.press("Enter");
  await page.getByText("Diagnostics passed (0ms drift)", { exact: true }).waitFor();
  await go("/components/table");
  const filter = page.getByRole("searchbox", { name: "Search services..." });
  const body = page.locator("section").filter({ has: filter }).last().locator("tbody");
  const before = await body.innerText();
  await compose(page, filter, async () => {
    assert.equal(await body.innerText(), before);
  });
  assert.notEqual(await body.innerText(), before);
  for (const template of ["team-chat", "ai-chat"]) {
    await go("/templates/" + template);
    const draft = page.locator("section textarea").first();
    await draft.fill("A selected B");
    await candidateKeys(draft);
    if (template === "team-chat") {
      await draft.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(2, 10));
      await button("Insert 🔥").click();
      assert.equal(await draft.inputValue(), "A 🔥 B");
      await draft.press("Enter");
      assert.equal(await draft.inputValue(), "");
    }
  }
  console.log("[input] IME editing, acceptance, caret, undo, paste, search, commands and chat passed");
}
