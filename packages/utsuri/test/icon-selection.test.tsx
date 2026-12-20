import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Button,
  Icon,
  Toggle,
  ToggleGroup,
  Toolbar,
  ToolbarButton,
  SegmentedControl,
  Tabs,
  renderIconSvg,
} from "../src/index.js";

const html = renderToStaticMarkup;

test("selection uses the same shape in React and static SVG", () => {
  for (const name of ["push-pin", "moon", "thumbs-up", "book-open"] as const) {
    expect(html(<Icon name={name} selected />)).toBe(html(<Icon name={name} weight="fill" />));
    expect(renderIconSvg(name, { selected: true })).toBe(renderIconSvg(name, { weight: "fill" }));
  }
  for (const name of ["caret-right", "check", "x", "plus", "copy", "warning"] as const) {
    expect(html(<Icon name={name} selected />)).toBe(html(<Icon name={name} />));
  }
});

test("button semantics drive the icon without overriding a fixed specimen or a secondary icon", () => {
  const icon = <Icon name="push-pin" />;
  for (const control of [
    <Button aria-pressed="true" disabled>
      {icon}
    </Button>,
    <Button aria-current="page">{icon}</Button>,
    <Toggle defaultPressed>{icon}</Toggle>,
    <Toolbar label="Actions">
      <ToolbarButton aria-pressed>{icon}</ToolbarButton>
    </Toolbar>,
  ])
    expect(html(control)).toContain(html(<Icon name="push-pin" weight="fill" />));
  for (const control of [
    <Button aria-expanded>{icon}</Button>,
    <Button aria-pressed="mixed">{icon}</Button>,
    <Button aria-pressed="false">{icon}</Button>,
    <Toggle pressed>
      <Icon name="push-pin" selected={false} />
    </Toggle>,
    <Toggle pressed>
      <Icon name="push-pin" weight="regular" />
    </Toggle>,
  ])
    expect(html(control)).toContain(html(icon));
});

test("choice controls fill only the selected label", () => {
  const options = [
    { value: "night", label: "Night", icon: "moon" },
    { value: "day", label: "Day", icon: "sun" },
  ] as const;
  for (const control of [
    <ToggleGroup label="Modes" options={options} defaultValue={["day"]} />,
    <SegmentedControl aria-label="Modes" options={options} value="day" onValueChange={() => {}} />,
    <Tabs
      aria-label="Modes"
      items={options.map((o) => ({ ...o, content: "Panel" }))}
      value="day"
      onValueChange={() => {}}
    />,
  ]) {
    const markup = html(control);
    expect(markup).toContain(html(<Icon name="moon" size="sm" />));
    expect(markup).toContain(html(<Icon name="sun" size="sm" weight="fill" />));
  }
});

test("explicit icon dimensions survive the default size rule in both renderers", () => {
  for (const size of [0, 12, 23, 32]) {
    for (const svg of [
      html(<Icon name="gear-six" size={size} style={{ color: "red" }} />),
      renderIconSvg("gear-six", { size }),
    ]) {
      expect(svg).toContain(`width="${size}" height="${size}"`);
      expect(svg).toContain(`--ut-icon-size:${size}px`);
    }
  }
  expect(html(<Icon name="gear-six" size={23} style={{ color: "red" }} />)).toContain("color:red");
  expect(renderIconSvg("gear-six", { size: NaN })).toContain('data-size="md"');
});
