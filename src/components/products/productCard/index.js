"use client";
import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { Plus, ImageOff, PackageX } from "lucide-react";
import { useAddToCart } from "@/lib/useAddToCart";
import { useAdmin } from "@/lib/adminContext";
import { cn } from "@/lib/utils";

// collectionId is passed down from product objects (originally defined in productMetadata.js or categoryCatalog.js)
const ProductCard = ({ collectionId, title, price, cover, variants, onClick, priority }) => {
  const [isMounted, setIsMounted] = useState(false);
  const imageWrapperRef = useRef(null);
  const addProductToCart = useAddToCart();
  const { isOutOfStock, isVariantOutOfStock } = useAdmin();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const outOfStock = isMounted && isOutOfStock(collectionId, variants);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (outOfStock) return;
    const numericPrice = parseFloat(price.replace(/[$,]/g, ""));
    addProductToCart({
      product: {
        // collectionId used as the unique product ID in the cart store
        id: collectionId,
        title,
        price: numericPrice,
        image: cover?.url || null,
        type: cover?.type || "image",
      },
      sourceEl: imageWrapperRef.current,
    });
  };

  if (!isMounted) {
    return null;
  }

  return (
    <div
      className={cn(
        "group relative bg-card border p-2 sm:p-3 transition-colors",
        outOfStock ? "border-destructive/40" : "border-border hover:border-primary"
      )}
    >
      <div
        ref={imageWrapperRef}
        onClick={onClick}
        className="image-wrapper cursor-pointer relative"
      >
        {cover?.type === "video" ? (
          <video
            src={cover.url}
            className="w-full h-full object-cover"
            autoPlay
            loop
            muted
            playsInline
          />
        ) : cover?.url ? (
          <Image
            width={1024}
            height={1024}
            src={cover.url}
            alt={title}
            priority={priority}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground bg-muted">
            <ImageOff className="h-6 w-6" />
            <span className="text-xs">Coming soon</span>
          </div>
        )}

        {/* Out of Stock Badge — keeps Umber media visible underneath */}
        {outOfStock && (
          <span className="absolute top-2 left-2 z-10 px-2 py-1 bg-neutral-950/90 text-red-400 border border-red-500/50 font-mono text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">
            Out of Stock
          </span>
        )}

        {outOfStock ? (
          <span
            aria-label={`${title} is out of stock`}
            className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 h-9 w-9 sm:h-10 sm:w-10 bg-neutral-900/85 text-red-400 border border-red-500/40 flex items-center justify-center cursor-not-allowed"
            title="Out of Stock"
          >
            <PackageX className="h-4 w-4" />
          </span>
        ) : (
          <button
            onClick={handleAddToCart}
            aria-label={`Add ${title} to cart`}
            className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 h-9 w-9 sm:h-10 sm:w-10 bg-primary text-primary-foreground flex items-center justify-center hover:bg-accent transition-colors md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 duration-300"
          >
            <Plus className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </button>
        )}
      </div>

      <div onClick={onClick} className="cursor-pointer px-1 sm:px-1.5 pt-2.5 sm:pt-3 pb-1">
        <h3 className="font-serif text-sm md:text-base font-bold uppercase tracking-tight text-foreground truncate">
          {title}
        </h3>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <p className="font-mono text-sm text-primary font-bold">{price}</p>
          {outOfStock ? (
            <span className="font-mono text-[10px] uppercase tracking-wider text-destructive font-bold">
              Unavailable
            </span>
          ) : (
            Array.isArray(variants) &&
            variants.length > 0 && (
              <div className="flex items-center gap-1" aria-label="Available colors">
                {variants.map((variant) => {
                  const variantOut = isVariantOutOfStock(
                    collectionId,
                    variant.id,
                    variant.available
                  );
                  return (
                    <span
                      key={variant.id}
                      title={`${variant.label} — ${variantOut ? "Out of stock" : "In stock"}`}
                      className={cn(
                        "relative h-3 w-3 rounded-full border border-border",
                        variantOut && "opacity-30"
                      )}
                      style={{ backgroundColor: variant.hex }}
                    >
                      {variantOut && (
                        <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">
                          <span className="h-[140%] w-[1px] bg-destructive rotate-45" />
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
