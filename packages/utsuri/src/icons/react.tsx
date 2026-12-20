import React from "react";
import { useReplacement } from "../swap.js";
import {
  getIconInnerSvg,
  iconWeight,
  iconPixels,
  type IconName,
  type IconSize,
  type IconWeight,
} from "./index.js";

export type { IconName, IconSize, IconWeight };

export function IndicatorSlot({ children }: { children: React.ReactNode }) {
  return (
    <span className="ut-indicator-slot" aria-hidden="true">
      {children}
    </span>
  );
}

export const IconSelection = React.createContext(false);

export function isPressed(value: React.AriaAttributes["aria-pressed"]) {
  return value === true || value === "true";
}

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "children"> {
  name: IconName;
  weight?: IconWeight;
  selected?: boolean;
  size?: IconSize | number;
  label?: string;
}

export function Icon({ name, weight, selected, size = "md", label, className, style, ...rest }: IconProps) {
  const inherited = React.useContext(IconSelection);
  const resolved = iconWeight(name, selected ?? inherited, weight);
  const inner = getIconInnerSvg(name, resolved);
  const changed = useReplacement(name);
  const cls = className ? `ut-icon ${className}` : "ut-icon";
  const numericSize = iconPixels(size);

  return (
    <svg
      className={cls}
      data-size={typeof size === "string" ? size : undefined}
      width={numericSize}
      height={numericSize}
      style={
        numericSize === undefined
          ? style
          : ({ "--ut-icon-size": `${numericSize}px`, ...style } as React.CSSProperties)
      }
      viewBox="0 0 256 256"
      fill="currentColor"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    >
      <g key={name} data-replaced={changed || undefined} dangerouslySetInnerHTML={{ __html: inner }} />
    </svg>
  );
}
