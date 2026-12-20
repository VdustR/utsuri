import { controlDemos, FormDemo } from "./ControlDemos";
import React from "react";
import { TableShowcase } from "./TableShowcase";
import { VirtualListShowcase } from "./VirtualListShowcase";
import { DropdownMenuShowcase } from "./DropdownMenuShowcase";
import { ChartsShowcase } from "./ChartsShowcase";
import { AccordionShowcase } from "./AccordionShowcase";
import { SelectShowcase } from "./SelectShowcase";
import { InputShowcase } from "./InputShowcase";
import { DialogShowcase } from "./DialogShowcase";
import { DrawerShowcase } from "./DrawerShowcase";
import { ButtonShowcase } from "./ButtonShowcase";
import { TabsShowcase } from "./TabsShowcase";
import { SegmentedControlShowcase } from "./SegmentedControlShowcase";
import { CommandPaletteShowcase } from "./CommandPaletteShowcase";
import { PopoverShowcase } from "./PopoverShowcase";
import { CheckboxShowcase } from "./CheckboxShowcase";
import { RadioGroupShowcase } from "./RadioGroupShowcase";
import { SwitchShowcase } from "./SwitchShowcase";
import { SliderShowcase } from "./SliderShowcase";
import { ColorPickerShowcase } from "./ColorPickerShowcase";
import { FormShowcase } from "./FormShowcase";
import { CardShowcase } from "./CardShowcase";
import { IconShowcase } from "./IconShowcase";
import { PaginationShowcase } from "./PaginationShowcase";
import { BreadcrumbShowcase } from "./BreadcrumbShowcase";
import { BadgeShowcase } from "./BadgeShowcase";
import { TimelineShowcase } from "./TimelineShowcase";
import { ToastShowcase } from "./ToastShowcase";
import { ProgressShowcase } from "./ProgressShowcase";
import { DividerShowcase } from "./DividerShowcase";

export function ComponentLiveDemo({ slug }: { slug: string }) {
  if (Object.hasOwn(controlDemos, slug)) {
    const Demo = controlDemos[slug as keyof typeof controlDemos];
    return <Demo />;
  }
  switch (slug) {
    case "button":
      return <ButtonShowcase />;
    case "icon":
      return <IconShowcase />;
    case "card":
      return <CardShowcase />;
    case "divider":
      return <DividerShowcase />;
    case "accordion":
      return <AccordionShowcase />;
    case "tabs":
      return <TabsShowcase />;
    case "segmented-control":
      return <SegmentedControlShowcase />;
    case "dropdown-menu":
      return <DropdownMenuShowcase />;
    case "charts":
      return <ChartsShowcase />;
    case "command-palette":
      return <CommandPaletteShowcase />;
    case "pagination":
      return <PaginationShowcase />;
    case "select":
      return <SelectShowcase />;
    case "input":
      return <InputShowcase />;
    case "checkbox":
      return <CheckboxShowcase />;
    case "radio-group":
      return <RadioGroupShowcase />;
    case "switch":
      return <SwitchShowcase />;
    case "breadcrumb":
      return <BreadcrumbShowcase />;
    case "color-picker":
      return <ColorPickerShowcase />;
    case "slider":
      return <SliderShowcase />;
    case "badge":
      return <BadgeShowcase />;
    case "form":
      return (
        <div className="ut-field">
          <FormDemo />
          <FormShowcase />
        </div>
      );
    case "virtual-list":
      return <VirtualListShowcase />;
    case "table":
      return <TableShowcase />;
    case "timeline":
      return <TimelineShowcase />;
    case "popover":
      return <PopoverShowcase />;
    case "dialog":
      return <DialogShowcase />;
    case "drawer":
      return <DrawerShowcase />;
    case "toast":
      return <ToastShowcase />;
    case "progress":
      return <ProgressShowcase />;
    default:
      return null;
  }
}
