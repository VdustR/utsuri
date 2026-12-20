import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MenuItemContent } from "../src/index.js";

test("a checkable row reserves a separate position after its shortcut in both states", () => {
  for (const active of [false, true]) {
    const row = renderToStaticMarkup(<MenuItemContent label="Show grid" shortcut="⌘G" active={active} />);
    expect(row).toMatch(/ut-menu-shortcut">⌘G<\/span><span class="ut-indicator-slot" aria-hidden="true">/);
    expect(row.includes("<svg")).toBe(active);
  }
  const action = renderToStaticMarkup(<MenuItemContent label="Export" shortcut="⌘E" />);
  expect(action).not.toContain("ut-indicator-slot");
  expect(renderToStaticMarkup(<MenuItemContent label="Delete" />)).not.toContain("ut-menu-trailing");
});
