export interface UseLiveSeriesOptions<T> {
  initialData: readonly T[];
  nextPoint: (last: T | undefined, step: number) => T;
  windowSize?: number;
  intervalMs?: number;
  initialPaused?: boolean;
}

export interface LiveSeriesState<T> {
  data: readonly T[];
  paused: boolean;
  bufferedCount: number;
  intervalMs: number;
  windowSize: number;
  togglePause: () => void;
  setPaused: (paused: boolean) => void;
  setIntervalMs: (ms: number) => void;
  setWindowSize: (size: number) => void;
  jumpToLive: () => void;
  reset: () => void;
}

function isPositiveInteger(value: number, max = Number.MAX_SAFE_INTEGER) {
  return Number.isInteger(value) && value > 0 && value <= max;
}

export const intervals = [
  { label: "250ms", value: 250 },
  { label: "700ms", value: 700 },
  { label: "1.5s", value: 1500 },
] as const;

export const windowSizes = [16, 24, 40] as const;

export function createLiveSeries<T>(options: UseLiveSeriesOptions<T>) {
  const listeners = new Set<(state: LiveSeriesState<T>) => void>();
  let pending: T[] = [];
  let step = options.initialData.length;
  let latest = options.initialData.at(-1);
  let timer: ReturnType<typeof setInterval> | undefined;

  function publish(patch: Partial<LiveSeriesState<T>>) {
    state = { ...state, ...patch, bufferedCount: pending.length };
    for (const listener of listeners) listener(state);
  }

  function tick() {
    const point = options.nextPoint(latest, step++);
    latest = point;
    if (!state.paused) {
      publish({ data: [...state.data, point].slice(-state.windowSize) });
    } else {
      pending.push(point);
      if (pending.length > state.windowSize) pending.shift();
      else publish({});
    }
  }

  function schedule() {
    clearInterval(timer);
    timer = listeners.size ? setInterval(tick, state.intervalMs) : undefined;
  }

  function setPaused(paused: boolean) {
    if (paused === state.paused) return;
    const data = pending.length ? [...state.data, ...pending].slice(-state.windowSize) : state.data;
    pending = [];
    publish({ paused, data });
  }

  const size = options.windowSize ?? 24;
  const interval = options.intervalMs ?? 700;
  const windowSize = isPositiveInteger(size) ? size : 24;
  let state: LiveSeriesState<T> = {
    windowSize,
    intervalMs: isPositiveInteger(interval, 2_147_483_647) ? interval : 700,
    data: options.initialData.slice(-windowSize),
    paused: options.initialPaused ?? false,
    bufferedCount: 0,
    setPaused,
    jumpToLive: () => setPaused(false),
    togglePause: () => setPaused(!state.paused),
    setWindowSize(size) {
      if (!isPositiveInteger(size) || size === state.windowSize) return;
      pending = pending.slice(-size);
      publish({ windowSize: size, data: state.data.slice(-size) });
    },
    setIntervalMs(ms) {
      if (!isPositiveInteger(ms, 2_147_483_647) || ms === state.intervalMs) return;
      publish({ intervalMs: ms });
      schedule();
    },
    reset() {
      pending = [];
      step = options.initialData.length;
      latest = options.initialData.at(-1);
      publish({ data: options.initialData.slice(-state.windowSize) });
    },
  };

  return {
    getSnapshot: () => state,
    subscribe(listener: (value: LiveSeriesState<T>) => void) {
      listeners.add(listener);
      if (listeners.size === 1) schedule();
      listener(state);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) schedule();
      };
    },
  };
}
