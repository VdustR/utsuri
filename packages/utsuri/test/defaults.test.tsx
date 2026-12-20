import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ChartStreamBar,
  createLiveSeries,
  AlertDialog,
  Checkbox,
  ColorPicker,
  Combobox,
  CommandPalette,
  Dialog,
  Drawer,
  Pagination,
  RadioGroup,
  SearchInput,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  Tabs,
} from "../src/index.tsx";

const options = [
  { value: "one", label: "First" },
  { value: "two", label: "Second" },
];

test("basic controls render useful defaults without application state", () => {
  const markup = renderToStaticMarkup(
    <>
      <Checkbox label="Updates" name="updates" defaultChecked />
      <Switch aria-label="Offline" name="offline" />
      <RadioGroup aria-label="Size" options={options} defaultValue="two" />
      <Select label="City" options={options} />
      <Combobox label="Team" options={options} defaultValue="two" />
      <Slider label="Scale" min={10} />
      <ColorPicker label="Color" defaultValue="#123456" />
      <Tabs aria-label="Panels" items={options.map((item) => ({ ...item, content: item.value }))} />
      <SegmentedControl aria-label="View" options={options} />
      <SearchInput aria-label="Find" onValueChange={() => {}} />
      <Pagination totalPages={3} onPageChange={() => {}} />
      <Dialog trigger="Details" title="About" />
      <AlertDialog trigger="Remove" title="Remove?" description="Permanent" />
      <Drawer trigger="Inspect" title="Inspector" />
      <CommandPalette trigger="Commands" actions={[]} />
    </>,
  );
  expect(markup).toContain('aria-selected="true"');
  expect(markup).toContain('name="updates"');
  expect(markup).toContain('name="offline"');
  expect(markup).toContain('aria-valuenow="10"');
  expect(markup).toContain('value="#123456"');
  expect(markup).toContain("Select an option");
  expect(markup).toContain("Commands");
});

function _invalidUsage() {
  // @ts-expect-error A controlled checkbox needs a writer.
  <Checkbox label="Updates" checked />;
  // @ts-expect-error A value cannot have two owners.
  <Select label="City" options={options} defaultValue="one" value="two" onValueChange={() => {}} />;
  // @ts-expect-error A closed dialog needs a way to open.
  <Dialog title="Details" />;
}

test("the live chart toolbar accepts its stream directly", () => {
  const stream = createLiveSeries({
    initialData: [1],
    nextPoint: () => 2,
    initialPaused: true,
  }).getSnapshot();
  const html = renderToStaticMarkup(<ChartStreamBar stream={stream} />);
  expect(html).toContain("PAUSED");
  expect(html).toContain("Resume");
});

test("the package has one label component and no stream adapter", async () => {
  const kit = await import("../src/index.tsx");
  for (const legacy of ["StableText", "chartStreamControls"]) expect(legacy in kit).toBe(false);
});

function _invalidChoices() {
  // @ts-expect-error Search is a Combobox capability.
  <Select label="City" options={options} searchable />;
  // @ts-expect-error Select has no field for a search placeholder.
  <Select label="City" options={options} searchPlaceholder="Find" />;
  // @ts-expect-error Combobox always supports filtering.
  <Combobox label="City" options={options} searchable={false} />;
}

test("a disabled partial selection exposes its mixed state before hydration", () => {
  const html = renderToStaticMarkup(<Checkbox label="Select all" indeterminate disabled />);
  expect(html).toContain('aria-checked="mixed"');
  expect(html).toContain('aria-disabled="true"');
  expect(html).toContain('aria-label="Select all"');
  expect(html).toContain("ut-checkbox-indicator");
});
