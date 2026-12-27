import type { ReactNode } from "react";
import type { AppIcon } from "@/components/icons";

/** Shared layout for empty, error and not-available states. */
export function StateView({
  icon: Icon,
  title,
  children,
  actions,
  headingLevel: Heading = "h1",
}: {
  icon: AppIcon;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  headingLevel?: "h1" | "h2";
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-20 text-center md:py-28">
      <Icon className="size-14 text-primary-text" />
      <Heading className="mt-5 text-xl font-semibold tracking-tight text-balance">
        {title}
      </Heading>
      {children && (
        <div className="mt-2 text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
          {children}
        </div>
      )}
      {actions && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>
      )}
    </div>
  );
}
