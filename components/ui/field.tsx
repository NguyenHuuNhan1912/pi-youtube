import type { ComponentProps, ReactNode } from "react";
import { cn } from "cn";
import { ChevronDownIcon } from "@/components/icons";

export const inputClass =
  "w-full rounded-lg border bg-background px-3 py-2 text-base outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/40 md:text-sm";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

/** A native select; `select-menu` in globals.css styles its list where the browser allows it. */
export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block w-full", className)}>
      <select
        className="select-menu h-9 w-full cursor-pointer truncate rounded-full bg-hover pr-9 pl-4 text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-primary md:text-sm"
        {...props}
      />
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4.5 -translate-y-1/2" />
    </span>
  );
}

export function PageHeader({
  title,
  hint,
  actions,
}: {
  title: ReactNode;
  hint?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-balance">{title}</h1>
        {hint && <p className="mt-1 max-w-2xl text-pretty text-muted-foreground">{hint}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
