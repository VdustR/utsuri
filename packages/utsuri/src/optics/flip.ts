export const PROTECTED_HIGHLIGHT = [
  ":disabled",
  '[aria-disabled="true"]',
  "[data-disabled]",
  '[data-tone="danger"]',
  '[aria-current="page"]',
  "[data-selected]",
  '[data-state="checked"]',
  '[data-state="active"]',
  '.ut-menu-item[aria-selected="true"]',
  '.ut-select-item[aria-selected="true"]',
].join(", ");

const GLIDE_TARGETS: ReadonlyArray<{ host: string; item: string }> = [
  { host: ".ut-menu-content", item: ".ut-menu-item" },
  { host: ".ut-command-list", item: ".ut-command-item" },
  { host: ".ut-select-list", item: ".ut-select-item" },
  { host: ".ut-nav-list", item: ".ut-nav-link" },
  { host: ".ut-nav-group", item: ".ut-nav-link" },
  { host: ".ut-menu-submenu", item: ".ut-menu-item" },
  { host: ".ut-pagination-list", item: ".ut-pagination-btn" },
];

const GLIDE_HOSTS = GLIDE_TARGETS.map(({ host }) => host).join(", ");

const FLIP_TARGETS: ReadonlyArray<{ host: string; child: string }> = [
  { host: ".ut-toast-viewport", child: ".ut-toast" },
  { host: "[data-utsuri-flip]", child: ":scope > *" },
];

export function glideRef(el: HTMLElement | null) {
  if (!el) return;
  const target = GLIDE_TARGETS.find(({ host }) => el.matches(host));
  if (target) return attachGlideHighlight(el, target.item);
}

export function reorderRef(el: HTMLElement | null) {
  if (el) return attachFlipList(el, ":scope > :is(li, tr, .ut-toast)");
}

const boundGlideHosts = new WeakSet<HTMLElement>();

/**
 * Attaches a shared composite-only FLIP/glide highlight pill to any list or menu container.
 * Tracks both pointer hover and keyboard `[data-highlighted]` / `:focus-visible` navigation.
 * Lazily creates the highlight pill on first interaction so initial attachment performs zero
 * DOM mutations (100% safe during React/Astro SSR hydration).
 */
export function attachGlideHighlight(host: HTMLElement, itemSelector: string): () => void {
  if (typeof window === "undefined") return () => {};
  if (boundGlideHosts.has(host)) return () => {};
  boundGlideHosts.add(host);

  let pill: HTMLSpanElement | null = null;
  let visible = false;
  let current: HTMLElement | null = null;
  let restorePosition: string | undefined;
  let resize: ResizeObserver | undefined;

  const ensurePill = (): HTMLSpanElement => {
    if (pill && host.contains(pill)) return pill;
    host.classList.add("ut-glide-host");
    if (getComputedStyle(host).position === "static") {
      restorePosition = host.style.position;
      host.style.position = "relative";
    }
    resize ??= new ResizeObserver(() => {
      if (!pill) return;
      const target = visible ? current : null;
      visible = false;
      moveTo(target?.offsetWidth && target.offsetHeight ? target : null);
      if (visible) return;
      pill.style.transition = "none";
      pill.style.transform = "";
      pill.style.width = "";
      pill.style.height = "";
    });
    resize.observe(host);
    pill = document.createElement("span");
    pill.className = "ut-glide-pill";
    pill.setAttribute("aria-hidden", "true");
    host.prepend(pill);
    return pill;
  };

  const moveTo = (target: HTMLElement | null) => {
    current = target;
    if (motion.matches || !target || !host.contains(target) || target.matches(PROTECTED_HIGHLIGHT)) {
      visible = false;
      if (pill) pill.dataset.visible = "false";
      delete host.dataset.utGlideActive;
      return;
    }

    const p = ensurePill();
    const { offsetWidth: width, offsetHeight: height } = target;
    if (width <= 0 || height <= 0) return;

    // Measure in the popup's local coordinates while its entrance transform is active.
    let x = target.offsetLeft;
    let y = target.offsetTop;
    if (target.offsetParent !== host) {
      const frame = host.getBoundingClientRect();
      const item = target.getBoundingClientRect();
      if (!frame.width || !frame.height) return;
      x = ((item.left - frame.left) * host.offsetWidth) / frame.width - host.clientLeft + host.scrollLeft;
      y = ((item.top - frame.top) * host.offsetHeight) / frame.height - host.clientTop + host.scrollTop;
    }

    if (!visible) p.style.transition = "none";
    p.style.width = `${width}px`;
    p.style.height = `${height}px`;
    p.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (!visible) {
      void p.offsetHeight;
      p.style.transition = "";
    }

    visible = true;
    p.dataset.visible = "true";
    host.dataset.utGlideActive = "true";
  };

  const resolveItem = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const match = target.closest(itemSelector);
    if (match && host.matches(GLIDE_HOSTS) && match.closest(GLIDE_HOSTS) !== host) return null;
    return match instanceof HTMLElement && host.contains(match) ? match : null;
  };

  const onPointerOver = (e: PointerEvent) => {
    if (e.pointerType !== "touch") moveTo(resolveItem(e.target));
  };

  const onFocusIn = (e: FocusEvent) => {
    moveTo(resolveItem(e.target));
  };

  const onLeave = () => moveTo(null);
  const onFocusOut = (e: FocusEvent) => {
    if (!host.contains(e.relatedTarget as Node | null)) moveTo(null);
  };

  host.addEventListener("pointerover", onPointerOver);
  host.addEventListener("focusin", onFocusIn);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("pointercancel", onLeave);
  window.addEventListener("blur", onLeave);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  motion.addEventListener("change", onLeave);
  host.addEventListener("focusout", onFocusOut);

  // Track keyboard arrow navigation ([data-highlighted]) in Select / DropdownMenu
  const sync = () => {
    const highlighted = host.querySelector<HTMLElement>(`${itemSelector}[data-highlighted]`);
    if (highlighted) moveTo(resolveItem(highlighted));
    else if (current && (!host.contains(current) || current.matches(PROTECTED_HIGHLIGHT))) moveTo(null);
  };
  const mo = new MutationObserver(sync);
  mo.observe(host, {
    subtree: true,
    childList: true,
    attributeFilter: [
      "data-highlighted",
      "aria-selected",
      "aria-current",
      "data-selected",
      "data-state",
      "disabled",
      "aria-disabled",
      "data-disabled",
    ],
  });

  return () => {
    mo.disconnect();
    host.removeEventListener("pointerover", onPointerOver);
    host.removeEventListener("focusin", onFocusIn);
    host.removeEventListener("pointerleave", onLeave);
    host.removeEventListener("pointercancel", onLeave);
    window.removeEventListener("blur", onLeave);
    motion.removeEventListener("change", onLeave);
    resize?.disconnect();
    if (restorePosition !== undefined && host.style.position === "relative")
      host.style.position = restorePosition;
    host.classList.remove("ut-glide-host");
    host.removeEventListener("focusout", onFocusOut);
    pill?.remove();
    pill = null;
    boundGlideHosts.delete(host);
    delete host.dataset.utGlideActive;
  };
}

/**
 * True First-Last-Invert-Play (FLIP) layout animator for dynamic lists, queues, and grids.
 * Whenever children are added, removed, or reordered, surviving items glide smoothly into place.
 */
export function attachFlipList(container: HTMLElement, childSelector: string): () => void {
  if (typeof window === "undefined") return () => {};
  if (container.dataset.utFlipBound === "true") return () => {};
  container.dataset.utFlipBound = "true";

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const active = new Map<HTMLElement, { animation: Animation; x: number; y: number }>();
  const cancel = (el: HTMLElement) => {
    active.get(el)?.animation.cancel();
    active.delete(el);
  };
  const stop = () => active.forEach((_, el) => cancel(el));
  const measure = () => {
    const positions = new Map<HTMLElement, { x: number; y: number }>();
    container.querySelectorAll<HTMLElement>(childSelector).forEach((el) => {
      if (el.offsetParent) positions.set(el, { x: el.offsetLeft, y: el.offsetTop });
    });
    return positions;
  };
  let previous = measure();
  const resize = new ResizeObserver(() => {
    previous = measure();
  });
  resize.observe(container);
  const observer = new MutationObserver(() => {
    const next = measure();
    active.forEach((_, el) => {
      if (!next.has(el)) cancel(el);
    });
    if (!motion.matches && !document.hidden) {
      for (const [el, end] of next) {
        const start = previous.get(el);
        if (!start || (start.x === end.x && start.y === end.y)) continue;
        const running = active.get(el);
        const progress = running?.animation.effect?.getComputedTiming().progress ?? 1;
        const x = start.x - end.x + (running?.x ?? 0) * (1 - progress);
        const y = start.y - end.y + (running?.y ?? 0) * (1 - progress);
        cancel(el);
        if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
        const animation = el.animate([{ translate: `${x}px ${y}px` }, { translate: "0px 0px" }], {
          duration: 220,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          composite: "add",
        });
        active.set(el, { animation, x, y });
        animation.onfinish = animation.oncancel = () => {
          if (active.get(el)?.animation === animation) active.delete(el);
        };
      }
    }
    previous = next;
  });
  observer.observe(container, { childList: true });
  motion.addEventListener("change", stop);
  document.addEventListener("visibilitychange", stop);
  return () => {
    observer.disconnect();
    resize.disconnect();
    stop();
    motion.removeEventListener("change", stop);
    document.removeEventListener("visibilitychange", stop);
    delete container.dataset.utFlipBound;
  };
}

/**
 * Automatically wires upstream FLIP layout animations and glide highlights across Utsuri components.
 */
export function enableFlip(root: ParentNode = document): () => void {
  if (typeof window === "undefined") return () => {};
  const cleanups = new Map<HTMLElement, () => void>();

  const wire = (node: ParentNode | Element) => {
    const isUnhydrated = (el: HTMLElement) =>
      Boolean(el.closest("astro-island[ssr], [data-ut-defer-optics]"));

    const matchAll = (selector: string): HTMLElement[] => {
      const list: HTMLElement[] = [];
      if (node instanceof HTMLElement && node.matches(selector)) list.push(node);
      if ("querySelectorAll" in node) {
        node.querySelectorAll<HTMLElement>(selector).forEach((el) => list.push(el));
      }
      return list;
    };

    for (const { host, item } of GLIDE_TARGETS) {
      for (const el of matchAll(host)) {
        if (isUnhydrated(el) || cleanups.has(el)) continue;
        cleanups.set(el, attachGlideHighlight(el, item));
      }
    }

    for (const { host, child } of FLIP_TARGETS) {
      for (const el of matchAll(host)) {
        if (isUnhydrated(el) || cleanups.has(el)) continue;
        cleanups.set(el, attachFlipList(el, child));
      }
    }
  };

  wire(root);

  const observeTarget = root instanceof Document ? (root.body ?? root.documentElement) : root;
  const mo =
    typeof MutationObserver !== "undefined" && observeTarget instanceof Node
      ? new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.type === "attributes" && m.target instanceof HTMLElement) wire(m.target);
            m.addedNodes.forEach((n) => {
              if (n instanceof HTMLElement && root.contains(n)) wire(n);
            });
          }
          if (mutations.some((m) => m.removedNodes.length)) {
            cleanups.forEach((cleanup, el) => {
              if (root.contains(el)) return;
              cleanup();
              cleanups.delete(el);
            });
          }
        })
      : null;

  mo?.observe(observeTarget, {
    childList: true,
    subtree: true,
    attributeFilter: ["ssr", "data-ut-defer-optics"],
  });

  return () => {
    mo?.disconnect();
    cleanups.forEach((fn) => fn());
    cleanups.clear();
  };
}
