import { useRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import {
  Button,
  Checkbox,
  Fieldset,
  Icon,
  RadioGroup,
  SegmentedControl,
  Slider,
  ScrollArea,
  Switch,
  Tabs,
  Toggle,
  AlertDialog,
  Calendar,
  CopyButton,
  Dialog,
  DropdownMenu,
  FileDropZone,
  TagInput,
  Localization,
  Popover,
  TreeView,
  useLocalization,
} from "utsuri";
import "utsuri/no-reset.css";
import { adoptStyles } from "utsuri/shadow";

const tree = document.querySelector("#widget")!.attachShadow({ mode: "open" });
adoptStyles(tree);
adoptStyles(tree);
const root = createRoot(tree);
function DateExample() {
  const { formatDate } = useLocalization();
  return <time>{formatDate("2028-02-29", { dateStyle: "long" })}</time>;
}
function ReplacementFixture() {
  const [paused, setPaused] = useState(false);
  return (
    <section data-replacement="">
      <Button onClick={() => setPaused(!paused)}>{paused ? "Play" : "Stop"}</Button>
      <Icon name={paused ? "sun" : "moon"} />
    </section>
  );
}

function AvailabilityFixture() {
  const [locked, lock] = useState(false);
  const [calls, record] = useState(0);
  const options = [
    { value: "a", label: "First" },
    { value: "b", label: "Second" },
  ];
  return (
    <section data-availability="" lang="en">
      <Button onClick={() => lock(!locked)}>Lock</Button>
      <output>{calls}</output>
      <Fieldset disabled={locked}>
        <Button variant="primary" onClick={() => record(calls + 1)}>
          Publish
        </Button>
        <Button variant="danger" focusableWhenDisabled onClick={() => record(calls + 1)}>
          Delete
        </Button>
        <Button variant="warning">Pause</Button>
        <Button variant="ghost">Inspect</Button>
        <Button pending variant="primary">
          Saving
        </Button>
        <Button aria-disabled onClick={() => record(calls + 1)}>
          Blocked
        </Button>
        <Switch aria-label="On" defaultChecked />
        <Switch aria-label="Off" />
        <Checkbox label="Notify" defaultChecked />
        <Toggle defaultPressed>Star</Toggle>
        <RadioGroup aria-label="Size" options={options} defaultValue="a" />
        <SegmentedControl aria-label="Choice" options={options} defaultValue="b" />
        <Tabs aria-label="Plan" items={options.map((item) => ({ ...item, content: item.label }))} />
        <Slider label="Level" defaultValue={40} />
      </Fieldset>
    </section>
  );
}

function EntryFixture() {
  const [open, setOpen] = useState(false);
  const destination = useRef<HTMLElement | null>(null);
  return (
    <>
      <DropdownMenu
        trigger="Actions"
        items={[
          {
            id: "edit",
            label: "Edit",
            onSelect(_, trigger) {
              destination.current = trigger ?? null;
              setOpen(true);
            },
          },
        ]}
      />
      <Dialog
        title="Edit"
        open={open}
        onOpenChange={setOpen}
        finalFocus={destination}
        initialFocus="input[aria-label]"
      >
        <form>
          <TagInput name="topics" label="Topics" defaultValue={["Design"]} />
          <FileDropZone name="files" label="Files" maxBytes={3} sizeError="" multipleError="" />
        </form>
      </Dialog>
    </>
  );
}

function LocalPane() {
  return (
    <ScrollArea label="Activity" height={112} boundary="contain">
      <div style={{ height: 600 }}>Recent activity</div>
    </ScrollArea>
  );
}

const plain = createRoot(document.querySelector("#plain")!);
plain.render(
  <>
    <LocalPane />
    <SegmentedControl
      aria-label="Layout"
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "grid", label: "Grid" },
      ]}
    />
  </>,
);
root.render(
  <Localization root={tree}>
    <CopyButton value="ID" />
    <DateExample />
    <Calendar label="Booking" name="visit" defaultValue="2028-02-29" />
    <TreeView label="Sections" items={[{ id: "a", label: "A", children: [{ id: "b", label: "B" }] }]} />
    <EntryFixture />
    <Popover trigger="Details" title="Booking">
      UT-204
    </Popover>
    <AlertDialog trigger="Review" title="Review" description="Continue?" />
    <AvailabilityFixture />
    <ReplacementFixture />
    <Localization locale="de-DE">
      <div data-copy-row="" style={{ display: "flex", inlineSize: "17rem" }}>
        <CopyButton value="ID" label="Vollständige Vorgangsnummer in die Zwischenablage kopieren" />
        <CopyButton value="URL" iconOnly label="Link kopieren" />
      </div>
    </Localization>
    <LocalPane />
  </Localization>,
);
document.getElementById("dispose")!.onclick = () => {
  root.unmount();
  plain.unmount();
};
const server = document.getElementById("server")!;
if (server.hasChildNodes()) {
  hydrateRoot(
    server,
    <Localization locale="ja-JP">
      <CopyButton value="ID" />
    </Localization>,
  );
} else {
  createRoot(server).render(<CopyButton value="ID" />);
}
