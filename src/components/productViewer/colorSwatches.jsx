"use client";

/**
 * Row of color-variant swatches.
 * All swatches remain clickable so customers can inspect images/videos for every color;
 * out-of-stock colors display a subtle diagonal slash and disable the Add to Bag button when selected.
 */
function ColorSwatches({ variants, activeId, onSelect }) {
  if (!Array.isArray(variants) || variants.length === 0) return null;

  const activeVariant = variants.find((v) => v.id === activeId);
  const unavailableLabels = variants
    .filter((v) => v.available === false)
    .map((v) => v.label);

  return (
    <div className="flex flex-col gap-2 mt-5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Color{activeVariant ? ` — ${activeVariant.label}` : ""}
        </span>
        {unavailableLabels.length > 0 && (
          <span className="font-mono text-[10px] uppercase tracking-wider text-destructive font-semibold">
            {unavailableLabels.join(", ")} — Out of stock
          </span>
        )}
      </div>
      <div className="flex items-center gap-2.5">
        {variants.map((variant) => {
          const isActive = variant.id === activeId;
          const isAvailable = variant.available !== false;
          return (
            <button
              key={variant.id}
              type="button"
              title={
                isAvailable
                  ? variant.label
                  : `${variant.label} — Out of stock (click to preview)`
              }
              aria-label={
                isAvailable ? variant.label : `${variant.label} (Out of stock)`
              }
              onClick={() => onSelect?.(variant.id)}
              className={`relative h-8 w-8 rounded-full border-2 transition-all cursor-pointer ${
                isActive ? "border-primary scale-110 ring-2 ring-primary/30" : "border-border hover:border-primary/60"
              } ${!isAvailable ? "opacity-65" : ""}`}
              style={{ backgroundColor: variant.hex }}
            >
              {!isAvailable && (
                <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full pointer-events-none">
                  <span className="h-[150%] w-[1.5px] bg-destructive rotate-45" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ColorSwatches;
