import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Calendar,
  CopyButton,
  DateRangeField,
  Localization,
  NumberField,
  Pagination,
  TagInput,
  useLocalization,
} from "../src/index.tsx";
import { international, languageTag } from "../src/international.ts";
import { messages } from "../src/messages.ts";
import { createBarChart, createLineChart } from "../src/chart-core/index.ts";

test("all built-in messages cover the same languages and interpolations", () => {
  for (const [id, translations] of Object.entries(messages)) {
    expect(Object.keys(translations).sort(), id).toEqual(["ar", "de", "en", "ja", "zh"]);
    const slots = (s: string) => [...s.matchAll(/[#@]/g)].map((m) => m[0]).sort();
    for (const value of Object.values(translations)) {
      expect(value.trim(), id).not.toBe("");
      expect(slots(value), id).toEqual(slots(translations.en));
    }
  }
  expect(international("ja").text("removeTag", "$&@#")).toBe("$&@# を削除");
  expect(international("fr-CA").text("copy")).toBe("Copy");
  expect(languageTag("bad_tag")).toBe("en-US");
});

test("component portals share the host, and literal accessible labels cannot bypass localization", () => {
  const src = new URL("../src/", import.meta.url);
  for (const file of readdirSync(src, { recursive: true, encoding: "utf8" }).filter((path) =>
    path.endsWith(".tsx"),
  )) {
    const code = readFileSync(new URL(file, src), "utf8");
    expect(code, file).not.toMatch(
      /\b(?:aria-label|placeholder)="[A-Za-z]|\.toLocaleString\(\)|\bcreatePortal\(/,
    );
    for (const [, tag] of code.matchAll(/<(\w+\.Portal\b[^>]*)>/g)) {
      expect(tag, file).toContain("{...portal}");
    }
  }
});

test("server scopes format independently, retain custom labels and preserve machine values", () => {
  function Summary() {
    const { formatNumber } = useLocalization();
    return <output>{formatNumber(1234.5)}</output>;
  }
  const html = renderToStaticMarkup(
    <Localization locale="de-DE">
      <NumberField label="Gäste" defaultValue={12} />
      <Summary />
      <Localization locale="ar-EG">
        <Pagination totalPages={12} defaultPage={2} onPageChange={() => {}} />
        <CopyButton value="ID" label="Custom" />
        <TagInput label="Tags" name="tags" defaultValue={["x"]} />
      </Localization>
      <CopyButton value="ID" />
    </Localization>,
  );
  for (const fragment of [
    'dir="rtl"',
    "1.234,5",
    "Gäste erhöhen",
    "الصفحة ٢",
    "إزالة x",
    "Custom",
    "Kopieren",
  ]) {
    expect(html).toContain(fragment);
  }
  const de = international("de-DE");
  expect(createBarChart({ data: [{ label: "Q", value: 1234.5 }] }, de).readout(null)).toContain("1.234,5");
  expect(createLineChart({ labels: [], series: [] }, undefined, de).ariaLabel).toBe("Liniendiagramm");
});

test("Temporal and fallback paths keep leap days stable across time zones", () => {
  const native = Reflect.get(globalThis, "Temporal");
  const day = native?.PlainDate.from("2028-02-29") ?? "2028-02-29";
  const instant = native?.Instant.from("2028-02-29T00:30Z") ?? "2028-02-29T00:30Z";
  const la = international("en-US", "America/Los_Angeles");
  const tw = international("en-US", "Asia/Taipei");
  const options = { dateStyle: "long" } as const;
  expect(la.formatInstant(instant, options)).toBe("February 28, 2028");
  expect(tw.formatInstant(instant, options)).toBe("February 29, 2028");
  expect(la.formatDate(day, options)).toBe(tw.formatDate(day, options));
  const html = renderToStaticMarkup(
    <Localization locale="ja-JP">
      <Calendar name="visit" label="日付" defaultValue={day} events={{}} />
      <DateRangeField name="stay" label="期間" defaultValue={{ start: day, end: day }} />
    </Localization>,
  );
  expect(html.match(/value="2028-02-29"/g)).toHaveLength(3);
  expect(html).toContain("予定はありません");
  const original = Object.getOwnPropertyDescriptor(globalThis, "Temporal");
  try {
    if (original) Reflect.deleteProperty(globalThis, "Temporal");
    expect(la.formatDate("2028-02-29", options)).toBe("February 29, 2028");
    expect(la.formatInstant("2028-02-29T00:30Z", options)).toBe("February 28, 2028");
    expect(() => tw.formatDate("2027-02-29")).toThrow();
    expect(() => tw.formatInstant("2028-02-29T00:30")).toThrow();
  } finally {
    if (original) Object.defineProperty(globalThis, "Temporal", original);
  }
});
