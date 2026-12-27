import { cn } from "cn";

/** A native range input, so it works with keyboards and screen readers. */
export function Range({
  label,
  value,
  max,
  valueText,
  onChange,
  className,
}: {
  label: string;
  value: number;
  max: number;
  valueText?: string;
  onChange: (value: number) => void;
  className?: string;
}) {
  return (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={valueText}
      min={0}
      max={max || 1}
      step="any"
      value={Math.min(value, max || 1)}
      disabled={max <= 0}
      onChange={(event) => onChange(event.target.valueAsNumber)}
      className={cn("h-5 min-w-0 cursor-pointer accent-primary disabled:cursor-default", className)}
    />
  );
}
