import { useCallback, useState } from "react";
import { useFormReset } from "./form-reset.js";

export type ValueProps<T> =
  | { value: T; onValueChange: (value: T) => void; defaultValue?: never }
  | { value?: undefined; defaultValue?: T; onValueChange?: (value: T) => void };

export type CheckedProps =
  | { checked: boolean; onCheckedChange: (checked: boolean) => void; defaultChecked?: never }
  | { checked?: undefined; defaultChecked?: boolean; onCheckedChange?: (checked: boolean) => void };

export function useControlState<T extends string | number | boolean | null>(
  controlled: T | undefined,
  initial: T,
  notify?: (next: T) => void,
  resetWithForm = false,
) {
  const [local, setLocal] = useState(initial);
  const root = useFormReset<HTMLElement>(
    resetWithForm && controlled === undefined ? () => setLocal(initial) : undefined,
  );
  const attach = useCallback(
    (element: HTMLElement | null) => {
      root.current = element;
    },
    [root],
  );
  function change(next: T) {
    if (controlled === undefined) setLocal(next);
    notify?.(next);
  }
  return [controlled ?? local, change, attach] as const;
}
