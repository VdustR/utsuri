import { useI18n } from "./localization.js";
import { Link } from "./link.js";
import { guardSuggestionKey } from "./input-intelligence.js";
import { useScrollContinuity } from "./continuity.js";
import { glideRef } from "./optics/flip.js";
import { renderFill } from "./progress.js";
import { Swap } from "./swap.js";
import { useId, type ReactNode, type CSSProperties, type Ref } from "react";
import { Autocomplete as Auto } from "@base-ui/react/autocomplete";
import { Checkbox as Check } from "@base-ui/react/checkbox";
import { CheckboxGroup as Checks } from "@base-ui/react/checkbox-group";
import { Collapsible as Disclosure } from "@base-ui/react/collapsible";
import { Field as BaseField } from "@base-ui/react/field";
import { Meter as Gauge } from "@base-ui/react/meter";
import { NavigationMenu as Nav } from "@base-ui/react/navigation-menu";
import { NumberField as Numeric } from "@base-ui/react/number-field";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { OTPField as OTP } from "@base-ui/react/otp-field";
import { PreviewCard as Preview } from "@base-ui/react/preview-card";
import { ScrollArea as Scroll } from "@base-ui/react/scroll-area";
import { Toggle as BaseToggle } from "@base-ui/react/toggle";
import { ToggleGroup as Toggles } from "@base-ui/react/toggle-group";
import { Toolbar as Tools } from "@base-ui/react/toolbar";
import { ActionLabel } from "./swap.js";
import { Icon, IconSelection, isPressed, type IconName } from "./icons/react.js";
import { useDisabled } from "./disabled.js";

const layer = { zIndex: "var(--ut-z-overlay)" };
type Labeled = { label: string; disabled?: boolean };
type Choice = { value: string; label: string; disabled?: boolean };

export type AutocompleteProps = Labeled & {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  items: readonly string[];
  name?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  emptyText?: string;
};

export function Autocomplete({
  ref,
  className,
  style,
  label,
  items,
  placeholder,
  emptyText,
  disabled,
  ...props
}: AutocompleteProps) {
  const { text, portal, locale } = useI18n();
  emptyText ??= text("noSuggestions");
  const id = useId();
  return (
    <Auto.Root locale={locale} {...props} items={items} disabled={useDisabled(disabled)}>
      <div ref={ref} className={className ? `ut-field ${className}` : "ut-field"} style={style}>
        <label htmlFor={id} className="ut-field-label">
          {label}
        </label>
        <Auto.Input onKeyDown={guardSuggestionKey} id={id} className="ut-input" placeholder={placeholder} />
      </div>
      <Auto.Portal {...portal}>
        <Auto.Positioner style={layer} sideOffset={6} align="start">
          <Auto.Popup className="ut-select-content" data-scroll-boundary="contain">
            <Auto.List ref={glideRef} className="ut-select-list">
              {(value: string) => (
                <Auto.Item className="ut-select-item" key={value} value={value}>
                  {value}
                </Auto.Item>
              )}
            </Auto.List>
            <Auto.Empty className="ut-select-empty">{emptyText}</Auto.Empty>
          </Auto.Popup>
        </Auto.Positioner>
      </Auto.Portal>
    </Auto.Root>
  );
}

export type FieldProps = Labeled &
  Pick<BaseField.Root.Props, "name" | "validate" | "validationMode" | "invalid"> & {
    ref?: Ref<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
    children: ReactNode;
    description?: ReactNode;
    error?: ReactNode;
    reserveErrorSpace?: boolean;
  };

export function Field({
  ref,
  className,
  style,
  label,
  description,
  children,
  error,
  reserveErrorSpace = false,
  disabled,
  ...props
}: FieldProps) {
  return (
    <BaseField.Root
      ref={ref}
      {...props}
      disabled={useDisabled(disabled)}
      className={className ? `ut-field ${className}` : "ut-field"}
      style={style}
    >
      <BaseField.Label className="ut-field-label">{label}</BaseField.Label>
      {children}
      {description && <BaseField.Description className="ut-field-hint">{description}</BaseField.Description>}
      {reserveErrorSpace ? (
        <span className="ut-feedback" role="status">
          <Swap className="ut-field-error" reserve={typeof error === "string" ? [error] : []}>
            <BaseField.Error match={props.invalid || undefined}>{error}</BaseField.Error>
          </Swap>
        </span>
      ) : (
        <BaseField.Error
          className="ut-feedback ut-field-error"
          role="status"
          match={props.invalid || undefined}
        >
          {error}
        </BaseField.Error>
      )}
    </BaseField.Root>
  );
}

export type NumberFieldProps = Labeled &
  Pick<
    Numeric.Root.Props,
    | "name"
    | "value"
    | "defaultValue"
    | "min"
    | "max"
    | "step"
    | "format"
    | "locale"
    | "required"
    | "readOnly"
    | "onValueChange"
    | "onValueCommitted"
  > & {
    ref?: Ref<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
  };

export function NumberField({ ref, className, style, label, disabled, ...props }: NumberFieldProps) {
  const { text, locale } = useI18n();
  const id = useId();
  return (
    <Numeric.Root
      ref={ref}
      locale={locale}
      {...props}
      id={id}
      disabled={useDisabled(disabled)}
      className={className ? `ut-field ${className}` : "ut-field"}
      style={style}
    >
      <label htmlFor={id} className="ut-field-label">
        {label}
      </label>
      <Numeric.Group className="ut-stepper">
        <Numeric.Decrement className="ut-btn" aria-label={text("decrease", label)}>
          −
        </Numeric.Decrement>
        <Numeric.Input className="ut-input" aria-roledescription={text("numberField")} />
        <Numeric.Increment className="ut-btn" aria-label={text("increase", label)}>
          +
        </Numeric.Increment>
      </Numeric.Group>
    </Numeric.Root>
  );
}

export type OTPFieldProps = Labeled &
  Pick<
    OTP.Root.Props,
    | "autoComplete"
    | "name"
    | "value"
    | "defaultValue"
    | "validationType"
    | "required"
    | "readOnly"
    | "onValueChange"
    | "onValueComplete"
  > & {
    ref?: Ref<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
    length?: number;
    description?: ReactNode;
    error?: string;
    reserveErrorSpace?: boolean;
  };

export function OTPField({
  ref,
  className,
  style,
  label,
  length = 6,
  disabled,
  description,
  error,
  reserveErrorSpace = false,
  ...props
}: OTPFieldProps) {
  const { text } = useI18n();
  const id = useId();
  const labelId = useId();
  const firstId = useId();
  const cellName = (position: number) => `${label}, ${text("of", position, length)}`;
  const inactive = useDisabled(disabled);
  if (!Number.isSafeInteger(length) || length < 1) throw new RangeError("Expected a positive code length.");
  return (
    <BaseField.Root
      ref={ref}
      className={className ? `ut-field ${className}` : "ut-field"}
      style={style}
      invalid={Boolean(error)}
      disabled={inactive}
    >
      <label htmlFor={id} id={labelId} className="ut-field-label">
        {label}
      </label>
      {length > 1 && (
        <span hidden id={firstId}>
          {cellName(1)}
        </span>
      )}
      <DirectionProvider direction="ltr">
        <OTP.Root
          {...props}
          dir="ltr"
          aria-labelledby={labelId}
          className="ut-otp"
          id={id}
          length={length}
          disabled={inactive}
          data-agent-secret=""
        >
          {Array.from({ length }, (_, i) => (
            <OTP.Input
              key={i}
              className="ut-input"
              data-agent-secret=""
              aria-labelledby={i === 0 && length > 1 ? firstId : undefined}
              aria-label={i ? cellName(i + 1) : undefined}
            />
          ))}
        </OTP.Root>
      </DirectionProvider>
      {description && <BaseField.Description className="ut-field-hint">{description}</BaseField.Description>}
      {(reserveErrorSpace || Boolean(error)) && (
        <span className="ut-feedback ut-field-error" role="status">
          {error && <BaseField.Error match>{error}</BaseField.Error>}
        </span>
      )}
    </BaseField.Root>
  );
}

export type CheckboxGroupProps = Labeled &
  Pick<Checks.Props, "value" | "defaultValue" | "onValueChange"> & {
    ref?: Ref<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
    name?: string;
    options: readonly Choice[];
  };

export function CheckboxGroup({
  ref,
  className,
  style,
  label,
  name,
  options,
  disabled,
  ...props
}: CheckboxGroupProps) {
  const id = useId();
  return (
    <Checks
      ref={ref}
      {...props}
      aria-labelledby={id}
      className={className ? `ut-field ${className}` : "ut-field"}
      style={style}
      disabled={useDisabled(disabled)}
    >
      <span className="ut-field-label" id={id}>
        {label}
      </span>
      {options.map((item) => (
        <label key={item.value} className="ut-checkbox-row">
          <Check.Root
            aria-label={item.label}
            name={name}
            value={item.value}
            disabled={item.disabled}
            className="ut-checkbox"
          >
            <Check.Indicator className="ut-checkbox-indicator">
              <Icon name="check" size="sm" weight="bold" />
            </Check.Indicator>
          </Check.Root>
          {item.label}
        </label>
      ))}
    </Checks>
  );
}

export type CollapsibleProps = Pick<
  Disclosure.Root.Props,
  "open" | "defaultOpen" | "onOpenChange" | "disabled"
> & {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  keepMounted?: boolean;
  trigger: ReactNode;
  children: ReactNode;
};

export function Collapsible({
  ref,
  className,
  style,
  keepMounted,
  trigger,
  children,
  disabled,
  ...props
}: CollapsibleProps) {
  return (
    <Disclosure.Root
      ref={ref}
      className={className}
      style={style}
      {...props}
      disabled={useDisabled(disabled)}
    >
      <Disclosure.Trigger className="ut-btn" data-variant="ghost">
        {trigger}
        <Icon name="caret-down" size="sm" />
      </Disclosure.Trigger>
      <Disclosure.Panel keepMounted={keepMounted} className="ut-disclosure">
        {children}
      </Disclosure.Panel>
    </Disclosure.Root>
  );
}

export type ToggleProps = Pick<
  BaseToggle.Props,
  "pressed" | "defaultPressed" | "onPressedChange" | "disabled" | "value" | "aria-label" | "children"
> & {
  ref?: Ref<HTMLButtonElement>;
  className?: string;
  style?: CSSProperties;
  variant?: "default" | "reaction";
};
export function Toggle({ ref, className, style, disabled, variant, ...props }: ToggleProps) {
  const baseClass = variant === "reaction" ? "ut-reaction" : "ut-btn";
  return (
    <BaseToggle
      ref={ref}
      {...props}
      disabled={useDisabled(disabled)}
      className={className ? `${baseClass} ${className}` : baseClass}
      style={style}
      render={({ children, ...button }, state) => (
        <button {...button}>
          <IconSelection value={state.pressed}>
            <ActionLabel>{children}</ActionLabel>
          </IconSelection>
        </button>
      )}
    />
  );
}

export type ToggleGroupProps = Labeled &
  Pick<Toggles.Props, "multiple" | "value" | "defaultValue" | "onValueChange"> & {
    ref?: Ref<HTMLDivElement>;
    className?: string;
    style?: CSSProperties;
    options: readonly (Choice & { icon?: IconName })[];
  };

export function ToggleGroup({ ref, className, style, label, options, disabled, ...props }: ToggleGroupProps) {
  return (
    <Toggles
      ref={ref}
      {...props}
      aria-label={label}
      className={className ? `ut-control-row ${className}` : "ut-control-row"}
      style={style}
      disabled={useDisabled(disabled)}
    >
      {options.map((item) => (
        <Toggle key={item.value} value={item.value} disabled={item.disabled}>
          {item.icon && <Icon name={item.icon} size="sm" />}
          {item.label}
        </Toggle>
      ))}
    </Toggles>
  );
}

export type ToolbarProps = Labeled & {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};
export function Toolbar({ ref, className, style, label, disabled, children }: ToolbarProps) {
  return (
    <Tools.Root
      ref={ref}
      className={className ? `ut-control-row ${className}` : "ut-control-row"}
      style={style}
      aria-label={label}
      disabled={useDisabled(disabled)}
    >
      {children}
    </Tools.Root>
  );
}

export type ToolbarButtonProps = Pick<
  Tools.Button.Props,
  "children" | "disabled" | "onClick" | "aria-label" | "aria-pressed"
> & {
  ref?: Ref<HTMLButtonElement>;
  className?: string;
  style?: CSSProperties;
};
export function ToolbarButton({ ref, className, style, disabled, ...props }: ToolbarButtonProps) {
  return (
    <Tools.Button
      ref={ref}
      {...props}
      disabled={useDisabled(disabled)}
      className={className ? `ut-btn ${className}` : "ut-btn"}
      style={style}
    >
      <IconSelection value={isPressed(props["aria-pressed"])}>
        <ActionLabel>{props.children}</ActionLabel>
      </IconSelection>
    </Tools.Button>
  );
}

export interface MeterProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  label: string;
  value: number;
  min?: number;
  max?: number;
}
export function Meter({ ref, className, style, label, value, min = 0, max = 100 }: MeterProps) {
  const { locale } = useI18n();
  return (
    <Gauge.Root
      ref={ref}
      aria-label={label}
      locale={locale}
      className={className ? `ut-progress ${className}` : "ut-progress"}
      style={style}
      value={value}
      min={min}
      max={max}
    >
      <div className="ut-progress-head">
        <Gauge.Label>{label}</Gauge.Label>
        <Gauge.Value className="ut-mono" />
      </div>
      <Gauge.Track className="ut-progress-track">
        <Gauge.Indicator render={renderFill} className="ut-progress-indicator" />
      </Gauge.Track>
    </Gauge.Root>
  );
}

export interface ScrollAreaProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  boundary?: "auto" | "contain";
  positionKey?: string | number;
  followEnd?: boolean;
  label: string;
  children: ReactNode;
  height?: CSSProperties["height"];
  width?: CSSProperties["width"];
}
export function ScrollArea({
  ref,
  className,
  style,
  boundary,
  label,
  children,
  height = "14rem",
  width = "100%",
  positionKey,
  followEnd,
}: ScrollAreaProps) {
  const { viewportRef } = useScrollContinuity(positionKey ?? "", followEnd);
  return (
    <Scroll.Root
      ref={ref}
      className={className ? `ut-scroll-area ${className}` : "ut-scroll-area"}
      style={{ height, width, ...style }}
    >
      <Scroll.Viewport
        data-scroll-boundary={boundary}
        ref={positionKey != null || followEnd ? viewportRef : undefined}
        className="ut-scroll-viewport"
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        <Scroll.Content className="ut-scroll-content">{children}</Scroll.Content>
      </Scroll.Viewport>
      {(["vertical", "horizontal"] as const).map((orientation) => (
        <Scroll.Scrollbar key={orientation} orientation={orientation} className="ut-scroll-track">
          <Scroll.Thumb className="ut-scroll-thumb" />
        </Scroll.Scrollbar>
      ))}
      <Scroll.Corner />
    </Scroll.Root>
  );
}

export interface PreviewCardProps {
  href: string;
  disabled?: boolean;
  trigger: ReactNode;
  children: ReactNode;
}
export function PreviewCard({ href, trigger, children, disabled }: PreviewCardProps) {
  const { portal } = useI18n();
  if (useDisabled(disabled))
    return (
      <Link disabled href={href}>
        {trigger}
      </Link>
    );
  return (
    <Preview.Root>
      <Preview.Trigger href={href} className="ut-preview-trigger">
        {trigger}
      </Preview.Trigger>
      <Preview.Portal {...portal}>
        <Preview.Positioner style={layer} sideOffset={8}>
          <Preview.Popup className="ut-popover-content">
            <div className="ut-scroll-body">{children}</div>
          </Preview.Popup>
        </Preview.Positioner>
      </Preview.Portal>
    </Preview.Root>
  );
}

export interface NavigationMenuProps {
  ref?: Ref<HTMLElement>;
  className?: string;
  style?: CSSProperties;
  label: string;
  items: readonly {
    label: string;
    links: readonly { label: string; href: string; current?: boolean; disabled?: boolean }[];
  }[];
}
export function NavigationMenu({ ref, className, style, label, items }: NavigationMenuProps) {
  const { portal } = useI18n();
  const disabled = useDisabled();
  return (
    <Nav.Root ref={ref} className={className} style={style} aria-label={label}>
      <Nav.List className="ut-control-row">
        {items.map((item) => (
          <Nav.Item key={item.label}>
            <Nav.Trigger className="ut-btn" data-variant="ghost" disabled={disabled}>
              {item.label}
              <Icon name="caret-down" size="sm" />
            </Nav.Trigger>
            <Nav.Content ref={glideRef} className="ut-nav-list">
              {item.links.map((link) =>
                link.disabled ? (
                  <Link
                    key={link.href}
                    href={link.href}
                    disabled
                    aria-current={link.current ? "page" : undefined}
                    className="ut-nav-link"
                  >
                    {link.label}
                  </Link>
                ) : (
                  <Nav.Link key={link.href} href={link.href} active={link.current} className="ut-nav-link">
                    {link.label}
                  </Nav.Link>
                ),
              )}
            </Nav.Content>
          </Nav.Item>
        ))}
      </Nav.List>
      <Nav.Portal {...portal}>
        <Nav.Positioner style={layer} sideOffset={6}>
          <Nav.Popup ref={glideRef} className="ut-menu-content" data-scroll-boundary="contain">
            <Nav.Viewport />
          </Nav.Popup>
        </Nav.Positioner>
      </Nav.Portal>
    </Nav.Root>
  );
}
