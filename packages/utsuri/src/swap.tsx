import { useState, type CSSProperties, type ReactNode, type Ref } from "react";

type Key = string | number | boolean;

type Labels = Record<string, string>;
type LabelKey<L extends Labels> =
  | (keyof L & (string | number))
  | ("true" | "false" extends keyof L ? boolean : never);

export type SwapProps<L extends Labels = Labels> = {
  ref?: Ref<HTMLSpanElement>;
  className?: string;
  style?: CSSProperties;
} & (
  | { stateKey: LabelKey<NoInfer<L>>; labels: L; children?: never; reserve?: never }
  | { stateKey?: Key; children: ReactNode; reserve?: readonly string[]; labels?: never }
);

export function useReplacement(value: Key | undefined) {
  const [initial, setInitial] = useState<Key | null | undefined>(value);
  if (initial !== null && !Object.is(initial, value)) setInitial(null);
  return initial === null;
}

export function ActionLabel({ children }: { children: ReactNode }) {
  const label = typeof children === "string" ? children : undefined;
  const changed = useReplacement(label);
  return changed && label !== undefined ? (
    <span className="ut-swap-enter" key={label}>
      {label}
    </span>
  ) : (
    children
  );
}

export function Swap<const L extends Labels>({
  ref,
  stateKey,
  labels,
  children,
  reserve,
  className,
  style,
}: SwapProps<L>) {
  const key = String(stateKey);
  const choices: Record<string, string> | undefined = labels;
  if (choices && (!Object.hasOwn(choices, key) || typeof choices[key] !== "string")) {
    throw new Error("Swap requires a label for the current state.");
  }
  const content = choices ? choices[key] : children;
  const identity = typeof content === "string" ? content : stateKey;
  const changed = useReplacement(identity);
  const samples = choices ? Object.values(choices) : reserve;
  const animated = stateKey !== undefined;
  const base = animated ? "ut-swap" : "ut-stable-text";
  return (
    <span ref={ref} className={className ? base + " " + className : base} style={style}>
      {samples?.map((text, index) => (
        <span
          key={index}
          className={animated ? "ut-swap-item ut-swap-ghost" : undefined}
          inert
          aria-hidden="true"
          data-sample={text}
        />
      ))}
      <span
        key={animated ? typeof identity + "-" + String(identity) : "current"}
        className={animated ? (changed ? "ut-swap-item ut-swap-enter" : "ut-swap-item") : undefined}
      >
        {content}
      </span>
    </span>
  );
}
