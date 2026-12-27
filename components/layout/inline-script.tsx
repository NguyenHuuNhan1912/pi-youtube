"use client";

/**
 * Runs while the browser parses the server HTML. On the client the type is
 * inert, because React never executes scripts it renders and warns about them.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
