import { useI18n } from "./localization.js";
import { isComposingKey } from "./input-intelligence.js";
import { Tree, TreeItem, TreeItemContent, Button } from "react-aria-components/Tree";
import { I18nProvider } from "react-aria-components/I18nProvider";
import { Icon } from "./icons/react.js";
import { useDisabled } from "./disabled.js";

export interface TreeNode {
  id: string;
  label: string;
  children?: readonly TreeNode[];
  disabled?: boolean;
}

export interface TreeViewProps {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  items: readonly TreeNode[];
  locale?: string;
  disabled?: boolean;
  selectionMode?: "single" | "multiple" | "none";
  selectedKeys?: readonly string[];
  defaultSelectedKeys?: readonly string[];
  onSelectionChange?: (ids: string[]) => void;
  expandedKeys?: readonly string[];
  defaultExpandedKeys?: readonly string[];
  onExpandedChange?: (ids: string[]) => void;
  emptyText?: string;
}

export function TreeView({
  ref,
  className,
  style,
  label,
  items,
  locale,
  disabled,
  selectionMode = "single",
  selectedKeys,
  defaultSelectedKeys,
  onSelectionChange,
  expandedKeys,
  defaultExpandedKeys,
  onExpandedChange,
  emptyText,
}: TreeViewProps) {
  const scope = useI18n(locale);
  locale = scope.locale;
  emptyText ??= scope.text("empty");
  const inactive = useDisabled(disabled);
  const children = new Map<string, readonly TreeNode[]>();
  const ids = new Set<string>();
  const disabledKeys = new Set<string>();
  function render(nodes: readonly TreeNode[], blocked: boolean): React.ReactNode {
    return nodes.map((node) => {
      if (!node.id.trim() || ids.has(node.id))
        throw new Error("TreeView requires unique nonempty IDs: " + node.id);
      ids.add(node.id);
      if (node.children) children.set(node.id, node.children);
      const unavailable = blocked || !!node.disabled;
      if (unavailable) disabledKeys.add(node.id);
      return (
        <TreeItem key={node.id} id={node.id} textValue={node.label} className="ut-tree-item">
          <TreeItemContent>
            {({ hasChildItems, isExpanded }) => (
              <>
                {hasChildItems ? (
                  <Button
                    slot="chevron"
                    className="ut-icon-btn"
                    data-variant="ghost"
                    isDisabled={unavailable}
                  >
                    <Icon name={isExpanded ? "caret-down" : "caret-right"} size="sm" />
                  </Button>
                ) : (
                  <span aria-hidden="true" />
                )}
                <bdi>{node.label}</bdi>
              </>
            )}
          </TreeItemContent>
          {node.children && render(node.children, unavailable)}
        </TreeItem>
      );
    });
  }
  const rows = render(items, inactive);
  function descend(event: React.KeyboardEvent<HTMLDivElement>) {
    if (isComposingKey(event.nativeEvent) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const row = event.target;
    if (!(row instanceof HTMLElement) || row.getAttribute("aria-expanded") !== "true") return;
    if (event.key !== (row.matches(":dir(rtl)") ? "ArrowLeft" : "ArrowRight")) return;
    const child = children.get(row.dataset.key ?? "")?.find((node) => !disabledKeys.has(node.id));
    if (!child) return;
    const target = event.currentTarget.querySelector<HTMLElement>(`[data-key="${CSS.escape(child.id)}"]`);
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    target.focus();
  }
  const tree = (
    <div
      ref={ref}
      className={className}
      style={style}
      onKeyDownCapture={descend}
      dir={scope.direction}
      lang={locale}
    >
      <Tree
        className="ut-tree"
        aria-label={label}
        selectionMode={selectionMode}
        disabledKeys={disabledKeys}
        disabledBehavior="all"
        selectedKeys={selectedKeys}
        defaultSelectedKeys={defaultSelectedKeys}
        expandedKeys={expandedKeys}
        defaultExpandedKeys={defaultExpandedKeys}
        onExpandedChange={(keys) => onExpandedChange?.(Array.from(keys, String))}
        onSelectionChange={(keys) =>
          onSelectionChange?.(
            keys === "all" ? [...ids].filter((id) => !disabledKeys.has(id)) : Array.from(keys, String),
          )
        }
        renderEmptyState={() => <span className="ut-muted">{emptyText}</span>}
      >
        {rows}
      </Tree>
    </div>
  );
  return <I18nProvider locale={locale}>{tree}</I18nProvider>;
}
