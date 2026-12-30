"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  PackageCheck,
  PackageX,
  Search,
  ImageOff,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Store,
  Layers,
  Film,
  Box,
  FileText,
  Palette,
  SlidersHorizontal,
} from "lucide-react";
import { getProducts } from "@/lib/shopData";
import { useAdmin } from "@/lib/adminContext";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const STOCK_FILTERS = [
  { id: "all", label: "All" },
  { id: "in-stock", label: "In Stock" },
  { id: "partial", label: "Partial Colors" },
  { id: "out-of-stock", label: "Out of Stock" },
];

/**
 * Counts media assets loaded from Umber ADN for display on each admin card.
 */
function summarizeUmberAssets(product) {
  const thumbnails = Array.isArray(product?.thumbnails) ? product.thumbnails : [];
  const hasVideo =
    product?.cover?.type === "video" ||
    thumbnails.some((t) => t?.type === "video");
  const has3D = thumbnails.some((t) => t?.type === "model");
  const hasPdf =
    Boolean(product?.pdfUrl) || thumbnails.some((t) => t?.type === "pdf");
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  const totalCount =
    thumbnails.length > 0 ? thumbnails.length : product?.cover?.url ? 1 : 0;

  return { totalCount, hasVideo, has3D, hasPdf, variants };
}

/**
 * Modal allowing the admin to choose between marking an entire multi-color product
 * out of stock or muting individual color variants (e.g. Tortoise Brown only).
 */
function VariantStockDialog({
  product,
  open,
  onOpenChange,
  initialWholeOutOfStock,
  initialDisabledVariantIds,
  onSave,
}) {
  const [scope, setScope] = useState("colors");
  const [disabledVariantIds, setDisabledVariantIds] = useState([]);

  const variants = useMemo(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product]
  );

  // Sync local draft state whenever dialog opens for a product
  useEffect(() => {
    if (!open || !product) return;
    if (initialWholeOutOfStock) {
      setScope("all");
      setDisabledVariantIds(variants.map((v) => v.id));
    } else {
      setScope("colors");
      setDisabledVariantIds(initialDisabledVariantIds || []);
    }
  }, [open, product, initialWholeOutOfStock, initialDisabledVariantIds, variants]);

  if (!product) return null;

  const toggleVariant = (variantId) => {
    setScope("colors");
    setDisabledVariantIds((prev) =>
      prev.includes(variantId)
        ? prev.filter((id) => id !== variantId)
        : [...prev, variantId]
    );
  };

  const handleSelectAllScope = () => {
    setScope("all");
    setDisabledVariantIds(variants.map((v) => v.id));
  };

  const handleRestoreAllInModal = () => {
    setScope("colors");
    setDisabledVariantIds([]);
  };

  const handleApply = () => {
    const allColorsChecked =
      variants.length > 0 && disabledVariantIds.length === variants.length;
    onSave(product, {
      wholeProductOutOfStock: scope === "all" || allColorsChecked,
      variantIds: scope === "all" ? [] : disabledVariantIds,
    });
    onOpenChange(false);
  };

  const availableCount =
    scope === "all"
      ? 0
      : Math.max(0, variants.length - disabledVariantIds.length);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-none border-primary/50 bg-card p-6">
        <DialogHeader>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] text-secondary font-semibold">
            <Palette className="w-3.5 h-3.5 text-primary" />
            <span>MULTI-COLOR STOCK CONTROL ({variants.length} COLORS)</span>
          </div>
          <DialogTitle className="font-serif text-xl font-bold uppercase tracking-tight text-foreground pt-1">
            {product.title}
          </DialogTitle>
          <DialogDescription className="font-mono text-xs text-muted-foreground leading-relaxed">
            This product has {variants.length} colors loaded from Umber. Mark the entire product out of stock, or mute only specific color(s) while keeping others active.
          </DialogDescription>
        </DialogHeader>

        {/* Scope Selector: Whole Product vs Specific Colors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
          <button
            type="button"
            onClick={handleSelectAllScope}
            className={cn(
              "p-3 border text-left transition-colors cursor-pointer",
              scope === "all"
                ? "border-destructive bg-destructive/10"
                : "border-border bg-background hover:border-destructive/50"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
                Entire Product
              </span>
              <PackageX
                className={cn(
                  "w-4 h-4",
                  scope === "all" ? "text-destructive" : "text-muted-foreground"
                )}
              />
            </div>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              Mark all {variants.length} colors out of stock
            </p>
          </button>

          <button
            type="button"
            onClick={() => setScope("colors")}
            className={cn(
              "p-3 border text-left transition-colors cursor-pointer",
              scope === "colors"
                ? "border-primary bg-primary/10"
                : "border-border bg-background hover:border-primary/50"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-foreground">
                Specific Colors
              </span>
              <SlidersHorizontal
                className={cn(
                  "w-4 h-4",
                  scope === "colors" ? "text-primary" : "text-muted-foreground"
                )}
              />
            </div>
            <p className="font-mono text-[11px] text-muted-foreground mt-1">
              Mute selected color(s) only ({availableCount}/{variants.length} active)
            </p>
          </button>
        </div>

        {/* Individual Color Variant Rows */}
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {variants.map((variant) => {
            const isMarkedOut =
              scope === "all" || disabledVariantIds.includes(variant.id);
            const variantImage = variant?.cover?.url || product?.cover?.url;

            return (
              <div
                key={variant.id}
                onClick={() => toggleVariant(variant.id)}
                className={cn(
                  "flex items-center justify-between gap-3 p-3 border transition-colors cursor-pointer",
                  isMarkedOut
                    ? "border-destructive/50 bg-destructive/[0.04]"
                    : "border-border bg-background hover:border-primary/60"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Live Umber asset preview for this color */}
                  <div className="relative h-12 w-12 shrink-0 bg-muted border border-border overflow-hidden">
                    {variantImage ? (
                      <Image
                        src={variantImage}
                        alt={variant.label}
                        width={96}
                        height={96}
                        unoptimized
                        className={cn(
                          "w-full h-full object-cover transition-all",
                          isMarkedOut && "opacity-45 grayscale"
                        )}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        <ImageOff className="w-4 h-4" />
                      </div>
                    )}
                  </div>

                  {/* Color Swatch & Name */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "relative h-4 w-4 rounded-full border border-border shrink-0",
                          isMarkedOut && "opacity-40"
                        )}
                        style={{ backgroundColor: variant.hex }}
                      >
                        {isMarkedOut && (
                          <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">
                            <span className="h-[140%] w-[1.5px] bg-destructive rotate-45" />
                          </span>
                        )}
                      </span>
                      <span className="font-serif text-sm font-bold uppercase tracking-tight text-foreground truncate">
                        {variant.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 font-mono text-[10px] text-muted-foreground">
                      <span>{variant.collectionId}</span>
                      <span>•</span>
                      <span
                        className={cn(
                          "font-bold uppercase",
                          isMarkedOut ? "text-destructive" : "text-emerald-600"
                        )}
                      >
                        {isMarkedOut ? "Out of Stock (Muted)" : "In Stock"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Out of Stock Toggle */}
                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="hidden xs:inline font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {isMarkedOut ? "Out" : "Active"}
                  </span>
                  <Switch
                    checked={isMarkedOut}
                    onCheckedChange={() => toggleVariant(variant.id)}
                    aria-label={`Mark ${variant.label} out of stock`}
                    className="data-[state=checked]:bg-destructive"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-border">
          <Button
            type="button"
            variant="ghost"
            onClick={handleRestoreAllInModal}
            className="rounded-none font-mono text-xs uppercase tracking-wider text-emerald-700 hover:text-emerald-800 hover:bg-emerald-500/10 sm:mr-auto"
          >
            Mark All In Stock
          </Button>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-none font-mono text-xs uppercase tracking-wider"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApply}
              className="rounded-none font-mono text-xs font-bold uppercase tracking-wider"
            >
              Apply Stock Status
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Single Admin Inventory Card showing live Umber ADN media assets,
 * color variant indicators, and stock toggle controls.
 */
function AdminProductCard({
  product,
  wholeOutOfStock,
  isPartialOutOfStock,
  disabledVariantIds,
  onToggleSingleStock,
  onOpenVariantModal,
}) {
  const assetSummary = summarizeUmberAssets(product);
  const hasVariants = assetSummary.variants.length > 0;
  const effectiveOutOfStock = wholeOutOfStock;
  const slug = product?.title
    ? encodeURIComponent(product.title.trim().replace(/\s+/g, "-"))
    : encodeURIComponent(product?.collectionId || "");

  const statusLabel = effectiveOutOfStock
    ? "Out of Stock"
    : isPartialOutOfStock
      ? `Partial (${assetSummary.variants.length - disabledVariantIds.length}/${assetSummary.variants.length} Left)`
      : "In Stock";

  const statusStyles = effectiveOutOfStock
    ? "bg-neutral-950/90 text-red-400 border-red-500/60"
    : isPartialOutOfStock
      ? "bg-neutral-950/90 text-amber-300 border-amber-500/60"
      : "bg-neutral-950/80 text-emerald-400 border-emerald-500/50";

  return (
    <article
      className={cn(
        "group relative flex flex-col bg-card border transition-colors",
        effectiveOutOfStock
          ? "border-destructive/50 bg-destructive/[0.02]"
          : isPartialOutOfStock
            ? "border-amber-500/60 bg-amber-500/[0.02]"
            : "border-border hover:border-primary/70"
      )}
    >
      {/* Product Media Preview (Umber ADN asset stays visible in all states) */}
      <div className="relative aspect-square w-full bg-muted overflow-hidden border-b border-border">
        {product?.cover?.type === "video" && product?.cover?.url ? (
          <video
            src={product.cover.url}
            className="w-full h-full object-cover transition-all duration-300"
            autoPlay
            loop
            muted
            playsInline
          />
        ) : product?.cover?.url ? (
          <Image
            src={product.cover.url}
            alt={product.title}
            width={800}
            height={800}
            unoptimized
            className="w-full h-full object-cover transition-all duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="h-7 w-7" />
            <span className="font-mono text-[11px] uppercase tracking-wider">
              No Umber asset
            </span>
          </div>
        )}

        {/* Top-Left Stock Status Badge */}
        <span
          className={cn(
            "absolute top-2.5 left-2.5 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest border backdrop-blur-sm",
            statusStyles
          )}
        >
          {statusLabel}
        </span>

        {/* Top-Right Umber Asset Counter */}
        <span className="absolute top-2.5 right-2.5 px-2 py-1 bg-background/90 border border-border font-mono text-[10px] font-semibold text-foreground uppercase tracking-wider backdrop-blur-sm">
          {assetSummary.totalCount}{" "}
          {assetSummary.totalCount === 1 ? "Asset" : "Assets"}
        </span>

        {/* Bottom-Left Asset Type Capability Pills */}
        {(assetSummary.hasVideo ||
          assetSummary.has3D ||
          assetSummary.hasPdf ||
          hasVariants) && (
          <div className="absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-1">
            {assetSummary.hasVideo && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-neutral-950/80 text-white font-mono text-[9px] uppercase tracking-wider">
                <Film className="w-2.5 h-2.5 text-primary" />
                Video
              </span>
            )}
            {assetSummary.has3D && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-neutral-950/80 text-white font-mono text-[9px] uppercase tracking-wider">
                <Box className="w-2.5 h-2.5 text-secondary" />
                3D
              </span>
            )}
            {assetSummary.hasPdf && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-neutral-950/80 text-white font-mono text-[9px] uppercase tracking-wider">
                <FileText className="w-2.5 h-2.5 text-red-400" />
                PDF
              </span>
            )}
            {hasVariants && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-neutral-950/80 text-white font-mono text-[9px] uppercase tracking-wider">
                <Palette className="w-2.5 h-2.5 text-amber-300" />
                {assetSummary.variants.length} Colors
              </span>
            )}
          </div>
        )}
      </div>

      {/* Product Details & Inventory Action */}
      <div className="flex flex-1 flex-col justify-between p-4 gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="px-2 py-0.5 bg-muted border border-border font-mono text-[10px] uppercase tracking-widest text-secondary font-semibold">
              {product.category}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground truncate">
              {product.collectionId}
            </span>
          </div>

          <h3 className="font-serif text-sm sm:text-base font-bold uppercase tracking-tight text-foreground line-clamp-1">
            {product.title}
          </h3>
          <p className="font-mono text-sm font-bold text-primary mt-0.5">
            {product.price}
          </p>

          {/* Per-Color Availability Indicator for Multi-Color Products */}
          {hasVariants && (
            <div className="mt-2.5 pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {assetSummary.variants.map((variant) => {
                  const isMuted =
                    effectiveOutOfStock ||
                    disabledVariantIds.includes(variant.id);
                  return (
                    <span
                      key={variant.id}
                      title={`${variant.label} — ${isMuted ? "Out of Stock" : "In Stock"}`}
                      className={cn(
                        "relative h-4 w-4 rounded-full border border-border transition-opacity",
                        isMuted && "opacity-35"
                      )}
                      style={{ backgroundColor: variant.hex }}
                    >
                      {isMuted && (
                        <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">
                          <span className="h-[140%] w-[1.5px] bg-destructive rotate-45" />
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">
                {assetSummary.variants.length} colors
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-border/70">
          {hasVariants ? (
            <button
              type="button"
              onClick={() => onOpenVariantModal(product)}
              className={cn(
                "w-full h-10 px-3 inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer",
                effectiveOutOfStock
                  ? "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white"
                  : isPartialOutOfStock
                    ? "border-amber-600/50 bg-amber-500/10 text-amber-700 hover:bg-amber-600 hover:text-white"
                    : "border-primary/50 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
              )}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>Manage Colors / Stock</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onToggleSingleStock(product)}
              className={cn(
                "w-full h-10 px-3 inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer",
                effectiveOutOfStock
                  ? "border-emerald-600/50 bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                  : "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white"
              )}
            >
              {effectiveOutOfStock ? (
                <>
                  <PackageCheck className="w-4 h-4 shrink-0" />
                  <span>Mark In Stock</span>
                </>
              ) : (
                <>
                  <PackageX className="w-4 h-4 shrink-0" />
                  <span>Mark Out of Stock</span>
                </>
              )}
            </button>
          )}

          <Link
            href={`/products/${slug}`}
            className="inline-flex items-center justify-center gap-1.5 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground hover:text-primary transition-colors"
          >
            <span>Preview Product Page</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * Storefront Admin Panel Dashboard
 * Displays all products and live media assets hydrated from Umber Cloud ADN,
 * enabling both product-level and color-variant-level Out-of-Stock management.
 */
export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("all");
  const [variantModalProduct, setVariantModalProduct] = useState(null);

  const {
    isOutOfStock,
    getOutOfStockVariantIds,
    hasPartialVariantOutOfStock,
    setProductStockConfig,
    toggleStockStatus,
    clearAllOutOfStock,
    outOfStockCount,
    switchToCustomerView,
  } = useAdmin();
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;
    async function loadCatalog() {
      try {
        const data = await getProducts();
        if (isMounted) {
          setProducts(data);
        }
      } catch (err) {
        console.error("[AdminDashboard] Failed to load Umber catalog:", err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    loadCatalog();
    return () => {
      isMounted = false;
    };
  }, []);

  // Derive category filter options dynamically from loaded catalog
  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(unique)];
  }, [products]);

  // Aggregate total Umber assets loaded across all products
  const totalUmberAssets = useMemo(() => {
    return products.reduce((acc, product) => {
      const count = Array.isArray(product.thumbnails)
        ? product.thumbnails.length
        : product.cover?.url
          ? 1
          : 0;
      return acc + count;
    }, 0);
  }, [products]);

  // Count full out-of-stock + partial out-of-stock items accurately across catalog
  const stockSummary = useMemo(() => {
    let fullOutCount = 0;
    let partialCount = 0;

    for (const product of products) {
      if (isOutOfStock(product.collectionId, product.variants)) {
        fullOutCount += 1;
      } else if (
        hasPartialVariantOutOfStock(product.collectionId, product.variants)
      ) {
        partialCount += 1;
      }
    }

    return {
      fullOutCount,
      partialCount,
      inStockCount: Math.max(0, products.length - fullOutCount),
    };
  }, [products, isOutOfStock, hasPartialVariantOutOfStock]);

  // Filter visible inventory items by search query, category, and stock status
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const out = isOutOfStock(product.collectionId, product.variants);
      const partial = hasPartialVariantOutOfStock(
        product.collectionId,
        product.variants
      );

      if (stockFilter === "in-stock" && out) return false;
      if (stockFilter === "partial" && !partial) return false;
      if (stockFilter === "out-of-stock" && !out) return false;

      if (
        selectedCategory !== "All" &&
        product.category?.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }

      if (query) {
        const searchable = `${product.title} ${product.collectionId} ${product.category}`.toLowerCase();
        if (!searchable.includes(query)) return false;
      }

      return true;
    });
  }, [
    products,
    searchQuery,
    selectedCategory,
    stockFilter,
    isOutOfStock,
    hasPartialVariantOutOfStock,
  ]);

  const handleToggleSingleStock = (product) => {
    const nextOutOfStock = toggleStockStatus(product.collectionId);
    toast({
      title: nextOutOfStock ? "Marked Out of Stock" : "Restored In Stock",
      description: `${product.title} (${product.collectionId}) is now ${
        nextOutOfStock ? "Out of Stock" : "In Stock"
      } on customer view.`,
    });
  };

  const handleSaveVariantConfig = (
    product,
    { wholeProductOutOfStock, variantIds }
  ) => {
    setProductStockConfig(product.collectionId, {
      wholeProductOutOfStock,
      variantIds,
    });

    if (wholeProductOutOfStock) {
      toast({
        title: "Entire Product Marked Out of Stock",
        description: `All colors of ${product.title} are now muted and out of stock on customer view.`,
      });
    } else if (variantIds.length > 0) {
      const labels = (product.variants || [])
        .filter((v) => variantIds.includes(v.id))
        .map((v) => v.label)
        .join(", ");
      toast({
        title: "Color Availability Updated",
        description: `${product.title}: ${labels} marked Out of Stock (other colors remain available).`,
      });
    } else {
      toast({
        title: "All Colors Restored In Stock",
        description: `All color variants of ${product.title} are now available.`,
      });
    }
  };

  const handleRestoreAll = () => {
    clearAllOutOfStock();
    toast({
      title: "Inventory Reset",
      description: "All products and color variants have been restored In Stock.",
    });
  };

  return (
    <div className="mt-16 pt-2 mb-20 max-w-7xl mx-auto w-full">
      {/* Header Banner */}
      <section className="relative border border-primary/50 bg-card p-6 sm:p-8 mb-8">
        <div className="absolute -top-px -left-px h-4 w-4 border-t-2 border-l-2 border-primary" />
        <div className="absolute -top-px -right-px h-4 w-4 border-t-2 border-r-2 border-primary" />
        <div className="absolute -bottom-px -left-px h-4 w-4 border-b-2 border-l-2 border-primary" />
        <div className="absolute -bottom-px -right-px h-4 w-4 border-b-2 border-r-2 border-primary" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-secondary font-semibold">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>ADMIN CONSOLE // UMBER ADN INVENTORY</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight text-foreground mt-2">
              Product Stock Management
            </h1>
            <p className="font-mono text-xs sm:text-sm text-muted-foreground mt-2 max-w-2xl leading-relaxed">
              Live product collections and media assets synced from Umber Cloud. Mark an entire item out of stock, or mute specific color variants while keeping assets visible.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {outOfStockCount > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={handleRestoreAll}
                className="rounded-none font-mono text-xs uppercase tracking-wider gap-2 h-10"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Restore All In Stock
              </Button>
            )}
            <Button
              type="button"
              onClick={switchToCustomerView}
              className="rounded-none font-mono text-xs font-bold uppercase tracking-wider gap-2 h-10"
            >
              <Store className="w-4 h-4" />
              Switch to Customer View
            </Button>
          </div>
        </div>

        {/* KPI Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-border">
          <div className="border border-border bg-background/70 p-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Total Products
            </span>
            <p className="font-serif text-2xl font-bold text-foreground mt-1">
              {loading ? "..." : products.length}
            </p>
          </div>
          <div className="border border-border bg-background/70 p-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-600 font-semibold">
              In Stock
            </span>
            <p className="font-serif text-2xl font-bold text-emerald-600 mt-1">
              {loading ? "..." : stockSummary.inStockCount}
            </p>
          </div>
          <div className="border border-border bg-background/70 p-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-destructive font-semibold">
              Out / Partial Stock
            </span>
            <p className="font-serif text-2xl font-bold text-destructive mt-1">
              {loading
                ? "..."
                : stockSummary.fullOutCount + stockSummary.partialCount}
            </p>
          </div>
          <div className="border border-border bg-background/70 p-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-secondary font-semibold">
              Live Umber Assets
            </span>
            <p className="font-serif text-2xl font-bold text-foreground mt-1">
              {loading ? "..." : totalUmberAssets}
            </p>
          </div>
        </div>
      </section>

      {/* Filters Toolbar */}
      <section className="flex flex-col gap-4 mb-8">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by product name or collection ID..."
              className="w-full h-10 pl-10 pr-4 bg-card border border-border font-mono text-xs sm:text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* Stock Status Filter Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {STOCK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setStockFilter(filter.id)}
                className={cn(
                  "px-3.5 h-10 border font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer",
                  stockFilter === filter.id
                    ? "border-primary bg-primary text-primary-foreground font-bold"
                    : "border-border bg-card text-muted-foreground hover:border-primary/60 hover:text-foreground"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-muted-foreground mr-1">
            <Layers className="w-3.5 h-3.5" />
            Category:
          </span>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={cn(
                "px-3 py-1.5 border font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer",
                selectedCategory === category
                  ? "border-secondary bg-secondary text-secondary-foreground font-bold"
                  : "border-border bg-card text-foreground/80 hover:border-secondary/60"
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </section>

      {/* Products Inventory Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="border border-border bg-card p-3 space-y-3">
              <Skeleton className="aspect-square w-full rounded-none" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="border border-border bg-card p-12 text-center">
          <p className="font-mono text-sm text-muted-foreground uppercase tracking-wider">
            No products match the active filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredProducts.map((product) => {
            const wholeOutOfStock = isOutOfStock(
              product.collectionId,
              product.variants
            );
            const partialOut = hasPartialVariantOutOfStock(
              product.collectionId,
              product.variants
            );
            const disabledVariantIds = getOutOfStockVariantIds(
              product.collectionId,
              product.variants
            );

            return (
              <AdminProductCard
                key={product.collectionId}
                product={product}
                wholeOutOfStock={wholeOutOfStock}
                isPartialOutOfStock={partialOut}
                disabledVariantIds={disabledVariantIds}
                onToggleSingleStock={handleToggleSingleStock}
                onOpenVariantModal={setVariantModalProduct}
              />
            );
          })}
        </div>
      )}

      {/* Multi-Color Stock Selection Modal */}
      <VariantStockDialog
        product={variantModalProduct}
        open={Boolean(variantModalProduct)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setVariantModalProduct(null);
        }}
        initialWholeOutOfStock={
          variantModalProduct
            ? isOutOfStock(
                variantModalProduct.collectionId,
                variantModalProduct.variants
              )
            : false
        }
        initialDisabledVariantIds={
          variantModalProduct
            ? getOutOfStockVariantIds(
                variantModalProduct.collectionId,
                variantModalProduct.variants
              )
            : []
        }
        onSave={handleSaveVariantConfig}
      />
    </div>
  );
}
