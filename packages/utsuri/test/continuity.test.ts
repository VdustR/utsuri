import { expect, test } from "bun:test";
import { collectionKeys } from "../src/continuity";

test("collection identity survives insertion, filtering and immutable replacements", () => {
  const first = collectionKeys([{ id: 1 }, { id: "1" }, { id: "__proto__" }]);
  expect(new Set(first).size).toBe(3);
  expect(collectionKeys([{ id: 2 }, { id: "1" }])[1]).toBe(first[1]);
  expect(collectionKeys([{ code: "1" }], (item) => item.code)[0]).toBe(first[1]);
  expect(collectionKeys(["static", "labels"])).toEqual(["index:0", "index:1"]);
});

test("ambiguous keys cannot silently transfer focus or row selection", () => {
  expect(() => collectionKeys([{ id: 4 }, { id: 4 }])).toThrow("Duplicate");
  expect(() => collectionKeys([1, 2], () => "same")).toThrow("Duplicate");
  for (const id of ["  ", NaN, Infinity, {}, true])
    expect(() => collectionKeys([{ id }])).toThrow("Collection IDs");
});
