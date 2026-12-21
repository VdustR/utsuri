import { useState } from "react";
import {
  Checkbox,
  ColorPicker,
  CommandPalette,
  Drawer,
  Meter,
  Pagination,
  Progress,
  RadioGroup,
  SearchInput,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  Tabs,
} from "utsuri";

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

export function Defaults() {
  const [result, report] = useState("");
  const [value, setValue] = useState(25);
  const [limited, limit] = useState(false);
  const choices = limited ? options.slice(0, 1) : options;
  return (
    <div className="fixture-stack">
      <form aria-label="Preferences" className="fixture-stack">
        <Checkbox label="Updates" name="updates" defaultChecked />
        <Switch aria-label="Offline" name="offline" />
        <Select label="City" name="city" options={options} />
        <RadioGroup aria-label="Mode" name="mode" options={options} defaultValue="a" />
        <SegmentedControl aria-label="View" name="view" options={choices} />
        <Slider label="Scale" name="scale" defaultValue={4} />
        <ColorPicker label="Color" name="color" defaultValue="#123456" />
        <SearchInput aria-label="Find" name="query" onValueChange={report} />
        <button type="reset">Reset preferences</button>
      </form>
      <Tabs aria-label="Sections" items={choices.map((item) => ({ ...item, content: item.label }))} />
      <button onClick={() => limit(true)}>Remove Beta</button>
      <Drawer trigger="Inspect" title="Inspector">
        Details
      </Drawer>
      <CommandPalette
        trigger="Commands"
        actions={[{ value: "save", label: "Save", onSelect: () => report("Saved") }]}
      />
      <Pagination totalPages={3} onPageChange={(page) => report(String(page))} />
      <section data-fills="">
        <Progress label="Idle" value={0} />
        <Meter label="Empty" value={0} />
        <Progress label="Build" value={value} />
        <Meter label="Capacity" value={value} />
        <button onClick={() => setValue(value === 25 ? 75 : 25)}>Change value</button>
      </section>
      <output id="result">{result}</output>
    </div>
  );
}
