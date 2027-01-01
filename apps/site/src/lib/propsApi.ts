import ts from "typescript";

export interface PropDoc {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: string;
  description?: string;
}

export interface ComponentApiDoc {
  name: string;
  props: PropDoc[];
  extendsHtml?: string;
}

export const SLUG_COMPONENTS: Record<string, readonly string[]> = {
  button: ["Button", "ButtonGroup", "IconButton", "CopyButton"],
  icon: ["Icon"],
  card: ["Card"],
  divider: ["Divider"],
  accordion: ["Accordion"],
  tabs: ["Tabs"],
  "segmented-control": ["SegmentedControl"],
  "dropdown-menu": ["DropdownMenu", "MenuItemContent"],
  "command-palette": ["CommandPalette"],
  pagination: ["Pagination"],
  select: ["Select"],
  input: ["Input", "Textarea", "PasswordInput", "SearchInput", "ComposerInput"],
  checkbox: ["Checkbox"],
  "radio-group": ["RadioGroup"],
  switch: ["Switch"],
  slider: ["Slider"],
  badge: ["Badge", "Tag", "Kbd", "Code"],
  table: ["DataTable", "Pagination"],
  charts: [
    "Chart",
    "ChartStreamBar",
    "LineChart",
    "BarChart",
    "DualAxesChart",
    "PieChart",
    "RadarChart",
    "GaugeChart",
    "ScatterChart",
    "HeatmapChart",
    "FunnelChart",
    "TreemapChart",
    "SankeyChart",
    "WaterfallChart",
    "Sparkline",
    "MetricTile",
    "RollingNumber",
  ],
  timeline: ["Timeline", "TimelineItem"],
  breadcrumb: ["Breadcrumb"],
  "color-picker": ["ColorPicker"],
  form: ["Form", "Field", "Fieldset", "DisabledProvider"],
  "virtual-list": ["VirtualList"],
  dialog: ["Dialog"],
  drawer: ["Drawer"],
  popover: ["Popover"],
  toast: ["ToastViewport", "InlineFeedback", "CopyButton"],
  progress: ["Progress", "Spinner", "Callout", "Skeleton"],
  "upload-queue": ["UploadQueue"],
  calendar: ["Calendar", "DatePicker"],
  "tree-view": ["TreeView"],
  "file-drop-zone": ["FileDropZone"],
  "tag-input": ["TagInput"],
  "date-range-field": ["DateRangeField"],
  "empty-state": ["EmptyState"],
  "alert-dialog": ["AlertDialog"],
  autocomplete: ["Autocomplete"],
  avatar: ["Avatar"],
  "checkbox-group": ["CheckboxGroup"],
  collapsible: ["Collapsible"],
  combobox: ["Combobox"],
  "context-menu": ["ContextMenu"],
  field: ["Field"],
  fieldset: ["Fieldset"],
  menubar: ["Menubar"],
  meter: ["Meter"],
  "navigation-menu": ["NavigationMenu"],
  "number-field": ["NumberField"],
  "flow-view": ["FlowView", "Stepper"],
  "otp-field": ["OTPField"],
  "preview-card": ["PreviewCard"],
  "scroll-area": ["ScrollArea"],
  toggle: ["Toggle"],
  "toggle-group": ["ToggleGroup"],
  toolbar: ["Toolbar", "ToolbarButton"],
  tooltip: ["Tooltip"],
};

const HTML_ELEMENT_TAGS: Record<string, string> = {
  HTMLAnchorElement: "<a>",
  HTMLButtonElement: "<button>",
  HTMLDivElement: "<div>",
  HTMLFieldSetElement: "<fieldset>",
  HTMLFormElement: "<form>",
  HTMLInputElement: "<input>",
  HTMLLabelElement: "<label>",
  HTMLLIElement: "<li>",
  HTMLOListElement: "<ol>",
  HTMLSelectElement: "<select>",
  HTMLSpanElement: "<span>",
  HTMLTableElement: "<table>",
  HTMLTextAreaElement: "<textarea>",
  HTMLUListElement: "<ul>",
};

interface CachedProgram {
  checker: ts.TypeChecker;
  entryFile: ts.SourceFile;
  exportsMap: Map<string, ts.Symbol>;
}

let cachedProgram: CachedProgram | null = null;
const componentCache = new Map<string, ComponentApiDoc>();

function urlToFsPath(url: URL): string {
  return decodeURIComponent(url.pathname).replace(/^\/([A-Za-z]:)/, "$1");
}

function findRepoRoot(): string {
  const candidates = [urlToFsPath(new URL(".", import.meta.url)), ts.sys.getCurrentDirectory()];

  for (const start of candidates) {
    let dir = start.replace(/\/+$/, "");
    for (let depth = 0; depth < 12; depth++) {
      if (ts.sys.fileExists(`${dir}/packages/utsuri/src/index.tsx`)) {
        return dir;
      }
      const parent = dir.replace(/\/[^/]+$/, "");
      if (!parent || parent === dir) break;
      dir = parent;
    }
  }

  throw new Error("Could not locate workspace root containing packages/utsuri/src/index.tsx");
}

function getProgram(): CachedProgram {
  if (cachedProgram) return cachedProgram;
  const rootDir = findRepoRoot();
  const entryPath = `${rootDir}/packages/utsuri/src/index.tsx`;
  const rootConfigPath = `${rootDir}/tsconfig.json`;
  const configFile = ts.readConfigFile(rootConfigPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, rootDir);
  const program = ts.createProgram([entryPath], {
    ...parsed.options,
    noEmit: true,
    skipLibCheck: true,
  });
  const checker = program.getTypeChecker();
  const entryFile = program.getSourceFile(entryPath);
  if (!entryFile) {
    throw new Error(`Could not load Utsuri entry file at ${entryPath}`);
  }
  const moduleSymbol = checker.getSymbolAtLocation(entryFile);
  if (!moduleSymbol) {
    throw new Error(`Could not resolve module symbol for ${entryPath}`);
  }
  const exportsMap = new Map<string, ts.Symbol>();
  for (const sym of checker.getExportsOfModule(moduleSymbol)) {
    exportsMap.set(sym.name, sym);
  }
  cachedProgram = { checker, entryFile, exportsMap };
  return cachedProgram;
}

function resolveAlias(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol {
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function isDomOrReactDecl(decl: ts.Declaration): boolean {
  const fileName = decl.getSourceFile().fileName.replace(/\\/g, "/");
  return (
    fileName.includes("/@types/react/") ||
    fileName.includes("/typescript/lib/lib.dom") ||
    fileName.includes("/csstype/")
  );
}

function extractParameterDefaults(symbol: ts.Symbol | undefined): Map<string, string> {
  const defaults = new Map<string, string>();
  if (!symbol) return defaults;
  for (const decl of symbol.getDeclarations() ?? []) {
    let fn: ts.FunctionLikeDeclaration | undefined;
    if (ts.isFunctionDeclaration(decl)) {
      fn = decl;
    } else if (
      ts.isVariableDeclaration(decl) &&
      decl.initializer &&
      (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer))
    ) {
      fn = decl.initializer;
    }
    const firstParam = fn?.parameters[0];
    if (!firstParam || !ts.isObjectBindingPattern(firstParam.name)) continue;
    for (const element of firstParam.name.elements) {
      if (!element.initializer) continue;
      let propName = "";
      if (element.propertyName) {
        if (ts.isIdentifier(element.propertyName) || ts.isStringLiteral(element.propertyName)) {
          propName = element.propertyName.text;
        } else {
          propName = element.propertyName.getText();
        }
      } else if (ts.isIdentifier(element.name)) {
        propName = element.name.text;
      }
      if (!propName) continue;
      const raw = element.initializer.getText().replace(/\s+/g, " ").trim();
      if (raw.length <= 40 && !raw.includes("=>")) {
        defaults.set(propName, raw);
      }
    }
  }
  return defaults;
}

function detectHtmlElementTag(
  checker: ts.TypeChecker,
  propsType: ts.Type,
  propsSymbol: ts.Symbol | undefined,
  componentSymbol: ts.Symbol | undefined,
  fallbackNode: ts.Node,
): string | undefined {
  const inspectText = (text: string): string | undefined => {
    const intrinsic = text.match(/ComponentProps(?:With|Without)Ref<["']([a-z][a-z0-9]*)["']>/);
    if (intrinsic?.[1]) return `<${intrinsic[1]}>`;
    for (const [iface, tag] of Object.entries(HTML_ELEMENT_TAGS)) {
      if (text.includes(iface)) return tag;
    }
    return undefined;
  };

  for (const sym of [propsSymbol, componentSymbol]) {
    for (const decl of sym?.getDeclarations() ?? []) {
      const tag = inspectText(decl.getText());
      if (tag) return tag;
    }
  }

  const refProp = propsType.getProperty("ref");
  if (refProp) {
    const refType = checker.getTypeOfSymbolAtLocation(refProp, refProp.valueDeclaration ?? fallbackNode);
    const refStr = checker.typeToString(refType, fallbackNode, ts.TypeFormatFlags.NoTruncation);
    for (const [iface, tag] of Object.entries(HTML_ELEMENT_TAGS)) {
      if (refStr.includes(iface)) return tag;
    }
  }

  return "HTML";
}

function tryFormatSmallLiteralUnion(checker: ts.TypeChecker, type: ts.Type): string | undefined {
  const nonNullable = checker.getNonNullableType(type);
  if (!nonNullable.isUnion()) return undefined;
  const members = nonNullable.types.filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
  if (members.length < 2 || members.length > 8) return undefined;
  const allLiteral = members.every((m) =>
    Boolean(
      m.flags & (ts.TypeFlags.StringLiteral | ts.TypeFlags.NumberLiteral | ts.TypeFlags.BooleanLiteral),
    ),
  );
  if (!allLiteral) return undefined;
  // Do not expand plain `boolean` (`false | true`).
  if (members.length === 2 && members.every((m) => Boolean(m.flags & ts.TypeFlags.BooleanLiteral))) {
    return undefined;
  }
  return members.map((m) => checker.typeToString(m)).join(" | ");
}

function cleanTypeText(raw: string, optional: boolean): string {
  let text = raw
    .replace(/import\([^)]+\)\./g, "")
    .replace(/\s+/g, " ")
    .replace(
      /\bReact\.(ReactNode|CSSProperties|Ref|RefObject|ReactElement|Key|ChangeEvent|FormEvent|KeyboardEvent|MouseEvent|PointerEvent|FocusEvent)\b/g,
      "$1",
    )
    .trim();

  if (text.includes("DO_NOT_USE_OR_YOU_WILL_BE_FIRED")) {
    const elMatch = text.match(/RefObject<([A-Za-z0-9_]+)\s*\|\s*null>/);
    text = elMatch?.[1] ? `Ref<${elMatch[1]}>` : "Ref<HTMLElement>";
  }

  if (text.includes("JSXElementConstructor<any>") && text.includes("Iterable<ReactNode>")) {
    text = "ReactNode";
  }

  // Simplify discriminated controlled/uncontrolled unions (`never | T` or `T | undefined` on optional props).
  text = text
    .replace(/\bnever\s*\|\s*/g, "")
    .replace(/\s*\|\s*never\b/g, "")
    .trim();

  if (optional) {
    text = text
      .replace(/\bundefined\s*\|\s*/g, "")
      .replace(/\s*\|\s*undefined\b/g, "")
      .trim();
  }

  if (text.startsWith("((") && text.endsWith("))")) {
    text = text.slice(1, -1).trim();
  }

  return text;
}

function formatPropType(
  checker: ts.TypeChecker,
  prop: ts.Symbol,
  ownDecls: readonly ts.Declaration[],
  optional: boolean,
  fallbackNode: ts.Node,
): string {
  const astTypes: string[] = [];

  for (const decl of ownDecls) {
    if ((ts.isPropertySignature(decl) || ts.isPropertyDeclaration(decl)) && decl.type) {
      const typeNode = decl.type;
      let formatted: string | undefined;

      if (ts.isIndexedAccessTypeNode(typeNode)) {
        const resolved = checker.getTypeAtLocation(typeNode);
        formatted = tryFormatSmallLiteralUnion(checker, resolved);
      } else if (ts.isTypeReferenceNode(typeNode) && ts.isIdentifier(typeNode.typeName)) {
        const refName = typeNode.typeName.text;
        const sym = checker.getSymbolAtLocation(typeNode.typeName);
        const isExported = sym
          ? (sym.getDeclarations() ?? []).some((d) =>
              Boolean(ts.getCombinedModifierFlags(d) & ts.ModifierFlags.Export),
            )
          : true;
        if (!isExported && refName !== "IconName") {
          const resolved = checker.getTypeAtLocation(typeNode);
          formatted = tryFormatSmallLiteralUnion(checker, resolved);
        }
      }

      const candidate = cleanTypeText(formatted ?? typeNode.getText(), optional);
      if (candidate && !astTypes.includes(candidate)) {
        astTypes.push(candidate);
      }
    }
  }

  if (astTypes.length > 0) {
    return cleanTypeText(astTypes.join(" | "), optional);
  }

  const propType = checker.getTypeOfSymbolAtLocation(prop, ownDecls[0] ?? fallbackNode);
  const raw = checker.typeToString(
    optional ? checker.getNonNullableType(propType) : propType,
    ownDecls[0] ?? fallbackNode,
    ts.TypeFormatFlags.NoTruncation,
  );
  return cleanTypeText(raw, optional);
}

function extractJsDoc(
  checker: ts.TypeChecker,
  prop: ts.Symbol,
): { description?: string; defaultTag?: string } {
  const parts: string[] = [];
  let defaultTag: string | undefined;

  for (const tag of prop.getJsDocTags(checker)) {
    const tagText = ts.displayPartsToString(tag.text).replace(/\s+/g, " ").trim();
    if (tag.name === "deprecated") {
      parts.push(tagText ? `Deprecated. ${tagText}` : "Deprecated.");
    } else if (tag.name === "default" && tagText) {
      defaultTag = tagText;
    }
  }

  const doc = ts.displayPartsToString(prop.getDocumentationComment(checker)).replace(/\s+/g, " ").trim();
  if (doc) parts.push(doc);

  return {
    description: parts.length > 0 ? parts.join(" ") : undefined,
    defaultTag,
  };
}

export function getComponentApiDoc(componentName: string): ComponentApiDoc {
  const cached = componentCache.get(componentName);
  if (cached) return cached;

  const { checker, entryFile, exportsMap } = getProgram();
  const componentSym = exportsMap.get(componentName);
  const propsSym = exportsMap.get(`${componentName}Props`);
  const resolvedComponent = componentSym ? resolveAlias(checker, componentSym) : undefined;
  const resolvedProps = propsSym ? resolveAlias(checker, propsSym) : undefined;

  let propsType: ts.Type | undefined;
  if (resolvedProps) {
    const declared = checker.getDeclaredTypeOfSymbol(resolvedProps);
    if (!(declared.flags & ts.TypeFlags.Any) && declared.getProperties().length > 0) {
      propsType = declared;
    }
  }

  if (!propsType && resolvedComponent) {
    const compType = checker.getTypeOfSymbolAtLocation(
      resolvedComponent,
      resolvedComponent.valueDeclaration ?? entryFile,
    );
    const firstParam = compType.getCallSignatures()[0]?.getParameters()[0];
    if (firstParam) {
      propsType = checker.getTypeOfSymbolAtLocation(firstParam, firstParam.valueDeclaration ?? entryFile);
    }
  }

  if (!propsType) {
    const empty: ComponentApiDoc = { name: componentName, props: [] };
    componentCache.set(componentName, empty);
    return empty;
  }

  const paramDefaults = extractParameterDefaults(resolvedComponent);
  let hasDomProps = false;
  const rawProps: PropDoc[] = [];

  for (const prop of propsType.getProperties()) {
    const decls = prop.getDeclarations() ?? [];
    if (decls.length > 0 && decls.every(isDomOrReactDecl)) {
      hasDomProps = true;
      continue;
    }
    if (prop.name.startsWith("_")) continue;

    const ownDecls = decls.filter((d) => !isDomOrReactDecl(d));
    const optional = Boolean(prop.flags & ts.SymbolFlags.Optional);
    const { description, defaultTag } = extractJsDoc(checker, prop);

    rawProps.push({
      name: prop.name,
      type: formatPropType(checker, prop, ownDecls, optional, entryFile),
      required: !optional,
      defaultValue: paramDefaults.get(prop.name) ?? defaultTag,
      description,
    });
  }

  const extendsHtml = hasDomProps
    ? detectHtmlElementTag(checker, propsType, resolvedProps, resolvedComponent, entryFile)
    : undefined;

  // Omit bare `ref` rows when the component already documents inherited HTML attributes + ref.
  const filteredProps = extendsHtml
    ? rawProps.filter((p) => !(p.name === "ref" && !p.description))
    : rawProps;

  // Prioritize required props first, keeping agent attributes grouped at the end of optional props.
  const isAgentProp = (name: string) => name.startsWith("data-agent-");
  const sortedProps = [
    ...filteredProps.filter((p) => p.required),
    ...filteredProps.filter((p) => !p.required && !isAgentProp(p.name)),
    ...filteredProps.filter((p) => !p.required && isAgentProp(p.name)),
  ];

  const result: ComponentApiDoc = {
    name: componentName,
    props: sortedProps,
    extendsHtml,
  };
  componentCache.set(componentName, result);
  return result;
}

export function getComponentApisForSlug(slug: string): ComponentApiDoc[] {
  const names = SLUG_COMPONENTS[slug];
  if (!names) {
    throw new Error(`No API component mapping defined for catalog slug "${slug}"`);
  }
  return names.map((name) => getComponentApiDoc(name));
}
