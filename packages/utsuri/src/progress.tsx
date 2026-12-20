import { useI18n } from "./localization.js";
import { Progress as BaseProgress } from "@base-ui/react/progress";

export interface ProgressProps {
  label: string;
  value: number;
  max?: number;
}

export function Progress({ label, value, max = 100 }: ProgressProps) {
  const { locale } = useI18n();
  const pct = `${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%`;
  return (
    <BaseProgress.Root
      aria-label={label}
      locale={locale}
      className="ut-progress"
      value={value}
      max={max}
      style={{ "--progress-percent": pct } as React.CSSProperties}
    >
      <div className="ut-progress-head">
        <BaseProgress.Label>{label}</BaseProgress.Label>
        <BaseProgress.Value className="ut-mono ut-muted" />
      </div>
      <BaseProgress.Track className="ut-progress-track">
        <BaseProgress.Indicator className="ut-progress-indicator" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
