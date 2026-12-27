"use client";

import { useTranslations } from "next-intl";
import { type ComponentProps, type ReactNode, useState } from "react";
import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "./dialog";

/** Asks before doing something that cannot be undone. */
export function ConfirmButton({
  title,
  question,
  confirmLabel,
  onConfirm,
  children,
  ...props
}: ComponentProps<typeof Button> & {
  title: string;
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("common");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" {...props}>
          {children}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="rounded-2xl sm:max-w-md">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{question}</DialogDescription>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setOpen(false);
              onConfirm();
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
