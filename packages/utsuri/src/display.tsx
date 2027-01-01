import { reorderRef } from "./optics/flip.js";
import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import { useCallback, useImperativeHandle, useRef, type ComponentPropsWithRef } from "react";

type Tone = "accent" | "success" | "warning" | "danger";
type SpanProps = ComponentPropsWithRef<"span">;
type LayoutProps = ComponentPropsWithRef<"div">;

function classes(base: string, extra?: string) {
  return extra ? `${base} ${extra}` : base;
}

export function Badge({ tone, className, ...props }: SpanProps & { tone?: Tone }) {
  return <span {...props} className={classes("ut-badge", className)} data-tone={tone} />;
}

export function Tag({ tone, className, ...props }: SpanProps & { tone?: "accent" }) {
  return <span {...props} className={classes("ut-tag", className)} data-tone={tone} />;
}

export function Avatar({
  src,
  alt,
  children,
  tone,
  size,
  shape,
  className,
  ...props
}: SpanProps & {
  tone?: Tone;
  src?: string;
  alt?: string;
  size?: "sm" | "md" | "lg";
  shape?: "circle" | "square";
}) {
  return (
    <BaseAvatar.Root
      {...props}
      className={classes("ut-avatar", className)}
      data-tone={tone}
      data-size={size}
      data-shape={shape}
    >
      {src ? (
        <>
          <BaseAvatar.Image src={src} alt={alt ?? ""} />
          <BaseAvatar.Fallback>{children}</BaseAvatar.Fallback>
        </>
      ) : (
        children
      )}
    </BaseAvatar.Root>
  );
}

export function Timeline({ className, ref, ...props }: ComponentPropsWithRef<"ol">) {
  const list = useRef<HTMLOListElement>(null);
  useImperativeHandle(ref, () => list.current!, []);
  const bind = useCallback((node: HTMLOListElement | null) => {
    list.current = node;
    return reorderRef(node);
  }, []);
  return <ol {...props} ref={bind} className={classes("ut-timeline", className)} />;
}

export function TimelineItem({ className, ...props }: ComponentPropsWithRef<"li">) {
  return <li {...props} className={classes("ut-timeline-item", className)} />;
}

export function Skeleton({
  className,
  children,
  loading = true,
  ...props
}: SpanProps & { loading?: boolean }) {
  return (
    <span
      {...props}
      aria-hidden={loading || undefined}
      inert={loading}
      className={loading ? classes("ut-skeleton", className) : className}
    >
      {children != null && <span style={{ visibility: loading ? "hidden" : undefined }}>{children}</span>}
    </span>
  );
}

export function Callout({
  tone,
  className,
  ...props
}: LayoutProps & { tone?: "accent" | "success" | "danger" }) {
  return <div {...props} className={classes("ut-callout", className)} data-tone={tone} />;
}

export interface EmptyStateProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({ ref, className, style, title, description, action }: EmptyStateProps) {
  return (
    <div ref={ref} className={classes("ut-empty-state", className)} style={style}>
      <strong>{title}</strong>
      {description && <div className="ut-muted">{description}</div>}
      {action}
    </div>
  );
}
