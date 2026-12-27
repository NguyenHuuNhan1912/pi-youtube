/** Only same-origin paths survive; everything else becomes the home page. */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value?.startsWith("/")) return "/";
  try {
    const base = "http://internal.invalid";
    const url = new URL(value, base);
    if (url.origin !== base || url.pathname.startsWith("/api/")) return "/";
    // A path such as "/.//evil.example" normalizes to a protocol-relative URL.
    if (url.pathname.startsWith("//")) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}

export function withParam(path: string, name: string, value: string) {
  const [pathname, search] = path.split("?");
  const params = new URLSearchParams(search);
  params.set(name, value);
  return `${pathname}?${params}`;
}
