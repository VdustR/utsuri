import type { ComponentPropsWithRef, Ref } from "react";
import { useDisabled } from "./disabled.js";

export interface LinkProps extends Omit<ComponentPropsWithRef<"a">, "aria-disabled"> {
  href: string;
  disabled?: boolean;
}

export function Link({ ref, disabled, className, children, ...props }: LinkProps) {
  const classes = className ? `ut-link ${className}` : "ut-link";
  if (useDisabled(disabled)) {
    return (
      <span
        ref={ref as Ref<HTMLSpanElement> | undefined}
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
    <a ref={ref} {...props} className={classes}>
      {children}
    </a>
  );
}
