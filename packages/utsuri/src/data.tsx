import { useI18n } from "./localization.js";
import { useMergedRefs } from "./merge-refs.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";
import { useControlState } from "./control-state.js";
import { isComposingKey, commitEnter, SearchInput } from "./input-intelligence.js";
import { collectionKeys, useScopedState, validateScope } from "./continuity.js";
import { glideRef, reorderRef } from "./optics/flip.js";
import { Swap } from "./swap.js";
import React, { useRef } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useForm } from "@tanstack/react-form";
import { DisabledProvider, useDisabled } from "./disabled.js";
import { EmptyState } from "./display.js";
import { Icon, IndicatorSlot } from "./icons/react.js";
import { Button as BaseButton } from "@base-ui/react/button";

export { useForm };
export type { ColumnDef };

export type PaginationProps = (
  | { page: number; defaultPage?: never }
  | { page?: undefined; defaultPage?: number }
) & {
  ref?: React.Ref<HTMLElement>;
  className?: string;
  style?: React.CSSProperties;
  totalPages: number;
  onPageChange: (page: number) => void;
};

export function Pagination({
  ref,
  className,
  style,
  page: controlled,
  defaultPage = 1,
  totalPages,
  onPageChange: notify,
}: PaginationProps) {
  const { text, digits, ascii } = useI18n();
  const [page, onPageChange] = useControlState(controlled, defaultPage, notify);
  const disabled = useDisabled();
  const last = Number.isSafeInteger(totalPages) && totalPages > 0 ? totalPages : 1;
  const current = Number.isSafeInteger(page) ? Math.min(last, Math.max(1, page)) : 1;
  const middle = Math.max(3, Math.min(current, last - 2));
  const pages =
    last <= 7 ? Array.from({ length: last }, (_, i) => i + 1) : [1, middle - 1, middle, middle + 1, last];
  const skipped = pages.filter((p, i) => i > 0 && p > pages[i - 1]! + 1).length;
  const length = String(last).length;
  const jump = useRef<HTMLInputElement>(null);
  useIsomorphicLayoutEffect(() => {
    if (jump.current) jump.current.value = digits(current);
  }, [current, last, digits]);
  return (
    <nav ref={ref} className={className} style={style} aria-label={text("pagination")}>
      <ul
        ref={glideRef}
        className="ut-pagination-list"
        data-count={last <= 3 ? "few" : last <= 5 ? "short" : "long"}
        data-digits={length > 7 ? "large" : length > 4 ? "medium" : undefined}
        style={{ "--ut-page-digits": `${length}ch` } as React.CSSProperties}
      >
        <li>
          <BaseButton
            className="ut-pagination-btn"
            aria-label={text("previous")}
            disabled={disabled || current === 1}
            onClick={() => onPageChange(current - 1)}
          >
            <Icon name="caret-left" size="sm" />
          </BaseButton>
        </li>
        <li className="ut-pagination-jump">
          <input
            ref={jump}
            className="ut-input"
            aria-label={text("current", last)}
            inputMode="numeric"
            enterKeyHint="go"
            autoComplete="off"
            defaultValue={digits(current)}
            disabled={disabled}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={(event) => {
              event.currentTarget.value = digits(current);
            }}
            onKeyDown={(event) => {
              if (event.defaultPrevented || isComposingKey(event.nativeEvent)) return;
              const input = event.currentTarget;
              if (event.key === "Escape") {
                event.preventDefault();
                input.value = digits(current);
                input.select();
              }
              commitEnter(event, () => {
                const raw = ascii(input.value);
                const next = Number(raw);
                if (/^[0-9]+$/.test(raw) && next >= 1 && next <= last && next !== current) {
                  input.value = digits(current);
                  onPageChange(next);
                } else {
                  input.value = digits(current);
                  input.select();
                }
              });
            }}
          />
          <span aria-hidden="true">/ {digits(last)}</span>
        </li>
        {pages.map((p, index) => (
          <React.Fragment key={p}>
            {index > 0 && p > pages[index - 1]! + 1 && (
              <li aria-hidden="true" className="ut-pagination-gap" data-single={skipped === 1 || undefined}>
                …
              </li>
            )}
            <li className="ut-pagination-page">
              <BaseButton
                className="ut-pagination-btn"
                disabled={disabled}
                aria-current={current === p ? "page" : undefined}
                aria-label={text("page", p)}
                onClick={() => onPageChange(p)}
              >
                {digits(p)}
              </BaseButton>
            </li>
          </React.Fragment>
        ))}
        <li>
          <BaseButton
            className="ut-pagination-btn"
            aria-label={text("next")}
            disabled={disabled || current === last}
            onClick={() => onPageChange(current + 1)}
          >
            <Icon name="caret-right" size="sm" />
          </BaseButton>
        </li>
      </ul>
    </nav>
  );
}

export type TableDensity = "compact" | "default" | "relaxed";

export interface DataTableProps<TData> {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  viewKey?: string | number;
  data: TData[];
  getRowId?: (row: TData) => string | number;
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  searchable?: boolean;
  pageSize?: number;
  emptyText?: string;
  density?: TableDensity;
  striped?: boolean;
  stickyHeader?: boolean;
  maxHeight?: number;
  selectable?: boolean;
  virtualized?: boolean;
  estimateRowHeight?: number;
  toolbarExtra?: React.ReactNode;
  batchActions?: (selectedRows: TData[], clearSelection: () => void) => React.ReactNode;
}

function revealTableFocus(target: HTMLElement) {
  if (target.matches(":focus-visible")) {
    target.scrollIntoView({ behavior: "instant", block: "nearest", inline: "nearest" });
  }
}

export function DataTable<TData>({
  ref,
  className,
  style,
  viewKey,
  data,
  getRowId,
  columns,
  searchPlaceholder,
  searchable = true,
  pageSize = 6,
  emptyText,
  density = "default",
  striped = false,
  stickyHeader = false,
  maxHeight,
  selectable = false,
  virtualized = false,
  estimateRowHeight = 42,
  toolbarExtra,
  batchActions,
}: DataTableProps<TData>) {
  const { text, formatNumber, plural } = useI18n();
  searchPlaceholder ??= text("filter");
  emptyText ??= text("noRows");
  if (viewKey !== undefined) validateScope(viewKey);
  const scope = viewKey === undefined ? "default" : JSON.stringify([viewKey]);
  const [sorting, setSorting] = useScopedState<SortingState>(scope, []);
  const [globalFilter, setGlobalFilter] = useScopedState(scope, "");
  const [pageIndex, setPageIndex] = useScopedState(scope, 0);
  const [rowSelection, setRowSelection] = useScopedState<RowSelectionState>(scope, {});
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const inactive = useDisabled();
  const selectionColumn = React.useMemo<ColumnDef<TData, unknown>>(
    () => ({
      id: "__select",
      header: ({ table }) => (
        <label className="ut-table-check">
          <input
            type="checkbox"
            aria-label={text("allRows")}
            disabled={inactive}
            checked={table.getIsAllRowsSelected()}
            ref={(el) => {
              if (el) el.indeterminate = table.getIsSomeRowsSelected();
            }}
            onChange={table.getToggleAllRowsSelectedHandler()}
          />
        </label>
      ),
      cell: ({ row }) => (
        <label className="ut-table-check">
          <input
            type="checkbox"
            aria-label={text("row", row.index + 1)}
            checked={row.getIsSelected()}
            disabled={inactive || !row.getCanSelect()}
            onChange={row.getToggleSelectedHandler()}
          />
        </label>
      ),
      enableSorting: false,
    }),
    [inactive, text],
  );

  const resolvedColumns = selectable ? [selectionColumn, ...columns] : columns;

  const keys = React.useMemo(() => collectionKeys(data, getRowId), [data, getRowId]);
  const table = useReactTable({
    getRowId: (_, index) => keys[index]!,
    data,
    columns: resolvedColumns,
    state: {
      sorting,
      globalFilter,
      rowSelection,
      ...(virtualized ? {} : { pagination: { pageIndex, pageSize } }),
    },
    enableRowSelection: selectable,
    onRowSelectionChange: setRowSelection,
    autoResetPageIndex: viewKey === undefined,
    onSortingChange: (next) => {
      setSorting(next);
      setPageIndex(0);
    },
    onGlobalFilterChange: (next) => {
      setGlobalFilter(String(next ?? ""));
      setPageIndex(0);
    },
    onPaginationChange: (updater) => {
      const next = typeof updater === "function" ? updater({ pageIndex, pageSize }) : updater;
      setPageIndex(next.pageIndex);
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    ...(virtualized ? {} : { getPaginationRowModel: getPaginationRowModel() }),
  });

  const rows = table.getRowModel().rows;
  const pageCount = virtualized ? 1 : Math.max(1, table.getPageCount());
  useIsomorphicLayoutEffect(() => {
    if (pageIndex >= pageCount) setPageIndex(pageCount - 1);
  }, [pageCount, pageIndex, setPageIndex]);
  const totalFiltered = table.getFilteredRowModel().rows.length;
  const summary = (rows: number, page: number) =>
    text(plural.select(rows) === "one" ? "oneRow" : "rows", formatNumber(rows)) +
    (virtualized ? "" : " · " + text("pages", page, pageCount));
  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const actionsDisabled = inactive || !selectedRows.length;

  const rowVirtualizer = useVirtualizer({
    getItemKey: React.useCallback((index: number) => rows[index]!.id, [rows]),
    count: virtualized ? rows.length : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => estimateRowHeight,
    overscan: 8,
  });

  const previousResults = useRef({ globalFilter, sorting, pageIndex, scope });
  useIsomorphicLayoutEffect(() => {
    const previous = previousResults.current;
    if (
      scope !== previous.scope ||
      globalFilter !== previous.globalFilter ||
      sorting !== previous.sorting ||
      pageIndex !== previous.pageIndex
    ) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
      previousResults.current = { globalFilter, sorting, pageIndex, scope };
    }
  }, [globalFilter, sorting, pageIndex, scope]);

  const virtualRows = virtualized ? rowVirtualizer.getVirtualItems() : [];
  const paddingTop = virtualRows.length > 0 ? virtualRows[0]!.start : 0;
  const paddingBottom =
    virtualRows.length > 0 ? rowVirtualizer.getTotalSize() - virtualRows[virtualRows.length - 1]!.end : 0;

  return (
    <div
      ref={ref}
      className={className}
      style={{ display: "flex", flexDirection: "column", gap: 12, ...style }}
    >
      {(searchable || toolbarExtra) && (
        <div className="ut-toolbar">
          <div className="ut-toolbar-group">
            {searchable && (
              <div style={{ position: "relative", flex: "1 1 200px", maxWidth: 280 }}>
                <span
                  style={{
                    position: "absolute",
                    insetInlineStart: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--ut-text-subtle)",
                    pointerEvents: "none",
                    display: "inline-flex",
                  }}
                >
                  <Icon name="magnifying-glass" size="sm" />
                </span>
                <SearchInput
                  ref={searchRef}
                  onFocus={(event) => revealTableFocus(event.currentTarget)}
                  type="search"
                  className="ut-input"
                  style={{ paddingInlineStart: 32, scrollMarginBlock: 8 }}
                  key={scope}
                  value={globalFilter}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  onValueChange={(text) => {
                    setGlobalFilter(text);
                    setPageIndex(0);
                  }}
                />
              </div>
            )}
            {toolbarExtra}
          </div>
          <span
            role="status"
            className="ut-mono ut-muted"
            style={{ fontSize: "var(--ut-type-caption)", lineHeight: "var(--ut-control-h)" }}
          >
            <Swap reserve={[summary(data.length, pageCount)]}>{summary(totalFiltered, pageIndex + 1)}</Swap>
          </span>
        </div>
      )}

      {selectable && (
        <div
          className="ut-table-toolbar"
          role="region"
          aria-label={text("actions")}
          data-empty={!selectedRows.length || undefined}
        >
          <span style={{ fontSize: "var(--ut-type-label)", fontWeight: 600 }}>
            <Swap reserve={[text("selected", data.length)]}>{text("selected", selectedRows.length)}</Swap>
          </span>
          <div
            inert={actionsDisabled}
            style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}
          >
            <DisabledProvider disabled={actionsDisabled}>
              {batchActions?.(selectedRows, () => setRowSelection({}))}
            </DisabledProvider>
            <button
              type="button"
              className="ut-btn"
              data-variant="ghost"
              disabled={actionsDisabled}
              onClick={() => setRowSelection({})}
            >
              {text("clearSelection")}
            </button>
          </div>
        </div>
      )}

      <div className="ut-scroll-frame">
        <div
          key={scope}
          ref={scrollContainerRef}
          className={maxHeight || virtualized ? "ut-scroll-y" : "ut-scroll-x"}
          onFocus={(event) => {
            const frame = event.currentTarget;
            const target = event.target;
            if (target === frame) return revealTableFocus(frame);
            if (!frame.contains(target) || !target.matches(":focus-visible")) return;
            if (frame.scrollWidth <= frame.clientWidth) return;
            const left = frame.getBoundingClientRect().left + frame.clientLeft;
            const box = target.getBoundingClientRect();
            const clearance = 4;
            const start = box.left - left - clearance;
            const end = box.right - left - frame.clientWidth + clearance;
            if (start < 0 && end > 0) return;
            if (start < 0 || end > 0) frame.scrollBy({ left: start < 0 ? start : end, behavior: "instant" });
          }}
          style={maxHeight || virtualized ? { maxHeight: maxHeight ?? 320, overflow: "auto" } : undefined}
        >
          <table
            className="ut-table"
            data-disabled={inactive ? "" : undefined}
            data-density={density === "default" ? undefined : density}
            data-striped={striped ? "" : undefined}
            data-sticky-header={stickyHeader || virtualized ? "" : undefined}
          >
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    const ariaSort = canSort
                      ? sorted === "asc"
                        ? "ascending"
                        : sorted === "desc"
                          ? "descending"
                          : "none"
                      : undefined;
                    return (
                      <th key={header.id} aria-sort={ariaSort}>
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            className="ut-btn"
                            data-variant="ghost"
                            style={{
                              padding: "2px 6px",
                              minHeight: "var(--ut-touch-target, 28px)",
                              fontWeight: 600,
                            }}
                            disabled={inactive}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            <IndicatorSlot>
                              {sorted && (
                                <Icon name={sorted === "asc" ? "caret-up" : "caret-down"} size="sm" />
                              )}
                            </IndicatorSlot>
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody ref={virtualized ? undefined : reorderRef}>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={resolvedColumns.length}
                    className="ut-muted"
                    style={{ textAlign: "center", padding: 24 }}
                  >
                    <EmptyState
                      title={emptyText}
                      action={
                        searchable &&
                        globalFilter && (
                          <BaseButton
                            className="ut-btn"
                            disabled={inactive}
                            onClick={() => {
                              setGlobalFilter("");
                              setPageIndex(0);
                              searchRef.current?.focus();
                            }}
                          >
                            {text("clearFilter")}
                          </BaseButton>
                        )
                      }
                    />
                  </td>
                </tr>
              ) : virtualized ? (
                <>
                  {paddingTop > 0 && (
                    <tr>
                      <td
                        colSpan={resolvedColumns.length}
                        style={{ height: paddingTop, padding: 0, border: 0 }}
                      />
                    </tr>
                  )}
                  {virtualRows.map((vRow) => {
                    const row = rows[vRow.index]!;
                    return (
                      <tr
                        key={row.id}
                        data-index={vRow.index}
                        ref={rowVirtualizer.measureElement}
                        data-selected={row.getIsSelected() ? "true" : undefined}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                        ))}
                      </tr>
                    );
                  })}
                  {paddingBottom > 0 && (
                    <tr>
                      <td
                        colSpan={resolvedColumns.length}
                        style={{ height: paddingBottom, padding: 0, border: 0 }}
                      />
                    </tr>
                  )}
                </>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} data-selected={row.getIsSelected() ? "true" : undefined}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!virtualized && pageCount > 1 && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Pagination page={pageIndex + 1} totalPages={pageCount} onPageChange={(p) => setPageIndex(p - 1)} />
        </div>
      )}
    </div>
  );
}

export interface VirtualListHandle {
  scrollToIndex: (index: number, options?: { align?: "start" | "center" | "end" | "auto" }) => void;
}

export interface VirtualListProps<TItem> {
  ref?: React.Ref<VirtualListHandle>;
  className?: string;
  style?: React.CSSProperties;
  header?: React.ReactNode;
  items: readonly TItem[];
  getItemKey?: (item: TItem) => string | number;
  estimateSize?: number;
  height?: number;
  overscan?: number;
  orientation?: "vertical" | "horizontal";
  dynamicSize?: boolean;
  gap?: number;
  /** @deprecated Pass React 19 `ref` instead. Kept for backward compatibility. */
  listRef?: React.Ref<VirtualListHandle>;
  renderItem: (item: TItem, index: number) => React.ReactNode;
}

export function VirtualList<TItem>({
  ref,
  className,
  style,
  header,
  items,
  getItemKey,
  estimateSize = 40,
  height = 240,
  overscan = 6,
  orientation = "vertical",
  dynamicSize = false,
  gap = 0,
  listRef,
  renderItem,
}: VirtualListProps<TItem>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const horizontal = orientation === "horizontal";

  const framed = !horizontal && header != null;
  const headerRef = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = React.useState(0);
  useIsomorphicLayoutEffect(() => {
    const bar = headerRef.current;
    if (!bar) return;
    setBarHeight(bar.offsetHeight);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setBarHeight(bar.offsetHeight));
    observer.observe(bar, { box: "border-box" });
    return () => observer.disconnect();
  }, [framed]);

  const keys = React.useMemo(() => collectionKeys(items, getItemKey), [items, getItemKey]);
  const virtualizer = useVirtualizer({
    getItemKey: React.useCallback((index: number) => keys[index]!, [keys]),
    anchorTo: "end",
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan,
    scrollMargin: framed ? barHeight : 0,
    scrollPaddingStart: framed ? barHeight : 0,
    horizontal,
    gap,
  });

  const handleRef = useMergedRefs(ref, listRef);
  React.useImperativeHandle(
    handleRef,
    () => ({
      scrollToIndex: (index, options) => {
        virtualizer.scrollToIndex(index, options);
      },
    }),
    [virtualizer],
  );

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div
      className={className ? `ut-scroll-frame ${className}` : "ut-scroll-frame"}
      tabIndex={framed ? 0 : undefined}
      ref={framed ? parentRef : undefined}
      style={framed ? { ...style, height: height + barHeight, boxSizing: "content-box" } : style}
    >
      {header != null && (
        <div ref={framed ? headerRef : undefined} className="ut-scroll-header">
          {header}
        </div>
      )}
      <div
        tabIndex={framed ? undefined : 0}
        ref={framed ? undefined : parentRef}
        className={framed ? "ut-scroll-body" : horizontal ? "ut-scroll-x" : "ut-scroll-y"}
        style={
          framed
            ? undefined
            : horizontal
              ? { height, overflowX: "auto", overflowY: "hidden", position: "relative" }
              : { height, overflowY: "auto", overflowX: "hidden", position: "relative" }
        }
      >
        <div
          style={
            horizontal
              ? {
                  width: `${virtualizer.getTotalSize()}px`,
                  height: "100%",
                  position: "relative",
                }
              : {
                  height: `${virtualizer.getTotalSize()}px`,
                  width: "100%",
                  position: "relative",
                }
          }
        >
          {virtualItems.map((vRow) => (
            <div
              key={vRow.key}
              data-index={vRow.index}
              ref={dynamicSize ? virtualizer.measureElement : undefined}
              style={
                horizontal
                  ? {
                      position: "absolute",
                      top: 0,
                      left: 0,
                      height: "100%",
                      width: dynamicSize ? undefined : `${vRow.size}px`,
                      transform: `translateX(${vRow.start}px)`,
                      display: "flex",
                      alignItems: "stretch",
                      padding: "10px 6px",
                    }
                  : {
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: dynamicSize ? undefined : `${vRow.size}px`,
                      transform: `translateY(${vRow.start - virtualizer.options.scrollMargin}px)`,
                      display: "flex",
                      alignItems: "center",
                      padding: dynamicSize ? "10px 12px" : "0 12px",
                      borderBottom: "var(--ut-hairline) solid var(--ut-border)",
                    }
              }
            >
              {renderItem(items[vRow.index]!, vRow.index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
