"use client";

import { Reorder, useDragControls } from "motion/react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ChevronDownIcon, ChevronUpIcon, MenuIcon } from "@/components/icons";
import { IconButton } from "./icon-button";

function Row({
  value,
  title,
  onMove,
  onDrop,
  children,
}: {
  value: string;
  title: string;
  onMove: (step: 1 | -1) => void;
  onDrop?: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("queue");
  const controls = useDragControls();

  return (
    <Reorder.Item
      value={value}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDrop}
      className="relative flex items-center rounded-xl bg-(--row-bg,var(--surface))"
    >
      <span
        aria-hidden
        title={t("drag")}
        onPointerDown={(event) => controls.start(event)}
        className="grid h-12 w-8 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground active:cursor-grabbing"
      >
        <MenuIcon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0 flex-col">
        <IconButton
          icon={ChevronUpIcon}
          label={t("moveUp", { title })}
          size="icon-xs"
          iconClassName="size-4.5"
          onClick={() => onMove(-1)}
        />
        <IconButton
          icon={ChevronDownIcon}
          label={t("moveDown", { title })}
          size="icon-xs"
          iconClassName="size-4.5"
          onClick={() => onMove(1)}
        />
      </div>
    </Reorder.Item>
  );
}

/** Drag by the handle, or use the arrow buttons from the keyboard. */
export function ReorderList<T>({
  items,
  keyOf,
  titleOf,
  onReorder,
  onDrop,
  children,
}: {
  items: T[];
  keyOf: (item: T) => string;
  titleOf: (item: T) => string;
  onReorder: (items: T[]) => void;
  /** After a drag ends or an arrow is pressed, with the moved item's key. */
  onDrop?: (key: string, order: string[]) => void;
  children: (item: T, index: number) => ReactNode;
}) {
  const keys = items.map(keyOf);
  const apply = (order: string[]) =>
    onReorder(order.flatMap((key) => items.find((item) => keyOf(item) === key) ?? []));

  return (
    <Reorder.Group axis="y" values={keys} onReorder={apply} className="flex flex-col gap-1">
      {items.map((item, index) => {
        const key = keyOf(item);
        return (
          <Row
            key={key}
            value={key}
            title={titleOf(item)}
            onDrop={onDrop && (() => onDrop(key, keys))}
            onMove={(step) => {
              const target = index + step;
              if (target < 0 || target >= keys.length) return;
              const order = keys.with(index, keys[target]).with(target, key);
              apply(order);
              onDrop?.(key, order);
            }}
          >
            {children(item, index)}
          </Row>
        );
      })}
    </Reorder.Group>
  );
}
