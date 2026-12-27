import { useTranslations } from "next-intl";
import { NoResultsIcon } from "@/components/icons";
import { StateView } from "@/components/states/state-view";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("state");

  return (
    <StateView
      icon={NoResultsIcon}
      title={t("notFoundTitle")}
      actions={
        <Button asChild>
          <Link href="/">{t("backHome")}</Link>
        </Button>
      }
    >
      {t("notFoundBody")}
    </StateView>
  );
}
