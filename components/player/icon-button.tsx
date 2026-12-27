import type { ComponentProps } from "react";
import { cn } from "cn";
import type { AppIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export function IconButton({
  icon: Icon,
  label,
  active,
  iconClassName,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "children"> & {
  icon: AppIcon;
  label: string;
  /** Set for on/off buttons. */
  active?: boolean;
  iconClassName?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn("rounded-full", active && "text-primary-text", className)}
      {...props}
    >
      <Icon className={iconClassName} />
    </Button>
  );
}
