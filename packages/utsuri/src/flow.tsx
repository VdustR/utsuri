import { useI18n } from "./localization.js";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { Icon } from "./icons/react.js";
import { useMergedRefs } from "./merge-refs.js";
import { attachAutoSize } from "./optics/index.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export interface FlowViewProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  /** Identifies the current step. A new key plays the transition and moves focus. */
  viewKey: string;
  /** Names the step on screen and in the accessibility tree. */
  title: string;
  description?: ReactNode;
  /** Distance from the first step. A lower number than the previous step travels back. */
  depth?: number;
  headingLevel?: 1 | 2 | 3;
  /** Shows a Back button above the title. */
  onBack?: () => void;
  children?: ReactNode;
}

type Content = Pick<FlowViewProps, "title" | "description" | "onBack" | "headingLevel" | "children">;
type Direction = "forward" | "back" | "same";
type Flow = { key: string; depth: number; from?: string; direction?: Direction; views: readonly string[] };

const FOCUSABLE =
  "a[href], button:not(:disabled), input:not(:disabled, [type=hidden], [aria-hidden=true]), select:not(:disabled), textarea:not(:disabled), [tabindex]";

function advance(flow: Flow, key: string, depth: number): Flow {
  return {
    key,
    depth,
    from: flow.key,
    direction: depth > flow.depth ? "forward" : depth < flow.depth ? "back" : "same",
    // A view that returns before it has left keeps its place. Moving the node would restart its transition.
    views: flow.views.includes(key) ? flow.views : [...flow.views, key],
  };
}

function findEntry(view: HTMLElement, { from = "", direction }: Flow) {
  const marked =
    (direction === "back" && view.querySelector(`[data-flow-return~="${CSS.escape(from)}"]`)) ||
    view.querySelector("[data-flow-focus]");
  if (!marked) return null;
  return marked.matches(FOCUSABLE) ? (marked as HTMLElement) : marked.querySelector<HTMLElement>(FOCUSABLE);
}

function View({ content, leaving, onLeft }: { content: Content; leaving: boolean; onLeft: () => void }) {
  const { text } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState<Content>(content);
  const left = useRef(onLeft);
  const titleId = useId();
  const descriptionId = useId();
  if (
    !leaving &&
    (snapshot.title !== content.title ||
      snapshot.description !== content.description ||
      snapshot.onBack !== content.onBack ||
      snapshot.headingLevel !== content.headingLevel ||
      snapshot.children !== content.children)
  ) {
    setSnapshot(content);
  }
  const { title, description, onBack, headingLevel = 2, children } = leaving ? snapshot : content;
  const Heading = `h${headingLevel}` as const;

  useIsomorphicLayoutEffect(() => {
    left.current = onLeft;
  });

  useIsomorphicLayoutEffect(() => {
    if (!leaving) return;
    let active = true;
    const settle = async () => {
      // A change of direction replaces the running transitions, so check again after each batch.
      for (;;) {
        const running = ref.current?.getAnimations() ?? [];
        if (!running.length) break;
        await Promise.allSettled(running.map((animation) => animation.finished));
        if (!active) return;
      }
      if (active) left.current();
    };
    void settle();
    return () => {
      active = false;
    };
  }, [leaving]);

  return (
    <div
      ref={ref}
      className="ut-flow-view"
      role="group"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      aria-hidden={leaving || undefined}
      inert={leaving}
      data-leaving={leaving ? "" : undefined}
    >
      <div className="ut-flow-heading">
        {onBack && (
          <BaseButton className="ut-btn ut-flow-back" data-variant="ghost" onClick={onBack}>
            <Icon name="arrow-left" size="sm" />
            {text("back")}
          </BaseButton>
        )}
        <Heading id={titleId} className="ut-flow-title" tabIndex={-1}>
          {title}
        </Heading>
        {description && (
          <div id={descriptionId} className="ut-description">
            {description}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * Shows one step of a task at a time. The outgoing step stays inert while it leaves, and a quick
 * return reverses it from its current position. Keep drafts above this component because a step
 * unmounts after it leaves.
 */
export function FlowView({ ref, className, style, viewKey, depth = 0, ...content }: FlowViewProps) {
  const root = useRef<HTMLDivElement>(null);
  const mergedRootRef = useMergedRefs(root, ref);
  const track = useRef<HTMLDivElement>(null);
  const [stored, setFlow] = useState<Flow>({ key: viewKey, depth, views: [viewKey] });
  let flow = stored;
  if (flow.key !== viewKey) flow = advance(flow, viewKey, depth);
  else if (flow.depth !== depth) flow = { ...flow, depth };
  if (flow !== stored) setFlow(flow);

  useEffect(() => attachAutoSize(root.current!, track.current!, { axis: "height" }), []);

  useIsomorphicLayoutEffect(() => {
    const host = root.current!;
    if (!flow.direction) return;
    const page = host.ownerDocument;
    const focused = (host.getRootNode() as Document | ShadowRoot).activeElement;
    // Focus follows the step only when the step owned it, or when removing a control dropped it.
    if (!host.contains(focused) && page.activeElement && page.activeElement !== page.body) return;
    const view = track.current!.querySelector<HTMLElement>(":scope > :not([data-leaving])")!;
    const title = view.querySelector<HTMLElement>(".ut-flow-title")!;
    const target = findEntry(view, flow) ?? title;
    target.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest" });
    target.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flow.key]);

  return (
    <div
      ref={mergedRootRef}
      className={className ? `ut-flow ${className}` : "ut-flow"}
      style={style}
      data-direction={flow.direction}
    >
      <div ref={track} className="ut-flow-track">
        {flow.views.map((key) => (
          <View
            key={key}
            content={content}
            leaving={key !== viewKey}
            onLeft={() =>
              setFlow((current) =>
                current.key === key
                  ? current
                  : { ...current, views: current.views.filter((view) => view !== key) },
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

export interface StepperItem {
  id: string;
  label: string;
  description?: string;
}

export interface StepperProps {
  ref?: Ref<HTMLOListElement>;
  className?: string;
  style?: CSSProperties;
  steps: readonly StepperItem[];
  activeStep?: number;
  activeId?: string;
  orientation?: "horizontal" | "vertical";
  "aria-label"?: string;
}

export function Stepper({
  ref,
  className,
  style,
  steps,
  activeStep,
  activeId,
  orientation = "horizontal",
  "aria-label": ariaLabel,
}: StepperProps) {
  const { text, digits } = useI18n();
  const activeIndex =
    activeId !== undefined ? steps.findIndex((step) => step.id === activeId) : (activeStep ?? 0);
  return (
    <ol
      ref={ref}
      className={className ? `ut-stepper-list ${className}` : "ut-stepper-list"}
      style={style}
      data-orientation={orientation}
      aria-label={ariaLabel ?? text("progress")}
    >
      {steps.map((step, index) => {
        const state =
          activeIndex >= 0 && index < activeIndex
            ? "complete"
            : index === activeIndex
              ? "current"
              : "upcoming";
        return (
          <li
            key={step.id}
            className="ut-stepper-item"
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <div className="ut-stepper-head">
              <span className="ut-stepper-marker" aria-hidden="true">
                {state === "complete" ? <Icon name="check" size="sm" weight="bold" /> : digits(index + 1)}
              </span>
              {index < steps.length - 1 && <span className="ut-stepper-connector" aria-hidden="true" />}
            </div>
            <div className="ut-stepper-body">
              <span className="ut-stepper-label">
                {step.label}
                {state === "complete" && <span className="ut-sr-only"> ({text("stepCompleted")})</span>}
              </span>
              {step.description && <span className="ut-stepper-desc">{step.description}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
