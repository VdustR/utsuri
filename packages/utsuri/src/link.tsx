import type { ComponentPropsWithoutRef } from "react";
import { useDisabled } from "./disabled.js";

export interface LinkProps extends Omit<ComponentPropsWithoutRef<"a">, "aria-disabled"> {
  href: string;
  disabled?: boolean;
}

export function Link({ disabled, className, children, ...props }: LinkProps) {
  const classes = className ? `ut-link ${className}` : "ut-link";
  if (useDisabled(disabled)) {
    return (
      <span
        role="link"
        aria-disabled="true"
        aria-current={props["aria-current"]}
        className={classes}
        id={props.id}
        style={props.style}
        aria-label={props["aria-label"]}
        aria-labelledby={props["aria-labelledby"]}
        aria-describedby={props["aria-describedby"]}
        title={props.title}
        lang={props.lang}
        dir={props.dir}
      >
        {children}
      </span>
    );
  }
  return (
    <a {...props} className={classes}>
      {children}
    </a>
  );
}
