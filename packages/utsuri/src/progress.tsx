import { useI18n } from "./localization.js";
import { Progress as BaseProgress } from "@base-ui/react/progress";

export function renderFill({ style, ...props }: React.ComponentPropsWithRef<"div">) {
  const { width, ...rest } = style ?? {};
  return <div {...props} style={{ ...rest, "--ut-fill": width } as React.CSSProperties} />;
}

export interface ProgressProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  value: number;
  max?: number;
}

export function Progress({ ref, className, style, label, value, max = 100 }: ProgressProps) {
  const { locale } = useI18n();
  return (
    <BaseProgress.Root
      ref={ref}
      aria-label={label}
      locale={locale}
      className={className ? `ut-progress ${className}` : "ut-progress"}
      style={style}
      value={value}
      max={max}
    >
      <div className="ut-progress-head">
        <BaseProgress.Label>{label}</BaseProgress.Label>
        <BaseProgress.Value className="ut-mono ut-muted" />
      </div>
      <BaseProgress.Track className="ut-progress-track">
        <BaseProgress.Indicator render={renderFill} className="ut-progress-indicator" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
