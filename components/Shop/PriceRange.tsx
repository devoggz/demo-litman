"use client";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";

type Props = {
  prices: number[];
  min: number;
  max: number;
  limit: number;
  onChange: (min: number, max: number) => void;
};

// The slider is cubed so cheaper items get most of the track
const STEPS = 1000;
const BARS = 40;
const toPosition = (price: number, limit: number) =>
  Math.round(Math.cbrt(price / limit) * STEPS);

function toPrice(position: number, limit: number) {
  if (position >= STEPS) return limit;
  const raw = limit * (position / STEPS) ** 3;
  const step = raw < 5000 ? 100 : raw < 20000 ? 500 : 1000;

  return Math.round(raw / step) * step;
}

// Two native range inputs share one track; only their thumbs take the pointer
const css = `
.price-thumb{position:absolute;inset:0;width:100%;height:100%;margin:0;background:none;appearance:none;-webkit-appearance:none;pointer-events:none;outline:none}
.price-thumb::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:32px;height:32px;border-radius:9999px;border:1px solid #ccc;cursor:grab;box-shadow:0 2px 8px rgba(0,0,0,.18);background:linear-gradient(#777,#777) 10px 50%/1px 10px no-repeat,linear-gradient(#777,#777) 15px 50%/1px 10px no-repeat,linear-gradient(#777,#777) 20px 50%/1px 10px no-repeat,#fff}
.price-thumb::-moz-range-thumb{pointer-events:auto;width:30px;height:30px;border-radius:9999px;border:1px solid #ccc;cursor:grab;box-shadow:0 2px 8px rgba(0,0,0,.18);background:linear-gradient(#777,#777) 9px 50%/1px 10px no-repeat,linear-gradient(#777,#777) 14px 50%/1px 10px no-repeat,linear-gradient(#777,#777) 19px 50%/1px 10px no-repeat,#fff}
.price-thumb:focus-visible::-webkit-slider-thumb{outline:2px solid currentColor;outline-offset:2px}
.price-thumb:focus-visible::-moz-range-thumb{outline:2px solid currentColor;outline-offset:2px}
`;

function PriceField({
  label,
  value,
  suffix,
  onCommit,
}: {
  label: string;
  value: number;
  suffix?: string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft) onCommit(Number(draft));
    setDraft(null);
  };

  return (
    <label className="block min-w-0 text-center">
      <span className="mb-1 block text-xs text-dark opacity-70">{label}</span>
      <span className="flex items-center justify-center gap-1 rounded-full border border-line px-3 py-2 text-sm font-semibold text-dark focus-within:ring-2 focus-within:ring-brand-neon">
        KES
        <input
          className="w-full min-w-0 border-0 bg-transparent p-0 text-sm font-semibold focus:outline-none focus:ring-0"
          inputMode="numeric"
          value={draft ?? value.toLocaleString("en-US") + (suffix ?? "")}
          onBlur={commit}
          onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
          onFocus={() => setDraft(String(value))}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
      </span>
    </label>
  );
}

export default function PriceRange({
  prices,
  min,
  max,
  limit,
  onChange,
}: Props) {
  const low = toPosition(min, limit);
  const high = toPosition(max, limit);

  const counts = Array<number>(BARS).fill(0);

  for (const price of prices)
    counts[
      Math.min(BARS - 1, Math.floor((toPosition(price, limit) / STEPS) * BARS))
    ]++;
  const tallest = Math.max(1, ...counts);

  return (
    <div>
      <style>{css}</style>
      <h4 className="flex items-center gap-2 text-sm font-semibold text-dark">
        <SlidersHorizontal aria-hidden className="h-4 w-4" />
        Price range
      </h4>

      <div aria-hidden className="mx-4 mt-4 flex h-16 items-end gap-px">
        {counts.map((count, i) => {
          const centre = ((i + 0.5) / BARS) * STEPS;

          return (
            <span
              key={i}
              className={`flex-1 rounded-t-sm ${
                centre >= low && centre <= high
                  ? "bg-brand-neon"
                  : "bg-dark opacity-15"
              }`}
              style={{
                height: count
                  ? `${Math.max(8, Math.sqrt(count / tallest) * 100)}%`
                  : 0,
              }}
            />
          );
        })}
      </div>

      <div className="relative h-8 -translate-y-4 text-dark">
        <div className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2">
          <div className="h-full bg-dark opacity-15" />
          <div
            className="absolute inset-y-0 bg-brand-neon"
            style={{
              left: `${low / 10}%`,
              right: `${100 - high / 10}%`,
            }}
          />
        </div>
        <input
          aria-label="Minimum price"
          aria-valuetext={`KES ${min}`}
          className="price-thumb"
          max={STEPS}
          min={0}
          style={{ zIndex: low > STEPS / 2 ? 2 : 1 }}
          type="range"
          value={low}
          onChange={(e) =>
            onChange(Math.min(toPrice(Number(e.target.value), limit), max), max)
          }
        />
        <input
          aria-label="Maximum price"
          aria-valuetext={`KES ${max}`}
          className="price-thumb"
          max={STEPS}
          min={0}
          style={{ zIndex: low > STEPS / 2 ? 1 : 2 }}
          type="range"
          value={high}
          onChange={(e) =>
            onChange(min, Math.max(toPrice(Number(e.target.value), limit), min))
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <PriceField
          label="Minimum"
          value={min}
          onCommit={(v) => onChange(Math.min(v, max), max)}
        />
        <PriceField
          label="Maximum"
          suffix={max >= limit ? "+" : ""}
          value={max}
          onCommit={(v) => onChange(min, Math.min(Math.max(v, min), limit))}
        />
      </div>
    </div>
  );
}
