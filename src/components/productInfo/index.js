"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    ShoppingBag,
    Truck,
    RotateCcw,
    ShieldCheck,
    Minus,
    Plus,
    Terminal,
    Glasses,
    PackageX,
} from "lucide-react";
import ColorSwatches from "../productViewer/colorSwatches";
import TryItOnModal from "../tryOn/tryItOnModal";
import { useAdmin } from "@/lib/adminContext";

function ProductInfo({ product, onAddToCart, activeVariantId, onVariantSelect }) {
    const [quantity, setQuantity] = useState(1);
    const [tryOnOpen, setTryOnOpen] = useState(false);
    const addButtonRef = useRef(null);
    const { isOutOfStock } = useAdmin();
    const activeVariant = product?.variants?.find((v) => v.id === activeVariantId);
    const outOfStock =
        isOutOfStock(product?.collectionId, product?.variants) ||
        activeVariant?.available === false;

    return (
        <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex w-fit items-center rounded-none bg-muted px-3 py-1 text-xs uppercase tracking-[0.15em] text-accent font-medium">
                    {product?.category}
                </span>
                {outOfStock && (
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-none bg-destructive/15 border border-destructive/40 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-destructive">
                        <PackageX className="h-3.5 w-3.5" />
                        Out of Stock
                    </span>
                )}
            </div>

            <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold uppercase tracking-tight text-foreground mt-4">{product?.title}</h1>
            <p className="font-mono text-xl sm:text-2xl text-primary font-bold mt-2">{product?.price}</p>

            <ColorSwatches
                variants={product?.variants}
                activeId={activeVariantId}
                onSelect={onVariantSelect}
            />

            <p className="text-muted-foreground leading-relaxed mt-5 text-sm sm:text-base">
                {product?.description || (
                    <>
                        Meet the {product?.title} — thoughtfully designed within our{" "}
                        <em className="font-serif not-italic md:italic">{product?.category?.toLowerCase()}</em>{" "}
                        range, made to look good and hold up to everyday use.
                    </>
                )}
            </p>

            <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-3 mt-7">
                <div className="flex items-center justify-center border border-border rounded-none w-fit">
                    <button
                        disabled={outOfStock}
                        className="h-11 w-11 flex items-center justify-center hover:text-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                    >
                        <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center font-medium">{quantity}</span>
                    <button
                        disabled={outOfStock}
                        className="h-11 w-11 flex items-center justify-center hover:text-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                        onClick={() => setQuantity((q) => q + 1)}
                        aria-label="Increase quantity"
                    >
                        <Plus className="h-4 w-4" />
                    </button>
                </div>

                <Button
                    ref={addButtonRef}
                    disabled={outOfStock}
                    variant={outOfStock ? "secondary" : "default"}
                    className="h-11 flex-1 text-base gap-2"
                    onClick={() => !outOfStock && onAddToCart(quantity, addButtonRef.current)}
                >
                    {outOfStock ? (
                        <>
                            <PackageX className="h-4 w-4" />
                            Out of Stock
                        </>
                    ) : (
                        <>
                            <ShoppingBag className="h-4 w-4" />
                            Add to Bag
                        </>
                    )}
                </Button>
            </div>

            {product?.tryOn?.enabled && (
                <Button
                    variant="outline"
                    className="h-11 w-full mt-3 gap-2"
                    onClick={() => setTryOnOpen(true)}
                >
                    <Glasses className="h-4 w-4" />
                    Try it on yourself
                </Button>
            )}

            <TryItOnModal
                open={tryOnOpen}
                onOpenChange={setTryOnOpen}
                modelUrl={product?.tryOn?.modelUrl}
                frameColor={activeVariant?.hex}
            />

            <div className="flex flex-wrap gap-2 mt-8">
                <span className="inline-flex items-center gap-1.5 rounded-none bg-muted px-3.5 py-2 text-xs text-muted-foreground">
                    <Truck className="h-3.5 w-3.5 text-accent" />
                    Free shipping
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-none bg-muted px-3.5 py-2 text-xs text-muted-foreground">
                    <RotateCcw className="h-3.5 w-3.5 text-accent" />
                    30-day returns
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-none bg-muted px-3.5 py-2 text-xs text-muted-foreground">
                    <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                    Secure checkout
                </span>
            </div>

            {Array.isArray(product?.features) && product.features.length > 0 && (
                <div className="mt-8 pt-6 border-t border-border">
                    <h2 className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-secondary mb-3">
                        <Terminal className="h-3.5 w-3.5" />
                        Spec sheet
                    </h2>
                    <ul className="space-y-2 font-mono text-xs sm:text-sm text-foreground/80">
                        {product.features.map((feature, index) => (
                            <li key={index} className="flex gap-2">
                                <span className="text-primary shrink-0">{">"}</span>
                                {feature}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}

export default ProductInfo;
