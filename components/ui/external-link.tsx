import type { ReactNode } from "react";

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-primary-text underline underline-offset-4 hover:no-underline"
    >
      {children}
    </a>
  );
}
