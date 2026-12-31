import { useI18n } from "./localization.js";
import { useRef, useState } from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { Icon } from "./icons/react.js";
import { useDisabled } from "./disabled.js";
import { useMergedRefs } from "./merge-refs.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import type { InputProps } from "./index.js";

export interface PasswordInputProps extends Omit<
  InputProps,
  "type" | "onCommit" | "data-agent-secret" | "data-agent-hidden" | "data-agent-confirm"
> {
  /** Names the reveal button for secrets other than passwords. */
  revealLabel?: string;
}

/** A password field with a reveal button. Submitting or resetting its form hides the value again. */
export function PasswordInput({
  ref,
  revealLabel,
  disabled,
  className,
  autoComplete = "current-password",
  ...props
}: PasswordInputProps) {
  const { text } = useI18n();
  const inactive = useDisabled(disabled);
  const input = useRef<HTMLInputElement>(null);
  const mergedInputRef = useMergedRefs(input, ref);
  const caret = useRef<[number | null, number | null] | null>(null);
  const [visible, setVisible] = useState(false);

  useIsomorphicLayoutEffect(() => {
    const range = caret.current;
    caret.current = null;
    // Changing the type moves the caret in some browsers.
    if (range) input.current?.setSelectionRange(...range);
  }, [visible]);

  useIsomorphicLayoutEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const hide = () => setVisible(false);
    form.addEventListener("submit", hide);
    form.addEventListener("reset", hide);
    return () => {
      form.removeEventListener("submit", hide);
      form.removeEventListener("reset", hide);
    };
  }, []);

  return (
    <div className="ut-input-group">
      <BaseInput
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        {...props}
        ref={mergedInputRef}
        className={className}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        disabled={inactive}
        data-agent-secret=""
      />
      <button
        type="button"
        className="ut-icon-btn"
        data-variant="ghost"
        aria-label={revealLabel ?? text("showPassword")}
        aria-pressed={visible}
        disabled={inactive}
        onMouseDown={(event) => {
          // Keep the caret and the on-screen keyboard while the value is being typed.
          if (input.current?.matches(":focus")) event.preventDefault();
        }}
        onClick={() => {
          const field = input.current;
          if (!field) return;
          caret.current = field.matches(":focus") ? [field.selectionStart, field.selectionEnd] : null;
          setVisible((shown) => !shown);
        }}
      >
        <Icon name={visible ? "eye-slash" : "eye"} size="sm" />
      </button>
    </div>
  );
}
