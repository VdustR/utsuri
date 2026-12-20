import { useState } from "react";
import { TreeView } from "utsuri";

export function ComponentLiveDemo() {
  const [selected, setSelected] = useState<readonly string[]>(["Color"]);
  return (
    <div className="ut-field">
      <TreeView
        label="Design library"
        defaultExpandedKeys={["Foundations"]}
        selectionMode="multiple"
        selectedKeys={selected}
        onSelectionChange={setSelected}
        items={[
          {
            id: "Foundations",
            label: "Foundations",
            children: [
              { id: "Color", label: "Color" },
              { id: "Typography", label: "Typography" },
              { id: "Motion", label: "Motion", disabled: true },
            ],
          },
          {
            id: "Components",
            label: "Components",
            children: [
              {
                id: "Forms",
                label: "Forms",
                children: [
                  { id: "Input", label: "Input" },
                  { id: "Select", label: "Select" },
                ],
              },
              { id: "Navigation", label: "Navigation" },
            ],
          },
          { id: "Templates", label: "Templates" },
        ]}
      />
      <output className="ut-field-hint">{selected.length ? selected.join(" · ") : "Nothing selected"}</output>
    </div>
  );
}
