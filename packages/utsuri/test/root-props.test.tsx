import { describe, expect, test } from "bun:test";
import React, { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Accordion,
  Autocomplete,
  Breadcrumb,
  Calendar,
  Checkbox,
  CheckboxGroup,
  Code,
  Collapsible,
  ColorPicker,
  Combobox,
  ContextMenu,
  CopyButton,
  DataTable,
  DatePicker,
  DateRangeField,
  Divider,
  EmptyState,
  Field,
  Fieldset,
  FileDropZone,
  FlowView,
  IconButton,
  InlineFeedback,
  Input,
  Kbd,
  Link,
  Menubar,
  Meter,
  NavigationMenu,
  NumberField,
  OTPField,
  Pagination,
  Popover,
  Progress,
  RadioGroup,
  ScrollArea,
  SegmentedControl,
  Select,
  Slider,
  Spinner,
  Stepper,
  Swap,
  Switch,
  Tabs,
  TagInput,
  Textarea,
  Toggle,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
  Tooltip,
  TreeView,
  UploadQueue,
  VirtualList,
  type UploadQueueHandle,
  type VirtualListHandle,
} from "../src/index.tsx";

const options = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
];

describe("Root className, style, and React 19 ref passthrough", () => {
  test("preserves default ut-* classes and merges style safely across all standardized components", () => {
    const selectRef = createRef<HTMLButtonElement>();
    const comboboxRef = createRef<HTMLButtonElement>();
    const autoRef = createRef<HTMLDivElement>();
    const switchRef = createRef<HTMLSpanElement>();
    const checkboxRef = createRef<HTMLLabelElement>();
    const radioRef = createRef<HTMLDivElement>();
    const sliderRef = createRef<HTMLDivElement>();
    const tabsRef = createRef<HTMLDivElement>();
    const segRef = createRef<HTMLDivElement>();
    const accRef = createRef<HTMLDivElement>();
    const popRef = createRef<HTMLDivElement>();
    const tipRef = createRef<HTMLDivElement>();
    const progRef = createRef<HTMLDivElement>();
    const meterRef = createRef<HTMLDivElement>();
    const tableRef = createRef<HTMLDivElement>();
    const calRef = createRef<HTMLDivElement>();
    const treeRef = createRef<HTMLDivElement>();
    const flowRef = createRef<HTMLDivElement>();
    const emptyRef = createRef<HTMLDivElement>();
    const crumbRef = createRef<HTMLElement>();
    const colorRef = createRef<HTMLDivElement>();
    const copyRef = createRef<HTMLButtonElement>();
    const uploadRef = createRef<UploadQueueHandle>();
    const scrollRef = createRef<HTMLDivElement>();
    const linkRef = createRef<HTMLAnchorElement>();
    const disabledLinkRef = createRef<HTMLAnchorElement>();
    const fieldsetRef = createRef<HTMLFieldSetElement>();
    const dividerRef = createRef<HTMLElement>();
    const menubarRef = createRef<HTMLDivElement>();
    const ctxRef = createRef<HTMLDivElement>();
    const fieldRef = createRef<HTMLDivElement>();
    const numRef = createRef<HTMLDivElement>();
    const otpRef = createRef<HTMLDivElement>();
    const checkGroupRef = createRef<HTMLDivElement>();
    const collRef = createRef<HTMLDivElement>();
    const toggleRef = createRef<HTMLButtonElement>();
    const toggleGroupRef = createRef<HTMLDivElement>();
    const toolbarRef = createRef<HTMLDivElement>();
    const toolbarBtnRef = createRef<HTMLButtonElement>();
    const navRef = createRef<HTMLElement>();
    const pageRef = createRef<HTMLElement>();
    const dateRangeRef = createRef<HTMLFieldSetElement>();
    const tagInputRef = createRef<HTMLFieldSetElement>();
    const dropRef = createRef<HTMLFieldSetElement>();
    const feedbackRef = createRef<HTMLSpanElement>();
    const swapRef = createRef<HTMLSpanElement>();
    const textareaRef = createRef<HTMLTextAreaElement>();
    const iconBtnRef = createRef<HTMLButtonElement>();
    const kbdRef = createRef<HTMLElement>();
    const codeRef = createRef<HTMLElement>();
    const spinnerRef = createRef<HTMLSpanElement>();
    const stepperRef = createRef<HTMLOListElement>();
    const datePickerRef = createRef<HTMLDivElement>();

    const html = renderToStaticMarkup(
      <>
        <Select
          ref={selectRef}
          className="custom-select"
          style={{ marginTop: 4 }}
          label="City"
          options={options}
        />
        <Combobox
          ref={comboboxRef}
          className="custom-combobox"
          style={{ marginTop: 5 }}
          label="Team"
          options={options}
        />
        <Autocomplete
          ref={autoRef}
          className="custom-auto"
          style={{ marginTop: 6 }}
          label="Search"
          items={["Alpha", "Beta"]}
        />
        <Switch ref={switchRef} className="custom-switch" style={{ marginTop: 7 }} aria-label="Enable" />
        <Checkbox ref={checkboxRef} className="custom-checkbox" style={{ marginTop: 8 }} label="Agree" />
        <RadioGroup
          ref={radioRef}
          className="custom-radio"
          style={{ marginTop: 9 }}
          aria-label="Size"
          options={options}
        />
        <Slider
          ref={sliderRef}
          className="custom-slider"
          style={{ marginTop: 10, ["--slider-percent" as string]: "999%" }}
          label="Volume"
          defaultValue={40}
        />
        <Tabs
          ref={tabsRef}
          className="custom-tabs"
          style={{ marginTop: 11 }}
          aria-label="Sections"
          items={[{ value: "a", label: "A", content: "Body A" }]}
        />
        <SegmentedControl
          ref={segRef}
          className="custom-seg"
          style={{ marginTop: 12 }}
          aria-label="View"
          options={options}
        />
        <Accordion
          ref={accRef}
          className="custom-acc"
          style={{ marginTop: 13 }}
          items={[{ value: "a", title: "Item A", content: "Content A" }]}
        />
        <Popover
          ref={popRef}
          className="custom-popover"
          style={{ marginTop: 14 }}
          trigger="Info"
          title="Details"
        >
          Body
        </Popover>
        <Tooltip ref={tipRef} className="custom-tooltip" style={{ marginTop: 15 }} content="Hint">
          <span>Target</span>
        </Tooltip>
        <Progress
          ref={progRef}
          className="custom-progress"
          style={{ marginTop: 16 }}
          label="Upload"
          value={50}
        />
        <Meter ref={meterRef} className="custom-meter" style={{ marginTop: 17 }} label="Quota" value={75} />
        <DataTable
          ref={tableRef}
          className="custom-table"
          style={{ marginTop: 18 }}
          data={[{ id: "1", name: "Alpha" }]}
          columns={[{ accessorKey: "name", header: "Name" }]}
        />
        <Calendar ref={calRef} className="custom-cal" style={{ marginTop: 19 }} label="Schedule" />
        <TreeView
          ref={treeRef}
          className="custom-tree"
          style={{ marginTop: 20 }}
          label="Files"
          items={[{ id: "root", label: "Root" }]}
        />
        <FlowView ref={flowRef} className="custom-flow" style={{ marginTop: 21 }} viewKey="s1" title="Step 1">
          Body
        </FlowView>
        <EmptyState ref={emptyRef} className="custom-empty" style={{ marginTop: 22 }} title="Nothing here" />
        <Breadcrumb
          ref={crumbRef}
          className="custom-crumb"
          style={{ marginTop: 23 }}
          items={[{ label: "Home", href: "/" }, { label: "Docs" }]}
        />
        <ColorPicker ref={colorRef} className="custom-color" style={{ marginTop: 24 }} label="Accent" />
        <CopyButton ref={copyRef} className="custom-copy" style={{ marginTop: 25 }} value="hello" />
        <UploadQueue
          ref={uploadRef}
          className="custom-upload"
          style={{ marginTop: 26 }}
          label="Files"
          upload={async () => {}}
        />
        <ScrollArea
          ref={scrollRef}
          className="custom-scroll"
          style={{ marginTop: 27 }}
          label="Logs"
          height="10rem"
        >
          Log body
        </ScrollArea>
        <Link ref={linkRef} className="custom-link" style={{ marginTop: 28 }} href="/docs">
          Docs
        </Link>
        <Link
          ref={disabledLinkRef}
          disabled
          className="custom-disabled-link"
          style={{ marginTop: 29 }}
          href="/locked"
        >
          Locked
        </Link>
        <Fieldset ref={fieldsetRef} className="custom-fieldset" style={{ marginTop: 30 }} legend="Group">
          <Input aria-label="Name" />
        </Fieldset>
        <Divider ref={dividerRef} className="custom-divider" style={{ marginTop: 31 }} />
        <Menubar
          ref={menubarRef}
          className="custom-menubar"
          style={{ marginTop: 32 }}
          label="Actions"
          menus={[{ label: "File", items: [{ id: "new", label: "New", onSelect: () => {} }] }]}
        />
        <ContextMenu
          ref={ctxRef}
          className="custom-context"
          style={{ marginTop: 33 }}
          label="Canvas"
          items={[{ id: "copy", label: "Copy", onSelect: () => {} }]}
        >
          Area
        </ContextMenu>
        <Field ref={fieldRef} className="custom-field" style={{ marginTop: 34 }} label="Email">
          <Input />
        </Field>
        <NumberField ref={numRef} className="custom-num" style={{ marginTop: 35 }} label="Count" />
        <OTPField ref={otpRef} className="custom-otp" style={{ marginTop: 36 }} label="Code" length={4} />
        <CheckboxGroup
          ref={checkGroupRef}
          className="custom-checkgroup"
          style={{ marginTop: 37 }}
          label="Features"
          options={options}
        />
        <Collapsible ref={collRef} className="custom-collapsible" style={{ marginTop: 38 }} trigger="More">
          Details
        </Collapsible>
        <Toggle ref={toggleRef} className="custom-toggle" style={{ marginTop: 39 }} aria-label="Bold">
          B
        </Toggle>
        <ToggleGroup
          ref={toggleGroupRef}
          className="custom-togglegroup"
          style={{ marginTop: 40 }}
          label="Align"
          options={options}
        />
        <Toolbar ref={toolbarRef} className="custom-toolbar" style={{ marginTop: 41 }} label="Format">
          <ToolbarButton ref={toolbarBtnRef} className="custom-tbtn" style={{ marginTop: 42 }}>
            Bold
          </ToolbarButton>
        </Toolbar>
        <NavigationMenu
          ref={navRef}
          className="custom-nav"
          style={{ marginTop: 43 }}
          label="Primary"
          items={[{ label: "Docs", links: [{ label: "Start", href: "/start" }] }]}
        />
        <Pagination
          ref={pageRef}
          className="custom-page"
          style={{ marginTop: 44 }}
          totalPages={3}
          onPageChange={() => {}}
        />
        <DateRangeField
          ref={dateRangeRef}
          className="custom-daterange"
          style={{ marginTop: 45 }}
          label="Range"
          name="range"
        />
        <TagInput
          ref={tagInputRef}
          className="custom-tags"
          style={{ marginTop: 46 }}
          label="Tags"
          name="tags"
        />
        <FileDropZone
          ref={dropRef}
          className="custom-drop"
          style={{ marginTop: 47 }}
          label="Attachments"
          name="files"
        />
        <InlineFeedback ref={feedbackRef} className="custom-feedback" style={{ marginTop: 48 }}>
          Saved
        </InlineFeedback>
        <Swap ref={swapRef} className="custom-swap" style={{ marginTop: 49 }}>
          Idle
        </Swap>
        <Textarea ref={textareaRef} className="custom-textarea" style={{ marginTop: 50 }} aria-label="Note" />
        <IconButton
          ref={iconBtnRef}
          className="custom-icon-btn"
          style={{ marginTop: 51 }}
          icon="plus"
          aria-label="Add"
        />
        <Kbd ref={kbdRef} className="custom-kbd" style={{ marginTop: 52 }}>
          K
        </Kbd>
        <Code ref={codeRef} className="custom-code" style={{ marginTop: 53 }}>
          utsuri
        </Code>
        <Spinner ref={spinnerRef} className="custom-spinner" style={{ marginTop: 54 }} />
        <Stepper
          ref={stepperRef}
          className="custom-stepper"
          style={{ marginTop: 55 }}
          steps={[{ id: "one", label: "One" }]}
        />
        <DatePicker
          ref={datePickerRef}
          className="custom-datepicker"
          style={{ marginTop: 56 }}
          label="Date"
        />
      </>,
    );

    // Default ut-* classes are preserved alongside custom classes
    expect(html).toContain('class="ut-select-trigger custom-select"');
    expect(html).toContain('class="ut-select-trigger custom-combobox"');
    expect(html).toContain('class="ut-field custom-auto"');
    expect(html).toContain('class="ut-switch custom-switch"');
    expect(html).toContain('class="ut-checkbox-row custom-checkbox"');
    expect(html).toContain('class="ut-radio-group custom-radio"');
    expect(html).toContain('class="ut-slider custom-slider"');
    expect(html).toContain('class="custom-tabs"');
    expect(html).toContain('class="ut-segmented custom-seg"');
    expect(html).toContain('class="ut-accordion custom-acc"');
    expect(html).toContain('class="ut-progress custom-progress"');
    expect(html).toContain('class="ut-progress custom-meter"');
    expect(html).toContain('class="custom-table"');
    expect(html).toContain('class="custom-cal"');
    expect(html).toContain('class="custom-tree"');
    expect(html).toContain('class="ut-flow custom-flow"');
    expect(html).toContain('class="ut-empty-state custom-empty"');
    expect(html).toContain('class="custom-crumb"');
    expect(html).toContain('class="ut-color-picker custom-color"');
    expect(html).toContain('class="ut-btn custom-copy"');
    expect(html).toContain('class="ut-upload custom-upload"');
    expect(html).toContain('class="ut-scroll-area custom-scroll"');
    expect(html).toContain('class="ut-link custom-link"');
    expect(html).toContain('class="ut-link custom-disabled-link"');
    expect(html).toContain('class="ut-fieldset custom-fieldset"');
    expect(html).toContain('class="ut-divider custom-divider"');
    expect(html).toContain('class="ut-control-row custom-menubar"');
    expect(html).toContain('class="ut-context custom-context"');
    expect(html).toContain('class="ut-field custom-field"');
    expect(html).toContain('class="ut-field custom-num"');
    expect(html).toContain('class="ut-field custom-otp"');
    expect(html).toContain('class="ut-field custom-checkgroup"');
    expect(html).toContain('class="custom-collapsible"');
    expect(html).toContain('class="ut-btn custom-toggle"');
    expect(html).toContain('class="ut-control-row custom-togglegroup"');
    expect(html).toContain('class="ut-control-row custom-toolbar"');
    expect(html).toContain('class="ut-btn custom-tbtn"');
    expect(html).toContain('class="custom-nav"');
    expect(html).toContain('class="custom-page"');
    expect(html).toContain('class="ut-fieldset custom-daterange"');
    expect(html).toContain('class="ut-fieldset custom-tags"');
    expect(html).toContain('class="ut-drop-zone custom-drop"');
    expect(html).toContain('class="ut-feedback ut-field-hint custom-feedback"');
    expect(html).toContain('class="ut-stable-text custom-swap"');
    expect(html).toContain('class="ut-textarea custom-textarea"');
    expect(html).toContain('class="ut-icon-btn custom-icon-btn"');
    expect(html).toContain('class="ut-kbd custom-kbd"');
    expect(html).toContain('class="ut-code custom-code"');
    expect(html).toContain('class="ut-spinner custom-spinner"');
    expect(html).toContain('class="ut-stepper-list custom-stepper"');
    expect(html).toContain('class="ut-field custom-datepicker"');

    // Component CSS custom properties and layout defaults are preserved when merging style
    expect(html).toContain("--slider-percent:40%");
    expect(html).not.toContain("--slider-percent:999%");
    expect(html).toContain("height:10rem");
    expect(html).toContain("margin-top:27px");
    expect(html).toContain("display:flex;flex-direction:column;gap:12px;margin-top:18px");
  });

  test("VirtualList supports React 19 ref, backward-compatible listRef, className, and style", () => {
    const react19Ref = createRef<VirtualListHandle>();
    const legacyRef = createRef<VirtualListHandle>();
    const rows = [{ id: "1", name: "Alpha" }];

    const htmlWithRef = renderToStaticMarkup(
      <VirtualList
        ref={react19Ref}
        className="custom-vlist"
        style={{ marginTop: 12 }}
        items={rows}
        renderItem={(item) => <span>{item.name}</span>}
      />,
    );
    expect(htmlWithRef).toContain('class="ut-scroll-frame custom-vlist"');
    expect(htmlWithRef).toContain("margin-top:12px");

    const htmlWithLegacy = renderToStaticMarkup(
      <VirtualList
        ref={react19Ref}
        listRef={legacyRef}
        header={<span>Rows</span>}
        className="custom-framed-vlist"
        style={{ borderRadius: 8 }}
        height={200}
        items={rows}
        renderItem={(item) => <span>{item.name}</span>}
      />,
    );
    expect(htmlWithLegacy).toContain('class="ut-scroll-frame custom-framed-vlist"');
    expect(htmlWithLegacy).toContain("border-radius:8px");
    expect(htmlWithLegacy).toContain("height:200px");
    expect(htmlWithLegacy).toContain("box-sizing:content-box");
  });
});
