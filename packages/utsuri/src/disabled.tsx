import { createContext, useContext, type ReactNode } from "react";

export const DisabledContext = createContext<boolean>(false);

/**
 * Ant Design-inspired cascading disabled context.
 * Explicit local `disabled` prop always overrides inherited context (`local ?? inherited`).
 */
export function useDisabled(localDisabled?: boolean): boolean {
  const inherited = useContext(DisabledContext);
  return localDisabled ?? inherited;
}

export function DisabledProvider({
  disabled = false,
  children,
}: {
  disabled?: boolean;
  children?: ReactNode;
}) {
  return <DisabledContext.Provider value={disabled}>{children}</DisabledContext.Provider>;
}
