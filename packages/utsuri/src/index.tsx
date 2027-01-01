import { useI18n } from "./localization.js";
import { useMergedRefs } from "./merge-refs.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useControlState, type ValueProps, type CheckedProps } from "./control-state.js";
import { commitEnter, guardSuggestionKey, shouldSkipShortcut, isComposingKey } from "./input-intelligence.js";
export {
  ComposerInput,
  SearchInput,
  countGraphemes,
  insertComposerText,
  isComposingKey,
  shouldSkipShortcut,
  type ComposerInputProps,
  type SearchInputProps,
} from "./input-intelligence.js";
import { glideRef } from "./optics/flip.js";
import { Link } from "./link.js";
import { ActionLabel, Swap } from "./swap.js";
export {
  ICON_NAMES,
  renderIconSvg,
  type IconName,
  type IconSize,
  type IconWeight,
  type RenderIconOptions,
} from "./icons/index.js";
export { useScrollContinuity, useScopedState } from "./continuity.js";
export { useSensoryFeedback } from "./sensory.js";
export { Localization, useLocalization, type LocalizationProps } from "./localization.js";
export {
  ThemeProvider,
  useTheme,
  type ThemeContextValue,
  type ThemeProviderProps,
} from "./theme-provider.js";
export type { CalendarDay, Instant } from "./international.js";
export * from "./display.js";
export { Link, type LinkProps } from "./link.js";
export { FlowView, Stepper, type FlowViewProps, type StepperItem, type StepperProps } from "./flow.js";
export { PasswordInput, type PasswordInputProps } from "./password.js";
export * from "./controls.js";
export * from "./calendar.js";
export { DatePicker, type DatePickerProps } from "./date-picker.js";
export * from "./tree.js";
export {
  DateRangeField,
  TagInput,
  FileDropZone,
  type DateRange,
  type DateRangeFieldProps,
  type TagInputProps,
  type FileDropZoneProps,
  type UploadQueueHandle,
} from "./entry.js";
export { Progress, type ProgressProps } from "./progress.js";
export {
  UploadQueue,
  type UploadHandler,
  type UploadQueueProps,
  type UploadItem,
  type UploadStatus,
} from "./upload-queue.js";
export { Form, type FormProps } from "@base-ui/react/form";
import { AlertDialog as BaseAlert } from "@base-ui/react/alert-dialog";
import { ContextMenu as BaseContext } from "@base-ui/react/context-menu";
import { Menubar as BaseMenubar } from "@base-ui/react/menubar";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";
import React, { createContext, useContext, useEffect, useRef } from "react";
import { Icon, IconSelection, IndicatorSlot, isPressed, type IconName } from "./icons/react.js";
import { contrastInk, hexToRgb, oklchToRgb, rgbToHex, rgbToOklch } from "./tokens/index.js";
export { Icon, type IconProps } from "./icons/react.js";
export {
  DataTable,
  Pagination,
  type PaginationProps,
  VirtualList,
  useForm,
  type ColumnDef,
  type DataTableProps,
  type PinnedColumns,
  type SortingState,
  type TableDensity,
  type VirtualListHandle,
  type VirtualListProps,
} from "./data.js";
export { createLiveSeries } from "./chart-core/index.js";
export {
  UTSURI_CHART_MOTION,
  UTSURI_CHART_THEME,
  UTSURI_ROLLING_MOTION,
  BarChart,
  Chart,
  ChartStreamBar,
  DualAxesChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  MetricTile,
  PieChart,
  RadarChart,
  RollingNumber,
  SankeyChart,
  ScatterChart,
  Sparkline,
  TreemapChart,
  WaterfallChart,
  useLiveSeries,
  type BarChartProps,
  type BarDatum,
  type BarSeriesDatum,
  type ChartProps,
  type ChartStreamBarProps,
  type ChartTone,
  type DualAxesChartProps,
  type DualAxesDatum,
  type FunnelChartProps,
  type FunnelStage,
  type GaugeChartProps,
  type HeatmapChartProps,
  type HeatmapDatum,
  type LineChartProps,
  type LineSeries,
  type LiveSeriesState,
  type MetricTileProps,
  type PieChartProps,
  type PieDatum,
  type RadarChartProps,
  type RadarSeries,
  type RollingNumberProps,
  type SankeyChartProps,
  type SankeyLink,
  type SankeyNode,
  type ScatterChartProps,
  type ScatterDatum,
  type SparklineProps,
  type ThresholdBand,
  type TreemapChartProps,
  type TreemapDatum,
  type WaterfallChartProps,
  type WaterfallDatum,
  type UseLiveSeriesOptions,
} from "./charts.js";
import { Button as BaseButton } from "@base-ui/react/button";
import { Input as BaseInput } from "@base-ui/react/input";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Select as BaseSelect } from "@base-ui/react/select";
import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { useActionFeedback } from "./feedback.js";
export { Swap, type SwapProps } from "./swap.js";
export { useRemovalHistory, useRetryableBatch, type RecoveryJob } from "./recovery.js";
export {
  InlineFeedback,
  ToastViewport,
  useActionFeedback,
  usePendingIndicator,
  UTSURI_PENDING,
  type InlineFeedbackProps,
  type IncomingNotification,
  type ToastViewportProps,
} from "./feedback.js";
import { Slider as BaseSlider } from "@base-ui/react/slider";

import { attachAutoSize, getOpticsEngine, type AutoSizeAxis, type OpticsMode } from "./optics/index.js";

import { DisabledContext, useDisabled } from "./disabled.js";
export { DisabledProvider, useDisabled } from "./disabled.js";

export interface FieldsetProps extends React.HTMLAttributes<HTMLFieldSetElement> {
  ref?: React.Ref<HTMLFieldSetElement>;
  legend?: React.ReactNode;
  disabled?: boolean;
  children?: React.ReactNode;
}

export function Fieldset({
  ref,
  legend,
  disabled: localDisabled,
  className,
  children,
  ...props
}: FieldsetProps) {
  const disabled = useDisabled(localDisabled);
  return (
    <DisabledContext.Provider value={disabled}>
      <BaseFieldset.Root
        ref={ref}
        className={className ? `ut-fieldset ${className}` : "ut-fieldset"}
        {...props}
      >
        {legend && <BaseFieldset.Legend className="ut-field-label">{legend}</BaseFieldset.Legend>}
        {children}
      </BaseFieldset.Root>
    </DisabledContext.Provider>
  );
}

export interface AgentAttributes {
  "data-agent-confirm"?: string;
  "data-agent-hidden"?: boolean | "";
  "data-agent-secret"?: boolean | "";
}

function toAgentFlag(value: boolean | "" | undefined): "" | undefined {
  return value === true || value === "" ? "" : undefined;
}

function resolveAgentAttributes(props: AgentAttributes) {
  return {
    "data-agent-confirm": props["data-agent-confirm"],
    "data-agent-hidden": toAgentFlag(props["data-agent-hidden"]),
    "data-agent-secret": toAgentFlag(props["data-agent-secret"]),
  };
}

const SECRET_AUTOCOMPLETE_RE = /\b(current-password|new-password|one-time-code|cc-[a-z-]+)\b/i;

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, keyof AgentAttributes>, AgentAttributes {
  ref?: React.Ref<HTMLInputElement>;
  onCommit?: (value: string) => void;
}

export function Input({
  onCommit,
  onKeyDown,
  disabled,
  className,
  type,
  autoComplete,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
  ...props
}: InputProps) {
  const isDisabled = useDisabled(disabled);
  const isSecret = type === "password" || (!!autoComplete && SECRET_AUTOCOMPLETE_RE.test(autoComplete));
  const [latchedSecret, setLatchedSecret] = React.useState(isSecret);
  if (isSecret && !latchedSecret) {
    setLatchedSecret(true);
  }
  const secretAttr =
    agentSecret !== undefined ? toAgentFlag(agentSecret) : isSecret || latchedSecret ? "" : undefined;
  return (
    <BaseInput
      className={className ? `ut-input ${className}` : "ut-input"}
      type={type}
      autoComplete={autoComplete}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (onCommit) commitEnter(event, () => onCommit(event.currentTarget.value));
      }}
      disabled={isDisabled}
      data-agent-confirm={agentConfirm}
      data-agent-hidden={toAgentFlag(agentHidden)}
      data-agent-secret={secretAttr}
      {...props}
    />
  );
}

export interface TextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, keyof AgentAttributes>, AgentAttributes {
  ref?: React.Ref<HTMLTextAreaElement>;
  autosize?: boolean;
  onCommit?: (value: string) => void;
}

export function Textarea({
  ref,
  autosize = false,
  onCommit,
  onFocus,
  onKeyDown,
  disabled,
  className,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
  ...props
}: TextareaProps) {
  const isDisabled = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <textarea
      ref={ref}
      className={className ? `ut-textarea ${className}` : "ut-textarea"}
      data-autosize={autosize ? "" : undefined}
      disabled={isDisabled}
      onFocus={(event) => {
        onFocus?.(event);
        if (!event.defaultPrevented && event.currentTarget.matches(":focus-visible")) {
          // Chromium scrolls only the first caret line of a textarea on Tab focus, leaving the
          // rest of the box clipped at the viewport edge. Reveal the full control box cleanly.
          event.currentTarget.scrollIntoView?.({ behavior: "instant", block: "nearest", inline: "nearest" });
        }
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (
          !onCommit ||
          event.defaultPrevented ||
          event.currentTarget.matches(":disabled") ||
          event.currentTarget.readOnly ||
          event.key !== "Enter" ||
          !(event.ctrlKey || event.metaKey) ||
          event.altKey ||
          isComposingKey(event.nativeEvent)
        ) {
          return;
        }
        event.preventDefault();
        if (!event.repeat) onCommit(event.currentTarget.value);
      }}
      {...agentAttrs}
      {...props}
    />
  );
}

export function useOptics<T extends HTMLElement>(mode: OpticsMode) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.classList.contains("ut-btn-group") && el.closest(".ut-btn-group")) {
      return;
    }
    return getOpticsEngine(el).attach(el, mode);
  }, [mode]);
  return ref;
}

export interface ButtonGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
}

export function ButtonGroup({ ref, className, children, ...props }: ButtonGroupProps) {
  const opticsRef = useOptics<HTMLDivElement>("interactive");
  const mergedRef = useMergedRefs(opticsRef, ref);
  return (
    <div
      ref={mergedRef}
      role={props.role ?? "group"}
      className={className ? `ut-btn-group ${className}` : "ut-btn-group"}
      {...props}
    >
      {children}
    </div>
  );
}

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
  children?: React.ReactNode;
}

export function Card({ ref, className, children, ...props }: CardProps) {
  const opticsRef = useOptics<HTMLDivElement>("ambient");
  const mergedRef = useMergedRefs(opticsRef, ref);
  return (
    <div ref={mergedRef} className={className ? `ut-card ${className}` : "ut-card"} {...props}>
      {children}
    </div>
  );
}

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof AgentAttributes>, AgentAttributes {
  ref?: React.Ref<HTMLButtonElement>;
  variant?: "default" | "primary" | "ghost" | "warning" | "danger";
  /**
   * Keeps the button Tab-focusable (`aria-disabled="true"`) while blocking activation,
   * allowing keyboard and screen-reader users to inspect reason tooltips.
   */
  focusableWhenDisabled?: boolean;
  pending?: boolean;
}

export function Button({
  ref,
  variant = "default",
  type = "button",
  disabled,
  focusableWhenDisabled = false,
  "aria-disabled": ariaDisabled,
  pending = false,
  onClick,
  onKeyDown,
  className,
  children,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
  ...props
}: ButtonProps) {
  const opticsRef = useOptics<HTMLButtonElement>("interactive");
  const mergedRef = useMergedRefs(variant === "ghost" ? undefined : opticsRef, ref);
  const softDisabled = ariaDisabled === true || ariaDisabled === "true";
  const isDisabled = useDisabled(disabled) || softDisabled;
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <BaseButton
      ref={mergedRef}
      type={type}
      disabled={pending || isDisabled}
      focusableWhenDisabled={focusableWhenDisabled || (softDisabled && !disabled) || (pending && !isDisabled)}
      data-ut-enabled={disabled === false ? "true" : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={className ? `ut-btn ${className}` : "ut-btn"}
      data-variant={variant === "default" ? undefined : variant}
      {...agentAttrs}
      {...props}
      aria-busy={pending || props["aria-busy"]}
      data-pending={pending && !isDisabled ? "" : undefined}
    >
      <IconSelection value={isPressed(props["aria-pressed"]) || props["aria-current"] === "page"}>
        <ActionLabel>{children}</ActionLabel>
      </IconSelection>
    </BaseButton>
  );
}

export interface IconButtonProps
  extends
    Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof AgentAttributes | "aria-label">,
    AgentAttributes {
  ref?: React.Ref<HTMLButtonElement>;
  "aria-label": string;
  icon?: IconName;
  variant?: "default" | "primary" | "ghost" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  focusableWhenDisabled?: boolean;
  pending?: boolean;
  tooltip?: string;
}

export function IconButton({
  ref,
  "aria-label": ariaLabel,
  icon,
  variant = "default",
  size = "md",
  type = "button",
  disabled,
  focusableWhenDisabled = false,
  "aria-disabled": ariaDisabled,
  pending = false,
  tooltip,
  onClick,
  onKeyDown,
  className,
  children,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
  ...props
}: IconButtonProps) {
  const opticsRef = useOptics<HTMLButtonElement>("interactive");
  const mergedRef = useMergedRefs(variant === "ghost" ? undefined : opticsRef, ref);
  const softDisabled = ariaDisabled === true || ariaDisabled === "true";
  const isDisabled = useDisabled(disabled) || softDisabled;
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  const button = (
    <BaseButton
      ref={mergedRef}
      type={type}
      aria-label={ariaLabel}
      disabled={pending || isDisabled}
      focusableWhenDisabled={focusableWhenDisabled || (softDisabled && !disabled) || (pending && !isDisabled)}
      data-ut-enabled={disabled === false ? "true" : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={className ? `ut-icon-btn ${className}` : "ut-icon-btn"}
      data-variant={variant === "default" ? undefined : variant}
      data-size={size === "md" ? undefined : size}
      {...agentAttrs}
      {...props}
      aria-busy={pending || props["aria-busy"]}
      data-pending={pending && !isDisabled ? "" : undefined}
    >
      <IconSelection value={isPressed(props["aria-pressed"]) || props["aria-current"] === "page"}>
        {icon && <Icon name={icon} size={size} />}
        {children}
      </IconSelection>
    </BaseButton>
  );
  if (tooltip) {
    return <Tooltip content={tooltip}>{button}</Tooltip>;
  }
  return button;
}

export interface SelectOption {
  value: string;
  label: string;
  agentConfirm?: string;
}

type SelectOptions = AgentAttributes & {
  ref?: React.Ref<HTMLButtonElement>;
  className?: string;
  style?: React.CSSProperties;
  name?: string;
  label: string;
  hideLabel?: boolean;
  disabled?: boolean;
  triggerLabel?: string;
  options: readonly SelectOption[];
  placeholder?: string;
  emptyText?: string;
};

export type SelectProps = SelectOptions & ValueProps<string>;
export type ComboboxProps = SelectProps & {
  searchLabel?: string;
  searchPlaceholder?: string;
};

export function Select(props: SelectProps) {
  return <ChoiceField {...props} filterable={false} />;
}

export function Combobox(props: ComboboxProps) {
  return <ChoiceField {...props} filterable />;
}

function ChoiceField({
  ref,
  className,
  style,
  name,
  label,
  hideLabel = false,
  disabled,
  triggerLabel,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  options,
  placeholder,
  filterable,
  searchLabel,
  searchPlaceholder,
  emptyText,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: ComboboxProps & { filterable: boolean }) {
  const { text, portal, locale } = useI18n();
  placeholder ??= text("select");
  searchPlaceholder ??= text("search");
  emptyText ??= text("noOptions");
  const [value, onValueChange, attach] = useControlState(controlled, defaultValue ?? "", notify, true);
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const mergedTriggerRef = useMergedRefs(triggerRef, ref);
  const isDisabled = useDisabled(disabled);
  const byValue = new Map(options.map((option) => [option.value, option]));
  if (byValue.size !== options.length)
    throw new Error((filterable ? "Combobox" : "Select") + " requires unique option values.");
  const currentLabel = byValue.get(value)?.label ?? value;
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  const trigger = (
    <>
      <Swap stateKey={value}>{currentLabel || placeholder}</Swap>
      <Icon name="caret-down" size="sm" />
    </>
  );
  const triggerProps = {
    ref: mergedTriggerRef,
    className: className ? `ut-select-trigger ${className}` : "ut-select-trigger",
    style,
    "aria-label": triggerLabel ?? label,
    ...agentAttrs,
  };
  const labelClass = hideLabel ? "ut-sr-only" : "ut-field-label";
  const rootProps = {
    name,
    value,
    disabled: isDisabled,
    onValueChange: (next: string | null) => {
      if (next !== null) onValueChange(next);
    },
  };
  const check = <Icon name="check" size="sm" weight="bold" className="ut-select-check" />;
  if (!filterable) {
    return (
      <BaseSelect.Root
        modal={portal.container ? false : undefined}
        {...rootProps}
        items={Object.fromEntries(options.map((option) => [option.value, option.label]))}
      >
        <BaseSelect.Label ref={attach} className={labelClass}>
          {label}
        </BaseSelect.Label>
        <BaseSelect.Trigger {...triggerProps}>{trigger}</BaseSelect.Trigger>
        <BaseSelect.Portal {...portal}>
          <BaseSelect.Positioner
            align="start"
            sideOffset={6}
            alignItemWithTrigger={false}
            style={overlayLayer}
          >
            <BaseSelect.Popup className="ut-select-content" data-scroll-boundary="contain">
              <BaseSelect.List ref={glideRef} className="ut-select-list">
                {options.map((opt) => (
                  <BaseSelect.Item
                    key={opt.value}
                    value={opt.value}
                    className="ut-select-item"
                    data-agent-confirm={opt.agentConfirm}
                  >
                    <BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
                    <IndicatorSlot>
                      <BaseSelect.ItemIndicator>{check}</BaseSelect.ItemIndicator>
                    </IndicatorSlot>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
              {!options.length && <div className="ut-select-empty">{emptyText}</div>}
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    );
  }
  return (
    <BaseCombobox.Root
      locale={locale}
      {...rootProps}
      items={Array.from(byValue.keys())}
      itemToStringLabel={(key) => byValue.get(key)?.label ?? key}
      autoHighlight
    >
      <BaseCombobox.Label ref={attach} className={labelClass}>
        {label}
      </BaseCombobox.Label>
      <BaseCombobox.Trigger {...triggerProps}>{trigger}</BaseCombobox.Trigger>
      <BaseCombobox.Portal {...portal}>
        <BaseCombobox.Positioner align="start" sideOffset={6} style={overlayLayer}>
          <BaseCombobox.Popup className="ut-select-content" data-scroll-boundary="contain">
            <div className="ut-scroll-header">
              <BaseCombobox.Input
                onKeyDown={guardSuggestionKey}
                enterKeyHint="search"
                className="ut-select-input"
                aria-label={searchLabel ?? text("searchFor", label)}
                placeholder={searchPlaceholder}
              />
            </div>
            <BaseCombobox.List ref={glideRef} className="ut-select-list">
              {(key: string) => (
                <BaseCombobox.Item
                  key={key}
                  value={key}
                  className="ut-select-item"
                  data-agent-confirm={byValue.get(key)?.agentConfirm}
                >
                  <span>{byValue.get(key)?.label}</span>
                  <IndicatorSlot>
                    <BaseCombobox.ItemIndicator>{check}</BaseCombobox.ItemIndicator>
                  </IndicatorSlot>
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
            <BaseCombobox.Empty className="ut-select-empty">{emptyText}</BaseCombobox.Empty>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}

const overlayLayer = { zIndex: "var(--ut-z-overlay)" };

export type OverlayScope = "viewport" | "container";

type FocusReturn = Pick<React.ComponentProps<typeof BaseDialog.Popup>, "finalFocus">;

type Presentation = "center" | "sheet" | "fullscreen";
const SheetContext = React.createContext(false);

function DialogBody({ children }: { children: React.ReactNode }) {
  const sheet = React.useContext(SheetContext);
  return (
    <BaseDrawer.Content className={sheet ? "ut-scroll-body ut-scroll-y" : "ut-scroll-body"}>
      <div data-dialog-body="">{children}</div>
    </BaseDrawer.Content>
  );
}

const sheetStops = [0.5, 1];

function ResponsiveSurface({
  dialogTitle,
  presentation,
  scope,
  open,
  onOpenChange,
  trigger,
  initialFocus,
  children,
  ...popup
}: React.ComponentProps<typeof Overlay> & { presentation?: Presentation; dialogTitle?: string }) {
  const { portal, text } = useI18n();
  const contained = scope === "container" || (scope === undefined && !!portal.container);
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null);
  const [mode, setMode] = React.useState<Presentation>(presentation ?? "center");
  const [long, setLong] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const sheet = mode === "sheet";
  const snaps = sheet && long;
  useIsomorphicLayoutEffect(() => {
    if (!viewport) return;
    const visual = viewport.ownerDocument.defaultView?.visualViewport;
    function measure() {
      if (!viewport) return;
      if (!contained && visual) {
        Object.assign(viewport.style, {
          top: visual.offsetTop + "px",
          left: visual.offsetLeft + "px",
          width: visual.width + "px",
          height: visual.height + "px",
        });
      }
      setMode(
        presentation ??
          (viewport.clientHeight < 480 ? "fullscreen" : viewport.clientWidth < 600 ? "sheet" : "center"),
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    visual?.addEventListener("resize", measure);
    visual?.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      visual?.removeEventListener("resize", measure);
      visual?.removeEventListener("scroll", measure);
    };
  }, [viewport, contained, presentation]);

  useIsomorphicLayoutEffect(() => {
    const el = panel.current;
    if (!viewport || !el || !sheet) return;
    const body = el.querySelector<HTMLElement>("[data-dialog-body]");
    if (!body) return;
    const footer = el.querySelector<HTMLElement>(".ut-scroll-footer");
    const measure = () => {
      const style = getComputedStyle(el);
      const chrome =
        parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) +
        2 * parseFloat(style.rowGap) +
        (footer?.offsetHeight ?? 0) +
        (el.querySelector<HTMLElement>(".ut-scroll-header")?.offsetHeight ?? 0);
      setLong(chrome + body.scrollHeight > viewport.clientHeight / 2 + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const item of [viewport, el, body, ...el.children]) observer.observe(item);
    return () => observer.disconnect();
  }, [viewport, sheet, snaps]);
  return (
    <BaseDrawer.Root
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(visible) => {
        if (!visible) setExpanded(false);
      }}
      modal={contained ? "trap-focus" : true}
      snapPoints={snaps ? sheetStops : undefined}
      snapToSequentialPoints
      snapPoint={snaps ? (expanded ? 1 : 0.5) : null}
      onSnapPointChange={(point, details) => {
        if (point === null && snaps && expanded && details.reason === "swipe") {
          details.cancel();
          setExpanded(false);
          return;
        }
        if (point !== null) setExpanded(point === 1);
      }}
    >
      {trigger}
      {contained && <div ref={container} data-scope={scope} style={{ display: "contents" }} />}
      <BaseDrawer.Portal
        {...portal}
        container={contained ? container : portal.container}
        style={{ "--ut-z-overlay": "var(--ut-z-modal)" } as React.CSSProperties}
      >
        <BaseDrawer.Backdrop
          className="ut-dialog-backdrop"
          data-scope={contained ? "container" : undefined}
        />
        <BaseDrawer.Viewport
          ref={setViewport}
          className="ut-dialog-viewport"
          data-scope={contained ? "container" : undefined}
        >
          <BaseDrawer.Popup
            {...popup}
            ref={panel}
            data-presentation={mode}
            data-base-ui-swipe-ignore={sheet ? undefined : ""}
            data-snaps={snaps ? "" : undefined}
            initialFocus={
              initialFocus ? () => panel.current?.querySelector<HTMLElement>(initialFocus) ?? true : undefined
            }
          >
            <div className="ut-scroll-header">
              {sheet && <span className="ut-sheet-handle" aria-hidden="true" />}
              <BaseDrawer.Title className="ut-dialog-title">{dialogTitle}</BaseDrawer.Title>
              {snaps && (
                <button
                  type="button"
                  className="ut-btn ut-sheet-toggle"
                  data-variant="ghost"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? text("collapseDialog") : text("expandDialog")}
                </button>
              )}
            </div>
            <SheetContext.Provider value={sheet}>{children}</SheetContext.Provider>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}

function Overlay({
  alert = false,
  scope,
  open,
  onOpenChange,
  trigger,
  className,
  initialFocus,
  children,
  ...popup
}: FocusReturn & {
  alert?: boolean;
  scope?: OverlayScope;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  initialFocus?: string;
  className: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  "data-agent-hidden"?: string;
  "data-side"?: string;
}) {
  const { portal } = useI18n();
  const contained = scope === "container" || (scope === undefined && !!portal.container);
  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const localScope = contained ? "container" : undefined;
  const content = (
    <>
      {trigger}
      {contained && <div ref={container} data-scope={scope} style={{ display: "contents" }} />}
      <BaseDialog.Portal
        {...portal}
        container={contained ? container : portal.container}
        style={{ "--ut-z-overlay": "var(--ut-z-modal)" } as React.CSSProperties}
      >
        <BaseDialog.Backdrop className="ut-dialog-backdrop" data-scope={localScope} />
        <BaseDialog.Popup
          {...popup}
          {...(alert && contained ? { role: "alertdialog" } : {})}
          className={className}
          ref={panel}
          data-scope={localScope}
          initialFocus={
            initialFocus ? () => panel.current?.querySelector<HTMLElement>(initialFocus) ?? true : undefined
          }
        >
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </>
  );
  return alert && !contained ? (
    <BaseAlert.Root open={open} onOpenChange={onOpenChange}>
      {content}
    </BaseAlert.Root>
  ) : (
    <BaseDialog.Root
      disablePointerDismissal={alert}
      open={open}
      onOpenChange={onOpenChange}
      modal={contained ? "trap-focus" : true}
    >
      {content}
    </BaseDialog.Root>
  );
}

type OverlayState = FocusReturn &
  (
    | { open: boolean; onOpenChange: (open: boolean) => void; trigger?: React.ReactNode }
    | {
        open?: undefined;
        onOpenChange?: (open: boolean) => void;
        trigger: Exclude<React.ReactNode, null | undefined | boolean>;
      }
  );

type DialogOptions = {
  /** Render in a viewport portal (`"viewport"`, default) or confine inside nearest positioned container (`"container"`). */
  scope?: OverlayScope;
  triggerVariant?: "default" | "primary" | "danger" | "warning" | "ghost";
  motion?: "flip" | "scale";
  title: string;
  description?: string;
  initialFocus?: string;
  children?: React.ReactNode;
  cancelLabel?: string;
  confirmLabel?: string;
  confirmVariant?: "primary" | "danger";
  onConfirm?: (() => void) | (() => void | boolean | Promise<void | boolean>);
  footer?: React.ReactNode | null;
  disabled?: boolean;
  /** Marks DialogContent with data-agent-hidden so agents cannot observe or self-approve human confirmation prompts. */
  agentHidden?: boolean;
  /** Attaches data-agent-confirm to the confirm action button. */
  agentConfirm?: string;
};

export type DialogProps = DialogOptions & OverlayState & { presentation?: Presentation };
export type AlertDialogProps = OverlayState &
  Omit<DialogOptions, "initialFocus" | "scope"> & { description: string };

export function AlertDialog(props: AlertDialogProps) {
  return <DialogSurface {...props} alert />;
}

export function Dialog(props: DialogProps) {
  return <DialogSurface {...props} />;
}

function DialogSurface({
  presentation,
  alert,
  open,
  onOpenChange,
  scope,
  trigger,
  triggerVariant = "default",
  motion = "flip",
  title,
  description,
  finalFocus,
  initialFocus = "[data-cancel]",
  children,
  cancelLabel,
  confirmLabel,
  confirmVariant = "primary",
  onConfirm,
  footer,
  disabled,
  agentHidden = false,
  agentConfirm,
}: DialogProps & { alert?: boolean }) {
  const { text, root } = useI18n();
  cancelLabel ??= text("cancel");
  confirmLabel ??= text("confirm");
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const isDisabled = useDisabled(disabled);
  const [flipOffset, setFlipOffset] = React.useState<{ x: number; y: number } | null>(null);
  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const isOpen = isControlled ? open : uncontrolledOpen;
  const [confirmPending, setConfirmPending] = React.useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen && confirmPending) setConfirmPending(false);
  }, [isOpen, confirmPending]);

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!next && confirmPending) return;
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [confirmPending, isControlled, onOpenChange],
  );

  const closeDialog = React.useCallback(() => {
    if (!isControlled) setUncontrolledOpen(false);
    onOpenChange?.(false);
  }, [isControlled, onOpenChange]);

  const handleConfirm = React.useCallback(() => {
    if (confirmPending || isDisabled) return;
    if (!onConfirm) {
      closeDialog();
      return;
    }
    let result: void | boolean | Promise<void | boolean>;
    try {
      result = onConfirm();
    } catch {
      return;
    }
    if (result === false) return;
    if (result != null && typeof (result as PromiseLike<void | boolean>).then === "function") {
      setConfirmPending(true);
      Promise.resolve(result).then(
        (resolved) => {
          if (!mountedRef.current) return;
          setConfirmPending(false);
          if (resolved !== false) closeDialog();
        },
        () => {
          if (!mountedRef.current) return;
          setConfirmPending(false);
        },
      );
      return;
    }
    closeDialog();
  }, [closeDialog, confirmPending, isDisabled, onConfirm]);

  const captureOrigin = (el: HTMLElement | null) => {
    if (motion !== "flip" || !el || typeof window === "undefined") {
      setFlipOffset(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return;
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const bounds = scope !== "viewport" && root ? root.host.getBoundingClientRect() : null;
    const centerX = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2;
    const centerY = bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2;
    const dx = Math.max(-140, Math.min(140, Math.round((cx - centerX) * 0.32)));
    const dy = Math.max(-110, Math.min(110, Math.round((cy - centerY) * 0.32)));
    setFlipOffset({ x: dx, y: dy });
  };

  const flipStyle =
    motion === "flip" && flipOffset
      ? ({
          "--ut-flip-x": `${flipOffset.x}px`,
          "--ut-flip-y": `${flipOffset.y}px`,
        } as React.CSSProperties)
      : undefined;

  const Trigger = alert ? BaseDialog.Trigger : BaseDrawer.Trigger;
  const Description = alert ? BaseDialog.Description : BaseDrawer.Description;
  const Close = alert ? BaseDialog.Close : BaseDrawer.Close;

  const body = (
    <>
      {description && <Description className="ut-description">{description}</Description>}
      {children}
    </>
  );
  const Surface = alert ? Overlay : ResponsiveSurface;
  return (
    <Surface
      {...(alert ? { alert } : { presentation, dialogTitle: title })}
      finalFocus={finalFocus}
      open={isOpen}
      onOpenChange={handleOpenChange}
      scope={scope}
      className="ut-dialog-content"
      initialFocus={initialFocus}
      style={flipStyle}
      data-agent-hidden={agentHidden ? "" : undefined}
      trigger={
        trigger != null && (
          <Trigger
            ref={triggerVariant === "ghost" ? undefined : triggerRef}
            className="ut-btn"
            data-variant={triggerVariant}
            disabled={isDisabled}
            data-ut-enabled={disabled === false ? "true" : undefined}
            onPointerDown={(e) => captureOrigin(e.currentTarget)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") captureOrigin(e.currentTarget);
            }}
          >
            {trigger}
          </Trigger>
        )
      }
    >
      {alert && <BaseDialog.Title className="ut-dialog-title ut-scroll-header">{title}</BaseDialog.Title>}
      {alert ? <div className="ut-scroll-body">{body}</div> : <DialogBody>{body}</DialogBody>}
      {footer !== null && (
        <div className="ut-dialog-actions ut-scroll-footer">
          {footer !== undefined ? (
            footer
          ) : (
            <>
              <Close className="ut-btn" data-cancel="" disabled={confirmPending}>
                {cancelLabel}
              </Close>
              <Button
                variant={confirmVariant}
                data-agent-confirm={agentConfirm}
                disabled={isDisabled}
                pending={confirmPending}
                onClick={handleConfirm}
              >
                {confirmLabel}
              </Button>
            </>
          )}
        </div>
      )}
    </Surface>
  );
}

export interface SegmentedOption<T extends string = string> {
  icon?: IconName;
  value: T;
  label: string;
}

export type SegmentedControlProps<T extends string = string> = ValueProps<T> & {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  name?: string;
  disabled?: boolean;
  options: readonly SegmentedOption<T>[];
  "aria-label": string;
};

export function SegmentedControl<T extends string = string>({
  ref: userRef,
  className,
  style,
  disabled,
  name,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  options,
  "aria-label": ariaLabel,
}: SegmentedControlProps<T>) {
  const [selected, onValueChange, attach] = useControlState<T | null>(
    controlled,
    defaultValue ?? options[0]?.value ?? null,
    (next) => {
      if (next !== null) notify?.(next);
    },
    true,
  );
  const value =
    controlled ?? options.find((opt) => opt.value === selected)?.value ?? options[0]?.value ?? null;
  const inactive = useDisabled(disabled);
  const ref = useOptics<HTMLDivElement>("morph");
  const internalRef = useMergedRefs<HTMLDivElement>(ref, attach);
  const bind = useMergedRefs<HTMLDivElement>(internalRef, userRef);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (inactive) return;
    const resize = new ResizeObserver(() => {
      getOpticsEngine(el).moveMorph(el, el.querySelector('[aria-checked="true"]'), true);
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, [ref, inactive]);
  useEffect(() => {
    const el = ref.current;
    if (el && !inactive) getOpticsEngine(el).moveMorph(el, el.querySelector('[aria-checked="true"]'));
  }, [ref, value, options.length, inactive]);
  const index = options.findIndex((opt) => opt.value === value);
  return (
    <BaseRadioGroup
      ref={bind}
      name={name}
      className={className ? `ut-segmented ${className}` : "ut-segmented"}
      style={style}
      disabled={inactive}
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
    >
      {index >= 0 && (
        <span
          aria-hidden="true"
          className="ut-segmented-indicator"
          style={{ "--ut-segments": options.length, "--ut-selected": index } as React.CSSProperties}
        />
      )}
      {options.map((opt) => (
        <BaseRadio.Root
          key={opt.value}
          value={opt.value}
          className="ut-segmented-item"
          render={<button type="button" />}
          nativeButton
        >
          {opt.icon && <Icon name={opt.icon} size="sm" selected={opt.value === value} />}
          {opt.label}
        </BaseRadio.Root>
      ))}
    </BaseRadioGroup>
  );
}

export interface TabItem {
  icon?: IconName;
  value: string;
  label: string;
  content: React.ReactNode;
}

export type TabsProps = ValueProps<string> & {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  keepMounted?: boolean;
  items: readonly TabItem[];
  "aria-label": string;
};

export function Tabs({
  ref,
  className,
  style,
  disabled,
  keepMounted,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  items,
  "aria-label": ariaLabel,
}: TabsProps) {
  const { text } = useI18n();
  const inactive = useDisabled(disabled);
  const [selected, onValueChange] = useControlState(
    controlled,
    defaultValue ?? items[0]?.value ?? "",
    notify,
  );
  const value = controlled ?? items.find((item) => item.value === selected)?.value ?? items[0]?.value ?? "";
  const listRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({ start: false, end: false });
  const overflow = edges.start || edges.end;

  const syncScrollEdges = React.useCallback(() => {
    const el = listRef.current;
    if (!el?.parentElement) return;
    const max = el.scrollWidth - el.clientWidth;
    const distance = Math.abs(el.scrollLeft);
    const clipped = el.scrollWidth > el.parentElement.clientWidth + 1;
    const start = clipped && distance > 1;
    const end = clipped && max - distance > 1;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    syncScrollEdges();
    el.addEventListener("scroll", syncScrollEdges, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncScrollEdges) : null;
    ro?.observe(el);
    el.querySelectorAll(".ut-tab").forEach((tab) => ro?.observe(tab));
    return () => {
      el.removeEventListener("scroll", syncScrollEdges);
      ro?.disconnect();
    };
  }, [items, syncScrollEdges]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('[aria-selected="true"], [data-state="active"]');
    if (active && el.scrollWidth > el.clientWidth + 1) {
      const bounds = el.getBoundingClientRect();
      const tab = active.getBoundingClientRect();
      const inset = Math.min(
        parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0,
        Math.max(0, (bounds.width - tab.width) / 2),
      );
      const left = tab.left - bounds.left - inset;
      const right = tab.right - bounds.right + inset;
      const delta =
        tab.width > bounds.width
          ? el.matches(":dir(rtl)")
            ? right
            : left
          : Math.min(0, left) + Math.max(0, right);
      if (Math.abs(delta) > 0.5) el.scrollBy({ left: delta, behavior: "auto" });
    }
    syncScrollEdges();
  }, [value, overflow, syncScrollEdges]);

  const scrollByStep = (dir: -1 | 1) => {
    const el = listRef.current;
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.65));
    el.scrollBy({ left: dir * step * (el.matches(":dir(rtl)") ? -1 : 1), behavior: "auto" });
  };

  return (
    <BaseTabs.Root
      ref={ref}
      className={className}
      style={style}
      value={value}
      onValueChange={(next) => next !== null && onValueChange(next)}
    >
      <div
        className="ut-tabs-bar"
        data-overflow={overflow || undefined}
        data-more-start={edges.start || undefined}
        data-more-end={edges.end || undefined}
      >
        {overflow && (
          <button
            type="button"
            className="ut-icon-btn"
            data-variant="ghost"
            data-size="sm"
            aria-label={text("earlier")}
            disabled={!edges.start}
            onClick={() => scrollByStep(-1)}
          >
            <Icon name="caret-left" size="sm" />
          </button>
        )}
        <BaseTabs.List ref={listRef} className="ut-tabs-list" aria-label={ariaLabel}>
          <BaseTabs.Indicator className="ut-tabs-indicator" />
          {items.map((item) => (
            <BaseTabs.Tab
              key={item.value}
              value={item.value}
              className="ut-tab"
              disabled={inactive}
              onFocus={({ currentTarget }) => {
                if (currentTarget.matches(":focus-visible")) {
                  currentTarget.scrollIntoView({ behavior: "instant", block: "nearest", inline: "nearest" });
                }
              }}
            >
              {item.icon && <Icon name={item.icon} size="sm" selected={item.value === value} />}
              {item.label}
            </BaseTabs.Tab>
          ))}
        </BaseTabs.List>
        {overflow && (
          <button
            type="button"
            className="ut-icon-btn"
            data-variant="ghost"
            data-size="sm"
            aria-label={text("later")}
            disabled={!edges.end}
            onClick={() => scrollByStep(1)}
          >
            <Icon name="caret-right" size="sm" />
          </button>
        )}
      </div>
      {items.map((item) => (
        <BaseTabs.Panel
          keepMounted={keepMounted}
          key={item.value}
          value={item.value}
          className="ut-tab-panel"
        >
          {item.content}
        </BaseTabs.Panel>
      ))}
    </BaseTabs.Root>
  );
}

export type SwitchProps = AgentAttributes &
  CheckedProps & {
    ref?: React.Ref<HTMLSpanElement>;
    className?: string;
    style?: React.CSSProperties;
    name?: string;
    disabled?: boolean;
    "aria-label": string;
  };

export function Switch({
  ref,
  className,
  style,
  name,
  checked: controlled,
  defaultChecked,
  onCheckedChange: notify,
  disabled,
  "aria-label": ariaLabel,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: SwitchProps) {
  const [checked, onCheckedChange, attach] = useControlState(
    controlled,
    defaultChecked ?? false,
    notify,
    true,
  );
  const mergedRef = useMergedRefs(attach, ref);
  const isDisabled = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <BaseSwitch.Root
      ref={mergedRef}
      className={className ? `ut-switch ${className}` : "ut-switch"}
      style={style}
      name={name}
      checked={checked}
      disabled={isDisabled}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      {...agentAttrs}
    >
      <BaseSwitch.Thumb className="ut-switch-thumb" />
    </BaseSwitch.Root>
  );
}

export type CheckboxProps = AgentAttributes &
  CheckedProps & {
    ref?: React.Ref<HTMLLabelElement>;
    className?: string;
    style?: React.CSSProperties;
    name?: string;
    indeterminate?: boolean;
    disabled?: boolean;
    label: string;
  };

export function Checkbox({
  ref,
  className,
  style,
  name,
  checked: controlled,
  indeterminate,
  defaultChecked,
  onCheckedChange: notify,
  disabled,
  label,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: CheckboxProps) {
  const [checked, onCheckedChange, attach] = useControlState(
    controlled,
    defaultChecked ?? false,
    notify,
    true,
  );
  const isDisabled = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <label
      ref={ref}
      className={className ? `ut-checkbox-row ${className}` : "ut-checkbox-row"}
      style={style}
      data-disabled={isDisabled ? "" : undefined}
    >
      <BaseCheckbox.Root
        ref={attach}
        className="ut-checkbox"
        name={name}
        checked={checked}
        indeterminate={indeterminate}
        disabled={isDisabled}
        onCheckedChange={(next) => onCheckedChange(next === true)}
        aria-label={label}
        {...agentAttrs}
      >
        <BaseCheckbox.Indicator className="ut-checkbox-indicator">
          <Icon name={indeterminate ? "minus" : "check"} size="sm" weight="bold" />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
      <span>{label}</span>
    </label>
  );
}

export type PopoverProps = OverlayState & {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  showClose?: boolean;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  triggerVariant?: ButtonProps["variant"];
  triggerClassName?: string;
  triggerAriaLabel?: string;
};

export function Popover({
  ref,
  className,
  style,
  open,
  onOpenChange,
  finalFocus,
  trigger,
  triggerVariant = "default",
  triggerClassName,
  triggerAriaLabel,
  title,
  description,
  children,
  disabled,
  showClose = true,
  side,
  align,
}: PopoverProps) {
  const { text, portal } = useI18n();
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const isDisabled = useDisabled(disabled);
  return (
    <BasePopover.Root open={open} onOpenChange={onOpenChange}>
      {trigger != null && (
        <BasePopover.Trigger
          ref={triggerVariant === "ghost" ? undefined : triggerRef}
          className={triggerClassName ?? "ut-btn"}
          data-variant={triggerVariant === "default" ? undefined : triggerVariant}
          aria-label={triggerAriaLabel}
          disabled={isDisabled}
          data-ut-enabled={disabled === false ? "true" : undefined}
        >
          {trigger}
        </BasePopover.Trigger>
      )}
      <BasePopover.Portal {...portal}>
        <BasePopover.Positioner side={side} align={align} sideOffset={6} style={overlayLayer}>
          <BasePopover.Popup
            ref={ref}
            className={className ? `ut-popover-content ${className}` : "ut-popover-content"}
            style={style}
            finalFocus={finalFocus}
          >
            {title && (
              <BasePopover.Title className="ut-popover-title ut-scroll-header">{title}</BasePopover.Title>
            )}
            <div className="ut-scroll-body">
              {description && (
                <BasePopover.Description className="ut-description">{description}</BasePopover.Description>
              )}
              {children}
            </div>
            {showClose && (
              <div className="ut-scroll-footer" style={{ display: "flex", justifyContent: "flex-end" }}>
                <BasePopover.Close className="ut-btn" data-variant="ghost">
                  {text("close")}
                </BasePopover.Close>
              </div>
            )}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

const INTERACTIVE_HTML_TAGS = new Set(["button", "a", "input", "select", "textarea", "summary"]);

function isInteractiveTooltipChild(
  node: React.ReactNode,
): node is React.ReactElement<Record<string, unknown>> {
  if (!React.isValidElement(node)) return false;
  if (node.type === React.Fragment || node.type === Icon) return false;
  if (typeof node.type === "string") {
    if (INTERACTIVE_HTML_TAGS.has(node.type)) return true;
    const props = node.props as Record<string, unknown>;
    return props.tabIndex != null || typeof props.onClick === "function" || typeof props.role === "string";
  }
  return true;
}

function hasVisibleText(node: React.ReactNode): boolean {
  if (typeof node === "string") return node.trim().length > 0;
  if (typeof node === "number") return true;
  if (Array.isArray(node)) return node.some(hasVisibleText);
  if (React.isValidElement(node)) {
    if (node.type === Icon) return false;
    const props = node.props as Record<string, unknown>;
    if (props["aria-hidden"] === true || props["aria-hidden"] === "true") return false;
    return hasVisibleText(props.children as React.ReactNode);
  }
  return false;
}

export interface TooltipProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  "aria-label"?: string;
  content: string;
  children: React.ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  delay?: number;
}

export function Tooltip({
  ref,
  className,
  style,
  content,
  children,
  "aria-label": label,
  side,
  delay,
}: TooltipProps) {
  const { portal } = useI18n();
  let trigger: React.ReactNode;
  if (isInteractiveTooltipChild(children)) {
    const childProps = children.props;
    const hasOwnLabel =
      typeof childProps["aria-label"] === "string" && childProps["aria-label"].trim().length > 0;
    const hasOwnLabelledBy =
      typeof childProps["aria-labelledby"] === "string" && childProps["aria-labelledby"].trim().length > 0;
    const resolvedAriaLabel =
      hasOwnLabel || hasOwnLabelledBy
        ? undefined
        : (label ?? (hasVisibleText(childProps.children as React.ReactNode) ? undefined : content));
    trigger = <BaseTooltip.Trigger render={children} delay={delay} aria-label={resolvedAriaLabel} />;
  } else {
    trigger = (
      <BaseTooltip.Trigger
        delay={delay}
        aria-label={label ?? (hasVisibleText(children) ? undefined : content)}
        className="ut-btn"
        data-variant="ghost"
      >
        {children}
      </BaseTooltip.Trigger>
    );
  }
  return (
    <BaseTooltip.Root>
      {trigger}
      <BaseTooltip.Portal {...portal}>
        <BaseTooltip.Positioner side={side} sideOffset={6} style={{ zIndex: "var(--ut-z-tooltip)" }}>
          <BaseTooltip.Popup
            ref={ref}
            className={className ? `ut-tooltip-content ${className}` : "ut-tooltip-content"}
            style={style}
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

export interface AccordionItemData {
  value: string;
  title: string;
  icon?: React.ReactNode;
  badge?: string;
  disabled?: boolean;
  content: React.ReactNode;
}

export interface AccordionProps extends AgentAttributes {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
  keepMounted?: boolean;
  items: readonly AccordionItemData[];
  defaultValue?: string[];
  value?: string[];
  onValueChange?: (value: string[]) => void;
  multiple?: boolean;
  variant?: "default" | "flush";
  "aria-label"?: string;
}

export function Accordion({
  ref,
  className,
  style,
  disabled,
  keepMounted,
  items,
  defaultValue,
  value,
  onValueChange,
  multiple = false,
  variant = "default",
  "aria-label": ariaLabel,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: AccordionProps) {
  const inactive = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <BaseAccordion.Root
      ref={ref}
      className={className ? `ut-accordion ${className}` : "ut-accordion"}
      style={style}
      data-variant={variant === "flush" ? "flush" : undefined}
      multiple={multiple}
      defaultValue={defaultValue}
      value={value}
      onValueChange={onValueChange}
      aria-label={ariaLabel}
      {...agentAttrs}
    >
      {items.map((item) => (
        <BaseAccordion.Item
          key={item.value}
          value={item.value}
          disabled={item.disabled ?? inactive}
          className="ut-accordion-item"
        >
          <BaseAccordion.Header>
            <BaseAccordion.Trigger className="ut-accordion-trigger" disabled={item.disabled ?? inactive}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {item.icon}
                <span>{item.title}</span>
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {item.badge && <span className="ut-badge">{item.badge}</span>}
                <Icon name="caret-down" size="sm" />
              </span>
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel keepMounted={keepMounted} className="ut-accordion-panel">
            {item.content}
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}

export interface RadioOption {
  value: string;
  label: string;
  agentConfirm?: string;
}

export type RadioGroupProps = AgentAttributes &
  ValueProps<string> & {
    ref?: React.Ref<HTMLDivElement>;
    className?: string;
    style?: React.CSSProperties;
    name?: string;
    options: readonly RadioOption[];
    disabled?: boolean;
    "aria-label": string;
  };

export function RadioGroup({
  ref,
  className,
  style,
  name,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  options,
  disabled,
  "aria-label": ariaLabel,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: RadioGroupProps) {
  const [value, onValueChange, attach] = useControlState(controlled, defaultValue ?? "", notify, true);
  const mergedRef = useMergedRefs<HTMLDivElement>(attach, ref);
  const isDisabled = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <BaseRadioGroup
      name={name}
      ref={mergedRef}
      className={className ? `ut-radio-group ${className}` : "ut-radio-group"}
      style={style}
      value={value}
      disabled={isDisabled}
      onValueChange={(next) => next !== null && onValueChange(next)}
      aria-label={ariaLabel}
      {...agentAttrs}
    >
      {options.map((opt) => (
        <label key={opt.value} className="ut-radio-row">
          <BaseRadio.Root
            value={opt.value}
            className="ut-radio"
            aria-label={opt.label}
            data-agent-confirm={opt.agentConfirm}
          >
            <BaseRadio.Indicator className="ut-radio-indicator" />
          </BaseRadio.Root>
          <span>{opt.label}</span>
        </label>
      ))}
    </BaseRadioGroup>
  );
}

export type InteractionOrigin = { x: number; y: number } | HTMLElement | null;

export interface MenuItemData {
  disabled?: boolean;
  id: string;
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  shortcut?: string;
  tone?: "default" | "danger";
  separatorBefore?: boolean;
  agentConfirm?: string;
  onSelect: (origin?: InteractionOrigin, trigger?: HTMLElement | null) => void;
}

export type MenuItemContentProps = Pick<MenuItemData, "icon" | "label" | "shortcut" | "active">;

export function MenuItemContent({ icon, label, shortcut, active }: MenuItemContentProps) {
  return (
    <>
      <span className="ut-menu-label">
        <IconSelection value={active === true}>{icon}</IconSelection>
        <span>{label}</span>
      </span>
      {(shortcut || active !== undefined) && (
        <span className="ut-menu-trailing">
          {shortcut && <span className="ut-menu-shortcut">{shortcut}</span>}
          {active !== undefined && (
            <IndicatorSlot>{active && <Icon name="check" size="sm" weight="bold" />}</IndicatorSlot>
          )}
        </span>
      )}
    </>
  );
}

export interface DropdownMenuProps extends AgentAttributes {
  trigger: React.ReactNode;
  triggerClassName?: string;
  triggerAriaLabel?: string;
  triggerTitle?: string;
  items: readonly MenuItemData[];
  disabled?: boolean;
}

export function DropdownMenu({
  trigger,
  triggerClassName,
  triggerAriaLabel,
  triggerTitle,
  items,
  disabled,
  "data-agent-confirm": agentConfirm,
  "data-agent-hidden": agentHidden,
  "data-agent-secret": agentSecret,
}: DropdownMenuProps) {
  const { root } = useI18n();
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const isDisabled = useDisabled(disabled);
  const agentAttrs = resolveAgentAttributes({
    "data-agent-confirm": agentConfirm,
    "data-agent-hidden": agentHidden,
    "data-agent-secret": agentSecret,
  });
  return (
    <BaseMenu.Root modal={root ? false : undefined}>
      <BaseMenu.Trigger
        ref={triggerRef}
        className={triggerClassName ?? "ut-btn"}
        aria-label={triggerAriaLabel}
        title={triggerTitle}
        disabled={isDisabled}
        data-ut-enabled={disabled === false ? "true" : undefined}
        {...agentAttrs}
      >
        {trigger}
      </BaseMenu.Trigger>
      <MenuPopup items={items} triggerRef={triggerRef} />
    </BaseMenu.Root>
  );
}

function MenuPopup({
  items,
  triggerRef,
  context,
}: {
  items: readonly MenuItemData[];
  triggerRef: React.RefObject<HTMLElement | null>;
  context?: boolean;
}) {
  const { portal } = useI18n();
  return (
    <BaseMenu.Portal {...portal}>
      <BaseMenu.Positioner sideOffset={context ? 0 : 6} style={overlayLayer}>
        <BaseMenu.Popup ref={glideRef} className="ut-menu-content" data-scroll-boundary="contain">
          {items.map((item) => (
            <React.Fragment key={item.id}>
              {item.separatorBefore && <BaseMenu.Separator className="ut-menu-separator" />}
              <BaseMenu.Item
                className="ut-menu-item"
                disabled={item.disabled}
                data-tone={item.tone === "danger" ? "danger" : undefined}
                aria-current={item.active || undefined}
                data-state={item.active ? "checked" : undefined}
                data-agent-confirm={item.agentConfirm}
                onClick={(event) =>
                  item.onSelect(
                    event.detail > 0 ? { x: event.clientX, y: event.clientY } : triggerRef.current,
                    triggerRef.current,
                  )
                }
              >
                <MenuItemContent
                  icon={item.icon}
                  label={item.label}
                  shortcut={item.shortcut}
                  active={item.active}
                />
              </BaseMenu.Item>
            </React.Fragment>
          ))}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export interface ContextMenuProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  children: React.ReactNode;
  items: readonly MenuItemData[];
  disabled?: boolean;
}

export function ContextMenu({ ref, className, style, label, children, items, disabled }: ContextMenuProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const mergedTriggerRef = useMergedRefs(triggerRef, ref);
  const inactive = useDisabled(disabled);
  return (
    <BaseContext.Root disabled={inactive}>
      <BaseContext.Trigger
        className={className ? `ut-context ${className}` : "ut-context"}
        style={style}
        ref={mergedTriggerRef}
        role="group"
        aria-label={label}
        aria-haspopup="menu"
        tabIndex={inactive ? -1 : 0}
        aria-disabled={inactive}
        onKeyDown={(event) => {
          if (
            inactive ||
            event.target !== event.currentTarget ||
            event.repeat ||
            isComposingKey(event.nativeEvent)
          )
            return;
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
          event.preventDefault();
          const box = event.currentTarget.getBoundingClientRect();
          event.currentTarget.dispatchEvent(
            new MouseEvent("contextmenu", {
              bubbles: true,
              cancelable: true,
              clientX: box.left + box.width / 2,
              clientY: box.top + box.height / 2,
            }),
          );
        }}
      >
        {children}
      </BaseContext.Trigger>
      <MenuPopup context items={items} triggerRef={triggerRef} />
    </BaseContext.Root>
  );
}

export interface MenubarProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  menus: readonly { label: string; items: readonly MenuItemData[]; disabled?: boolean }[];
}

export function Menubar({ ref, className, style, label, menus }: MenubarProps) {
  const { root } = useI18n();
  return (
    <BaseMenubar
      ref={ref}
      modal={root ? false : undefined}
      aria-label={label}
      className={className ? `ut-control-row ${className}` : "ut-control-row"}
      style={style}
    >
      {menus.map((menu) => (
        <DropdownMenu key={menu.label} trigger={menu.label} items={menu.items} disabled={menu.disabled} />
      ))}
    </BaseMenubar>
  );
}

export interface CommandAction {
  value: string;
  label: string;
  shortcut?: string;
  onSelect: () => void;
}

export type CommandPaletteProps = OverlayState & {
  scope?: OverlayScope;
  actions: readonly CommandAction[];
  placeholder?: string;
  emptyText?: string;
  bindShortcut?: boolean;
};

export function CommandPalette({
  trigger,
  open: controlled,
  onOpenChange: notify,
  scope,
  actions,
  placeholder,
  emptyText,
  finalFocus,
  bindShortcut = true,
}: CommandPaletteProps) {
  const { text, root, locale } = useI18n();
  placeholder ??= text("command");
  emptyText ??= text("noCommands");
  const [open, onOpenChange] = useControlState(controlled, false, notify);
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const disabled = useDisabled();
  useEffect(() => {
    if (!bindShortcut || disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (!root && e.composedPath()[0] !== e.target) ||
        e.defaultPrevented ||
        shouldSkipShortcut(e) ||
        e.altKey ||
        e.shiftKey
      )
        return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    if (root) {
      root.addEventListener("keydown", onKeyDown as EventListener);
      return () => root.removeEventListener("keydown", onKeyDown as EventListener);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [root, bindShortcut, disabled, open, onOpenChange]);

  const commands = new Map(actions.map((action) => [action.value, action]));
  if (commands.size !== actions.length) throw new Error("CommandPalette requires unique action values.");
  return (
    <Overlay
      finalFocus={finalFocus}
      scope={scope}
      open={open}
      onOpenChange={onOpenChange}
      trigger={
        trigger != null && (
          <BaseDialog.Trigger ref={triggerRef} className="ut-btn" disabled={disabled}>
            {trigger}
          </BaseDialog.Trigger>
        )
      }
      className="ut-command-dialog"
      initialFocus=".ut-command-input"
    >
      <BaseDialog.Title className="ut-sr-only">{text("palette")}</BaseDialog.Title>
      <BaseCombobox.Root<string>
        locale={locale}
        inline
        open
        autoHighlight
        items={Array.from(commands.keys())}
        itemToStringLabel={(key) => commands.get(key)?.label ?? key}
        onValueChange={(key) => {
          if (key == null) return;
          onOpenChange(false);
          commands.get(key)?.onSelect();
        }}
      >
        <div className="ut-command">
          <div className="ut-scroll-header">
            <Icon name="magnifying-glass" size="sm" className="ut-muted" />
            <BaseCombobox.Input
              onKeyDown={guardSuggestionKey}
              enterKeyHint="search"
              className="ut-command-input"
              aria-label={text("palette")}
              placeholder={placeholder}
            />
          </div>
          <BaseCombobox.List ref={glideRef} className="ut-command-list">
            {(key: string) => {
              const action = commands.get(key)!;
              return (
                <BaseCombobox.Item key={key} value={key} className="ut-command-item">
                  <span>{action.label}</span>
                  {action.shortcut && <span className="ut-menu-shortcut">{action.shortcut}</span>}
                </BaseCombobox.Item>
              );
            }}
          </BaseCombobox.List>
          <BaseCombobox.Empty className="ut-command-empty">{emptyText}</BaseCombobox.Empty>
        </div>
      </BaseCombobox.Root>
    </Overlay>
  );
}

export interface CopyButtonProps {
  ref?: React.Ref<HTMLButtonElement>;
  className?: string;
  style?: React.CSSProperties;
  value: string | (() => string);
  label?: string;
  copiedLabel?: string;
  iconOnly?: boolean;
  disabled?: boolean;
  variant?: ButtonProps["variant"];
}

export function CopyButton({
  ref,
  className,
  style,
  value,
  label,
  copiedLabel,
  iconOnly,
  disabled,
  variant = "ghost",
}: CopyButtonProps) {
  const { text, portal } = useI18n();
  const icon = useRef<SVGSVGElement>(null);
  const [dismissed, setDismissed] = React.useState(false);
  label ??= text("copy");
  copiedLabel ??= text("copied");
  const { phase, message, pending, copy, clear } = useActionFeedback();
  useEffect(() => {
    if (phase !== "success") return;
    const timer = window.setTimeout(clear, 1800);
    return () => window.clearTimeout(timer);
  }, [phase, clear]);
  useEffect(() => {
    clear();
  }, [typeof value === "string" ? value : null, clear]);
  return (
    <>
      <Button
        ref={ref}
        className={className}
        style={style}
        variant={variant}
        aria-label={label}
        disabled={disabled}
        pending={pending}
        onFocus={() => setDismissed(false)}
        onBlur={() => setDismissed(true)}
        onPointerEnter={() => setDismissed(false)}
        onClick={() => {
          setDismissed(false);
          void copy(typeof value === "function" ? value() : value);
        }}
      >
        <Icon
          ref={icon}
          name={phase === "success" ? "check" : phase === "error" ? "warning" : "copy"}
          size="sm"
        />
        {!iconOnly && <Swap stateKey={phase === "success"} labels={{ false: label, true: copiedLabel }} />}
      </Button>
      <span role="status" aria-atomic="true" className="ut-sr-only">
        {message}
      </span>
      {message && phase !== "success" && !dismissed && (
        <BaseTooltip.Root open onOpenChange={(open) => setDismissed(!open)}>
          <BaseTooltip.Portal {...portal}>
            <BaseTooltip.Positioner
              anchor={() => icon.current?.closest("button") ?? null}
              className="ut-copy-detail"
              sideOffset={6}
              aria-hidden="true"
              style={{ zIndex: "var(--ut-z-tooltip)", pointerEvents: "none" }}
            >
              <BaseTooltip.Popup
                className="ut-tooltip-content"
                style={{ maxInlineSize: "var(--available-width)" }}
              >
                {message}
              </BaseTooltip.Popup>
            </BaseTooltip.Positioner>
          </BaseTooltip.Portal>
        </BaseTooltip.Root>
      )}
    </>
  );
}

export type SliderProps = ValueProps<number> & {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  name?: string;
  label: string;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
};

export function Slider({
  ref,
  className,
  style,
  label,
  name,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  disabled,
  min = 0,
  max = 100,
  step = 1,
}: SliderProps) {
  const { locale } = useI18n();
  const [value, onValueChange, attach] = useControlState(controlled, defaultValue ?? min, notify, true);
  const mergedRef = useMergedRefs<HTMLDivElement>(attach, ref);
  const isDisabled = useDisabled(disabled);
  const pct = `${Math.max(0, Math.min(100, ((value - min) / (max > min ? max - min : 1)) * 100))}%`;
  return (
    <BaseSlider.Root
      locale={locale}
      ref={mergedRef}
      className={className ? `ut-slider ${className}` : "ut-slider"}
      name={name}
      value={value}
      disabled={isDisabled}
      min={min}
      max={max}
      step={step}
      onValueChange={(next) => {
        if (typeof next === "number") onValueChange(next);
      }}
      aria-label={label}
      style={{ ...style, "--slider-percent": pct } as React.CSSProperties}
    >
      <div className="ut-progress-head">
        <span>{label}</span>
        <BaseSlider.Value className="ut-mono ut-muted" />
      </div>
      <BaseSlider.Control className="ut-slider-control">
        <BaseSlider.Track className="ut-slider-track">
          <BaseSlider.Indicator className="ut-slider-indicator" />
          <BaseSlider.Thumb className="ut-slider-thumb" aria-label={label} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
}

export type DrawerProps = OverlayState & {
  side?: "left" | "right" | "bottom";
  /** Render in a viewport portal (`"viewport"`, default) or confine inside nearest positioned container (`"container"`). */
  scope?: OverlayScope;
  triggerVariant?: "default" | "primary" | "ghost" | "danger" | "warning";
  triggerClassName?: string;
  triggerAriaLabel?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  agentHidden?: boolean;
};

export function Drawer({
  open,
  onOpenChange,
  side = "right",
  scope,
  trigger,
  triggerVariant = "default",
  triggerClassName,
  triggerAriaLabel,
  finalFocus,
  title,
  description,
  children,
  disabled,
  agentHidden = false,
}: DrawerProps) {
  const { text } = useI18n();
  const triggerRef = useOptics<HTMLButtonElement>("interactive");
  const isDisabled = useDisabled(disabled);

  return (
    <Overlay
      finalFocus={finalFocus}
      open={open}
      onOpenChange={onOpenChange}
      scope={scope}
      className="ut-drawer-content"
      data-side={side}
      data-agent-hidden={agentHidden ? "" : undefined}
      trigger={
        trigger != null && (
          <BaseDialog.Trigger
            ref={triggerRef}
            className={triggerClassName ?? "ut-btn"}
            data-variant={triggerVariant === "default" ? undefined : triggerVariant}
            aria-label={triggerAriaLabel}
            disabled={isDisabled}
            data-ut-enabled={disabled === false ? "true" : undefined}
          >
            {trigger}
          </BaseDialog.Trigger>
        )
      }
    >
      <div className="ut-scroll-header">
        <BaseDialog.Title className="ut-dialog-title">{title}</BaseDialog.Title>
        <BaseDialog.Close className="ut-icon-btn" data-variant="ghost" aria-label={text("close")}>
          <Icon name="x" size="md" />
        </BaseDialog.Close>
      </div>
      <div className="ut-drawer-body">
        {description && (
          <BaseDialog.Description className="ut-description">{description}</BaseDialog.Description>
        )}
        {children}
      </div>
    </Overlay>
  );
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}

export interface BreadcrumbProps {
  ref?: React.Ref<HTMLElement>;
  className?: string;
  style?: React.CSSProperties;
  items: readonly BreadcrumbItem[];
  "aria-label"?: string;
}

export function Breadcrumb({ ref, className, style, items, "aria-label": ariaLabel }: BreadcrumbProps) {
  const { text } = useI18n();
  ariaLabel ??= text("breadcrumb");
  const disabled = useDisabled();
  return (
    <nav ref={ref} className={className} style={style} aria-label={ariaLabel}>
      <ol className="ut-breadcrumb">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`}>
              {idx > 0 && (
                <span className="ut-breadcrumb-sep" aria-hidden="true">
                  /
                </span>
              )}
              {isLast ? (
                <span aria-current="page">{item.label}</span>
              ) : item.href ? (
                <Link
                  href={item.href}
                  disabled={item.disabled}
                  className="ut-breadcrumb-link"
                  onClick={item.onClick}
                >
                  {item.label}
                </Link>
              ) : item.disabled && !item.onClick ? (
                <span className="ut-breadcrumb-link" role="link" aria-disabled="true">
                  {item.label}
                </span>
              ) : item.onClick ? (
                <button
                  type="button"
                  className="ut-breadcrumb-link"
                  disabled={item.disabled ?? disabled}
                  onClick={item.onClick}
                >
                  {item.label}
                </button>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export type ColorPickerProps = ValueProps<string> & {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  name?: string;
  label?: string;
  meta?: string;
  presets?: readonly string[];
  disabled?: boolean;
  "aria-label"?: string;
};

function normalizeHex(input: string): string | null {
  const clean = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean.toLowerCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split("")
      .map((c) => c + c)
      .join("")
      .toLowerCase()}`;
  }
  return null;
}

export function ColorPicker({
  ref,
  className,
  style,
  label,
  meta,
  name,
  value: controlled,
  defaultValue,
  onValueChange: notify,
  presets,
  disabled,
  "aria-label": ariaLabel,
}: ColorPickerProps) {
  const { text, portal } = useI18n();
  const [value, onValueChange, attach] = useControlState(controlled, defaultValue ?? "#458588", notify, true);
  const mergedRef = useMergedRefs<HTMLDivElement>(attach, ref);
  const isDisabled = useDisabled(disabled);
  const [draft, setDraft] = React.useState(value);
  const id = React.useId();

  React.useEffect(() => {
    setDraft(value);
  }, [value]);

  const safeColor = normalizeHex(value) ?? "#458588";
  const rgb = hexToRgb(safeColor) ?? [0.27, 0.52, 0.53];
  const initialOklch = rgbToOklch(rgb);
  const [lch, setLch] = React.useState(initialOklch);

  React.useEffect(() => {
    const nextRgb = hexToRgb(safeColor);
    if (nextRgb) {
      const next = rgbToOklch(nextRgb);
      setLch((prev) => ({
        L: next.L,
        C: next.C,
        H: next.C < 0.002 ? prev.H : next.H,
      }));
    }
  }, [safeColor]);

  function commitOklch(next: { L: number; C: number; H: number }) {
    setLch(next);
    const hex = rgbToHex(oklchToRgb(next));
    setDraft(hex);
    onValueChange(hex);
  }

  const lPct = Math.round(lch.L * 100);
  const cVal = Number(lch.C.toFixed(3));
  const hDeg = Math.round(lch.H);
  const previewInk = contrastInk(rgb);

  return (
    <div
      ref={mergedRef}
      className={className ? `ut-color-picker ${className}` : "ut-color-picker"}
      style={style}
    >
      {(label || meta) && (
        <label className="ut-color-picker-label" htmlFor={id}>
          <span>{label}</span>
          {meta && (
            <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)", opacity: 0.8 }}>
              {meta}
            </span>
          )}
        </label>
      )}
      <div className="ut-color-picker-control">
        <BasePopover.Root>
          <BasePopover.Trigger
            type="button"
            disabled={isDisabled}
            className="ut-color-trigger-btn"
            style={{ background: safeColor }}
            aria-label={ariaLabel ?? (label ? text("pickerFor", label) : text("openPicker"))}
          />
          <BasePopover.Portal {...portal}>
            <BasePopover.Positioner sideOffset={6} style={overlayLayer}>
              <BasePopover.Popup className="ut-popover-content ut-oklch-panel">
                <div className="ut-oklch-preview" style={{ background: safeColor, color: previewInk }}>
                  <span>{safeColor.toUpperCase()}</span>
                  <span>
                    oklch({lPct}% {cVal.toFixed(2)} {hDeg}°)
                  </span>
                </div>

                <div className="ut-oklch-row">
                  <div className="ut-oklch-row-head">
                    <span>{text("lightness")} (L)</span>
                    <span className="ut-mono">{lPct}%</span>
                  </div>
                  <input
                    type="range"
                    disabled={isDisabled}
                    className="ut-oklch-slider"
                    min={0}
                    max={100}
                    step={1}
                    value={lPct}
                    aria-label={`OKLCH ${text("lightness")}`}
                    style={{
                      backgroundImage: `linear-gradient(to right in oklch, oklch(0% ${cVal} ${hDeg}), oklch(50% ${cVal} ${hDeg}), oklch(100% ${cVal} ${hDeg}))`,
                    }}
                    onChange={(e) => commitOklch({ ...lch, L: Number(e.target.value) / 100 })}
                  />
                </div>

                <div className="ut-oklch-row">
                  <div className="ut-oklch-row-head">
                    <span>{text("chroma")} (C)</span>
                    <span className="ut-mono">{cVal.toFixed(3)}</span>
                  </div>
                  <input
                    type="range"
                    disabled={isDisabled}
                    className="ut-oklch-slider"
                    min={0}
                    max={320}
                    step={2}
                    value={Math.round(lch.C * 1000)}
                    aria-label={`OKLCH ${text("chroma")}`}
                    style={{
                      backgroundImage: `linear-gradient(to right in oklch, oklch(${lPct}% 0 ${hDeg}), oklch(${lPct}% 0.32 ${hDeg}))`,
                    }}
                    onChange={(e) => commitOklch({ ...lch, C: Number(e.target.value) / 1000 })}
                  />
                </div>

                <div className="ut-oklch-row">
                  <div className="ut-oklch-row-head">
                    <span>{text("hue")} (H)</span>
                    <span className="ut-mono">{hDeg}°</span>
                  </div>
                  <input
                    type="range"
                    disabled={isDisabled}
                    className="ut-oklch-slider"
                    min={0}
                    max={360}
                    step={1}
                    value={hDeg}
                    aria-label={`OKLCH ${text("hue")}`}
                    style={{
                      backgroundImage: `linear-gradient(to right in oklch longer hue, oklch(${Math.max(25, Math.min(82, lPct))}% ${Math.max(0.12, cVal)} 0), oklch(${Math.max(25, Math.min(82, lPct))}% ${Math.max(0.12, cVal)} 360))`,
                    }}
                    onChange={(e) => commitOklch({ ...lch, H: Number(e.target.value) })}
                  />
                </div>

                {presets && presets.length > 0 && (
                  <div className="ut-color-presets" role="group" aria-label={text("presets")}>
                    {presets.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className="ut-color-chip"
                        disabled={isDisabled}
                        style={{ background: hex }}
                        aria-label={text("choose", hex)}
                        onClick={() => {
                          setDraft(hex);
                          onValueChange(hex);
                        }}
                      />
                    ))}
                  </div>
                )}
              </BasePopover.Popup>
            </BasePopover.Positioner>
          </BasePopover.Portal>
        </BasePopover.Root>

        <input
          id={id}
          type="text"
          disabled={isDisabled}
          className="ut-color-hex"
          dir="ltr"
          name={name}
          value={draft}
          spellCheck={false}
          aria-label={ariaLabel ?? (label ? `${label} hex` : text("hex"))}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            const valid = normalizeHex(raw);
            if (valid) onValueChange(valid);
          }}
          onBlur={() => setDraft(safeColor)}
        />
      </div>
      {presets && presets.length > 0 && (
        <div className="ut-color-presets" role="group" aria-label={text("quick")}>
          {presets.map((hex) => (
            <button
              key={hex}
              type="button"
              className="ut-color-chip"
              disabled={isDisabled}
              style={{ background: hex }}
              aria-label={text("choose", hex)}
              onClick={() => {
                setDraft(hex);
                onValueChange(hex);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export interface DividerProps {
  ref?: React.Ref<HTMLElement>;
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed" | "fade";
  label?: React.ReactNode;
  align?: "start" | "center" | "end";
  className?: string;
  style?: React.CSSProperties;
}

export function Divider({
  ref,
  orientation = "horizontal",
  variant = "solid",
  label,
  align = "center",
  className,
  style,
}: DividerProps) {
  if (label && orientation === "horizontal") {
    return (
      <div
        ref={ref as React.Ref<HTMLDivElement>}
        role="separator"
        aria-orientation="horizontal"
        className={className ? `ut-divider-labeled ${className}` : "ut-divider-labeled"}
        data-variant={variant === "solid" ? undefined : variant}
        data-align={align === "center" ? undefined : align}
        style={style}
      >
        <span>{label}</span>
      </div>
    );
  }

  if (orientation === "vertical") {
    return (
      <span
        ref={ref as React.Ref<HTMLSpanElement>}
        role="separator"
        aria-orientation="vertical"
        className={className ? `ut-divider ${className}` : "ut-divider"}
        data-orientation="vertical"
        data-variant={variant === "solid" ? undefined : variant}
        style={style}
      />
    );
  }

  return (
    <hr
      ref={ref as React.Ref<HTMLHRElement>}
      className={className ? `ut-divider ${className}` : "ut-divider"}
      data-variant={variant === "solid" ? undefined : variant}
      style={style}
    />
  );
}

export interface SizeMorphProps extends React.HTMLAttributes<HTMLSpanElement> {
  ref?: React.Ref<HTMLSpanElement>;
  axis?: AutoSizeAxis;
  children?: React.ReactNode;
}

/**
 * Smoothly animates width/height changes via ResizeObserver without text or border distortion.
 * Use for isolated floating pills, status indicators, popovers, or drawers — never inside
 * crowded toolbars where adjacent buttons would shift.
 */
export function SizeMorph({ ref, axis = "width", className, children, ...props }: SizeMorphProps) {
  const outerRef = useRef<HTMLSpanElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const mergedRef = useMergedRefs(outerRef, ref);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    return attachAutoSize(outer, inner, { axis });
  }, [axis]);

  return (
    <span ref={mergedRef} className={className ? `ut-size-morph ${className}` : "ut-size-morph"} {...props}>
      <span ref={innerRef} className="ut-size-morph-inner">
        {children}
      </span>
    </span>
  );
}

export interface SidebarContextValue {
  isCompact: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  toggle: () => void;
  closeMobile: () => void;
}

const SidebarContext = createContext<SidebarContextValue>({
  isCompact: false,
  open: true,
  setOpen: () => {},
  openMobile: false,
  setOpenMobile: () => {},
  toggle: () => {},
  closeMobile: () => {},
});

export function useSidebar(): SidebarContextValue {
  return useContext(SidebarContext);
}

export interface SidebarShellProps extends React.HTMLAttributes<HTMLDivElement> {
  ref?: React.Ref<HTMLDivElement>;
  /** Single source of sidebar content: rendered inline on desktop, inside a Left Modal Drawer below breakpoint. */
  sidebar: React.ReactNode;
  /** Accessible title used for the mobile modal Drawer and sidebar landmark. */
  sidebarTitle: string;
  /**
   * Scope for both breakpoint measurement and compact Drawer placement:
   * - `"viewport"` (default): full-page app shell; measures window width and opens a viewport Portal Drawer.
   * - `"container"`: embedded workspace/app-frame; measures the shell's own width via ResizeObserver and confines the Drawer inside the shell.
   */
  scope?: OverlayScope;
  /** Width threshold (px) below which the sidebar converts to a Modal Drawer. Default: 860. */
  breakpoint?: number;
  /** Desktop inline sidebar width (px or CSS length). Default: 264. */
  sidebarWidth?: number | string;
  defaultOpen?: boolean;
  children?: React.ReactNode;
}

/**
 * Permanent-to-Modal Responsive Sidebar Shell (Material 3 / shadcn Sidebar pattern).
 * Maintains separate desktop (`open`) and compact (`openMobile`) states so closing a
 * mobile drawer never collapses the desktop sidebar when resizing back up.
 */
export function SidebarShell({
  ref,
  sidebar,
  sidebarTitle,
  scope,
  breakpoint = 860,
  sidebarWidth = 264,
  defaultOpen = true,
  className,
  style,
  children,
  ...props
}: SidebarShellProps) {
  const { root } = useI18n();
  scope ??= root ? "container" : "viewport";
  const shellRef = useRef<HTMLDivElement>(null);
  const mergedShellRef = useMergedRefs(shellRef, ref);
  const [isCompact, setIsCompact] = React.useState(false);
  const [open, setOpen] = React.useState(defaultOpen);
  const [openMobile, setOpenMobile] = React.useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (scope === "container") {
      const el = shellRef.current;
      if (!el) return;
      const syncWidth = (width: number) => {
        const nextCompact = width > 0 && width <= breakpoint;
        setIsCompact(nextCompact);
        if (!nextCompact) setOpenMobile(false);
      };
      syncWidth(el.getBoundingClientRect().width);
      if (typeof ResizeObserver === "undefined") return;
      const ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width ?? el.getBoundingClientRect().width;
        syncWidth(w);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }

    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const sync = () => {
      setIsCompact(mq.matches);
      if (!mq.matches) setOpenMobile(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [breakpoint, scope]);

  const ctx = React.useMemo<SidebarContextValue>(
    () => ({
      isCompact,
      open,
      setOpen,
      openMobile,
      setOpenMobile,
      toggle: () => {
        if (isCompact) setOpenMobile((v) => !v);
        else setOpen((v) => !v);
      },
      closeMobile: () => {
        if (isCompact) setOpenMobile(false);
      },
    }),
    [isCompact, open, openMobile],
  );

  const widthCss = typeof sidebarWidth === "number" ? `${sidebarWidth}px` : sidebarWidth;

  return (
    <SidebarContext.Provider value={ctx}>
      <div
        ref={mergedShellRef}
        className={className ? `ut-sidebar-shell ${className}` : "ut-sidebar-shell"}
        data-sidebar={open ? "open" : "collapsed"}
        data-compact={isCompact ? "true" : undefined}
        data-scope={scope === "container" ? "container" : undefined}
        style={{ "--ut-sidebar-w": widthCss, ...style } as React.CSSProperties}
        {...props}
      >
        {!isCompact && open && (
          <aside className="ut-sidebar-pane" aria-label={sidebarTitle}>
            {sidebar}
          </aside>
        )}

        {isCompact && (
          <Drawer
            open={openMobile}
            onOpenChange={setOpenMobile}
            side="left"
            scope={scope}
            title={sidebarTitle}
          >
            <div
              data-sidebar-content=""
              style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
            >
              {sidebar}
            </div>
          </Drawer>
        )}

        {children}
      </div>
    </SidebarContext.Provider>
  );
}
