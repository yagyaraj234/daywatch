import * as Select from "@radix-ui/react-select";
import type { Ref } from "react";

const all = "*";

export function ServiceFilter({
  service,
  names,
  onChange,
  triggerRef,
  open,
  onOpenChange,
}: {
  service: string;
  names: string[];
  onChange: (service: string) => void;
  triggerRef: Ref<HTMLButtonElement>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <div className="filter">
      <label htmlFor="service-filter">Service</label>
      <Select.Root
        open={open}
        onOpenChange={onOpenChange}
        value={service || all}
        onValueChange={(value) => onChange(value === all ? "" : value)}
      >
        <Select.Trigger
          id="service-filter"
          className="filter-trigger"
          ref={triggerRef}
        >
          <Select.Value>{service || "All services"}</Select.Value>
          <Select.Icon aria-hidden="true">⌄</Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className="filter-menu"
            position="popper"
            sideOffset={5}
            collisionPadding={12}
            align="end"
          >
            <Select.Viewport>
              {[all, ...names].map((name) => (
                <Select.Item key={name} value={name} className="filter-option">
                  <Select.ItemText>
                    {name === all ? "All services" : name}
                  </Select.ItemText>
                  <Select.ItemIndicator aria-hidden="true">
                    ✓
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
