import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import {
  getResumeFontSizeInPoints,
  maxBodyLineHeight,
  minBodyLineHeight,
} from "@/lib/templates";

type FormatFieldProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
};

export function FormatSliderField({
  label,
  value,
  min,
  max,
  step,
  suffix,
  displayMultiplier = 1,
  displayPrecision = 0,
  onChange,
}: FormatFieldProps & {
  min: number;
  max: number;
  step: number;
  suffix: string;
  displayMultiplier?: number;
  displayPrecision?: number;
}) {
  // Keep the unrounded slider value until the user actually edits the text.
  const [draft, setDraft] = useState<string | null>(null);
  const displayValue = Number(
    (value * displayMultiplier).toFixed(displayPrecision),
  );

  function commit() {
    setDraft(null);
    if (!draft?.trim()) return;
    const parsed = Number(draft) / displayMultiplier;
    if (!Number.isFinite(parsed)) return;

    const clamped = Math.min(max, Math.max(min, parsed));
    const next = Number(
      (Math.round((clamped - min) / step) * step + min).toFixed(2),
    );
    onChange(next);
  }

  return (
    <div className="grid gap-2 py-1">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-foreground">{label}</span>
        <div className="flex items-center gap-0.5">
          <Input
            aria-label={label}
            inputMode="decimal"
            value={draft ?? displayValue}
            className="h-7 w-14 rounded-md border-0 bg-muted/60 px-1.5 py-0 text-center text-sm tabular-nums text-muted-foreground shadow-none focus-visible:border-transparent focus-visible:ring-1"
            onBlur={commit}
            onChange={(event) => {
              const next = event.currentTarget.value;
              if (/^\d*\.?\d*$/.test(next)) setDraft(next);
            }}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                // Enter also confirms the displayed value (e.g. unifying page margins).
                if (draft === null) onChange(value);
                event.currentTarget.blur();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                setDraft(null);
              }
            }}
          />
          <span className="text-sm tabular-nums text-muted-foreground">
            {suffix}
          </span>
        </div>
      </div>
      <Slider
        className="[&_[data-slot=slider-thumb]]:size-3.5 [&_[data-slot=slider-track]]:h-1.5 [&_[data-slot=slider-track]]:bg-muted/70"
        min={min}
        max={max}
        step={step}
        value={[value]}
        thumbProps={{
          "aria-label": label,
          "aria-valuetext": `${displayValue} ${suffix}`,
        }}
        onValueChange={([next]) => {
          if (typeof next === "number" && next !== value) onChange(next);
        }}
      />
    </div>
  );
}

export function LineSpacingField({
  fontSize,
  ...props
}: FormatFieldProps & { fontSize: number }) {
  return (
    <FormatSliderField
      {...props}
      min={minBodyLineHeight}
      max={maxBodyLineHeight}
      step={0.05}
      suffix="pt"
      displayMultiplier={getResumeFontSizeInPoints(fontSize)}
      displayPrecision={1}
    />
  );
}
