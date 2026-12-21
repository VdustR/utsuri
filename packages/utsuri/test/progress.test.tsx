import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Meter, Progress } from "../src/index.tsx";

test("server-rendered fills follow the range used by the accessible value", () => {
  const meter = renderToStaticMarkup(<Meter label="Capacity" min={20} max={60} value={30} />);
  expect(meter).toContain("--ut-fill:25%");
  expect(meter).toContain('aria-valuenow="30"');
  const progress = renderToStaticMarkup(<Progress label="Build" max={8} value={3} />);
  expect(progress).toContain("--ut-fill:37.5%");
  expect(renderToStaticMarkup(<Progress label="Build" value={120} />)).toContain("--ut-fill:100%");
  expect(renderToStaticMarkup(<Meter label="Capacity" value={-1} />)).toContain("--ut-fill:0%");
});
