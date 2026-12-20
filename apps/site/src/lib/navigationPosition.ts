export function revealCurrent(nav: HTMLElement | null) {
  const port = nav?.closest<HTMLElement>(".site-sidebar-inner, .ut-drawer-content");
  const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!port?.clientHeight || !current?.offsetHeight) return;
  const bounds = port.getBoundingClientRect();
  const item = current.getBoundingClientRect();
  const header = port.querySelector<HTMLElement>(":scope > .ut-scroll-header")?.offsetHeight ?? 0;
  const group = current.closest("details")?.querySelector("summary")?.offsetHeight ?? 0;
  const start = bounds.top + header + group;
  if (item.top < start || item.bottom > bounds.bottom) {
    port.scrollTop += (item.top + item.bottom - start - bounds.bottom) / 2;
  }
}

export function fitSidebar() {
  const rail = document.querySelector<HTMLElement>(".site-sidebar");
  if (!rail) return;
  let previous = "";
  const fit = () => {
    const bottom = rail.getBoundingClientRect().bottom;
    const available = bottom < window.innerHeight ? Math.floor(bottom) + "px" : "";
    if (available === previous) return;
    previous = available;
    rail.style.setProperty("--site-rail-bottom", available);
  };
  const observer = new ResizeObserver(fit);
  observer.observe(rail);
  window.addEventListener("scroll", fit, { passive: true });
  window.addEventListener("resize", fit);
  fit();
}
