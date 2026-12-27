import { useTranslations } from "next-intl";

const CODES = ["denied", "expired", "failed"] as const;

export function AuthError({ code }: { code: string | null }) {
  const t = useTranslations("auth.errors");
  const known = CODES.find((entry) => entry === code);
  if (!known) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl bg-hover px-4 py-3 text-sm text-destructive">
      {t(known)}
    </p>
  );
}
