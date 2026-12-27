"use client";

import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { cn } from "cn";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link, usePathname } from "@/i18n/navigation";
import { isActivePath, type NavItem, navGroups } from "@/lib/navigation";

/** "rail" hides its labels when the sidebar is narrow; "drawer" always shows them. */
type Variant = "rail" | "drawer";

function NavLink({
  item,
  active,
  variant,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  variant: Variant;
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");
  const common = useTranslations("common");
  const labelRef = useRef<HTMLSpanElement>(null);
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const text = t(item.label);
  const label = item.disabled ? `${text} · ${common("comingSoon")}` : text;
  const Icon = item.icon;
  const className = cn(
    "flex h-10 items-center gap-3.5 rounded-lg px-3 text-sm transition-colors duration-150",
    variant === "rail" && "justify-center rail-open:justify-start",
    active ? "bg-primary-soft font-semibold text-primary-soft-foreground" : "text-foreground",
    item.disabled ? "cursor-default opacity-50" : !active && "hover:bg-hover",
  );
  const content = (
    <>
      <Icon className={cn("size-5.5", !active && "text-muted-foreground")} />
      <span ref={labelRef} className={cn("truncate", variant === "rail" && "hidden rail-open:inline")}>
        {text}
      </span>
    </>
  );

  return (
    <Tooltip
      open={tooltipOpen}
      // CSS decides whether the label shows, so ask the DOM rather than the store.
      onOpenChange={(open) =>
        setTooltipOpen(open && (item.disabled || labelRef.current?.offsetWidth === 0))
      }
    >
      <TooltipTrigger asChild>
        {item.disabled ? (
          <a role="link" aria-disabled="true" aria-label={label} className={className}>
            {content}
          </a>
        ) : (
          <Link
            href={item.href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={className}
          >
            {content}
          </Link>
        )}
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

export function NavList({
  pathname,
  variant,
  onNavigate,
}: {
  pathname: string | null;
  variant: Variant;
  onNavigate?: () => void;
}) {
  const t = useTranslations("nav");

  return (
    <nav aria-label={t("label")} className="flex flex-col gap-5">
      {navGroups.map((group) => (
        <div key={group.heading ?? "main"}>
          {group.heading && (
            <h2
              className={cn(
                "px-3 pb-1.5 text-xs font-medium text-muted-foreground",
                variant === "rail" && "sr-only rail-open:not-sr-only rail-open:px-3 rail-open:pb-1.5",
              )}
            >
              {t(group.heading)}
            </h2>
          )}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <li key={item.href}>
                <NavLink
                  item={item}
                  active={isActivePath(item.href, pathname)}
                  variant={variant}
                  onNavigate={onNavigate}
                />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function ActiveNavList(props: { variant: Variant; onNavigate?: () => void }) {
  return <NavList {...props} pathname={usePathname()} />;
}
