import { notFound } from "next/navigation";

/** Unknown URLs get the localized 404 page instead of Next's default one. */
export default function UnknownPage() {
  notFound();
}
