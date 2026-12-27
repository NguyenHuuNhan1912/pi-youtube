"use client";

import { useId } from "react";
import { cn } from "cn";

/** A row of native radios styled as tiles, so keyboard support comes for free. */
export function ChoiceGroup<Value extends string>({
  label,
  showLabel = false,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  showLabel?: boolean;
  value: Value;
  options: { value: Value; label: string; lang?: string }[];
  onChange: (value: Value) => void;
  className?: string;
}) {
  const name = useId();

  return (
    <fieldset>
      <legend className={showLabel ? "mb-2 text-sm font-medium" : "sr-only"}>{label}</legend>
      <div className={cn("grid gap-2", className)}>
        {options.map((option) => (
          <label
            key={option.value}
            lang={option.lang}
            className="flex h-11 cursor-pointer items-center justify-center rounded-lg bg-hover px-3 text-sm transition-colors duration-150 hover:text-primary-text has-checked:bg-primary-soft has-checked:font-semibold has-checked:text-primary-soft-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span className="truncate">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
