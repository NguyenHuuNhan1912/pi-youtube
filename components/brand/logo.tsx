import { cn } from "cn";

/** The π mark: its left leg is a music note. Keep in step with app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn(
        "size-8 shrink-0 rounded-[30%] bg-linear-to-br from-primary-hover to-[color-mix(in_oklab,var(--primary),black_25%)] text-white",
        className,
      )}
    >
      <g fill="none" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 12.4C8 10.4 9.6 9.7 11.6 9.7H25.2" />
        <path d="M20.8 10v8.6c0 2.6 1.1 3.9 3.7 3.5M13.4 10v11" />
      </g>
      <ellipse cx="10.7" cy="21.4" rx="4.3" ry="3.4" transform="rotate(-18 10.7 21.4)" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="text-[0.95rem] font-bold tracking-tight whitespace-nowrap">
        Pi <span className="text-primary-text">YouTube</span>
      </span>
    </span>
  );
}
