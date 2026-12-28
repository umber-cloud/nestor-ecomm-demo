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
} from "lucide-react";
import { getProducts } from "@/lib/shopData";
import { useAdmin } from "@/lib/adminContext";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STOCK_FILTERS = [
  { id: "all", label: "All" },
  { id: "in-stock", label: "In Stock" },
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
  const variantCount = Array.isArray(product?.variants)
    ? product.variants.length
    : 0;
  const totalCount =
    thumbnails.length > 0 ? thumbnails.length : product?.cover?.url ? 1 : 0;

  return { totalCount, hasVideo, has3D, hasPdf, variantCount };
}

/**
 * Single Admin Inventory Card showing live Umber ADN media assets
 * and instant Out-of-Stock toggle controls.
 */
function AdminProductCard({ product, outOfStock, onToggleStock }) {
  const assetSummary = summarizeUmberAssets(product);
  const slug = product?.title
    ? encodeURIComponent(product.title.trim().replace(/\s+/g, "-"))
    : encodeURIComponent(product?.collectionId || "");

  return (
    <article
      className={cn(
        "group relative flex flex-col bg-card border transition-colors",
        outOfStock
          ? "border-destructive/50 bg-destructive/[0.02]"
          : "border-border hover:border-primary/70"
      )}
    >
      {/* Product Media Preview (Umber ADN asset stays visible in both states) */}
      <div className="relative aspect-square w-full bg-muted overflow-hidden border-b border-border">
        {product?.cover?.type === "video" && product?.cover?.url ? (
          <video
            src={product.cover.url}
            className={cn(
              "w-full h-full object-cover transition-all duration-300",
              outOfStock && "opacity-75 grayscale-[30%]"
            )}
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
            className={cn(
              "w-full h-full object-cover transition-all duration-300",
              outOfStock && "opacity-75 grayscale-[30%]"
            )}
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
            outOfStock
              ? "bg-neutral-950/90 text-red-400 border-red-500/60"
              : "bg-neutral-950/80 text-emerald-400 border-emerald-500/50"
          )}
        >
          {outOfStock ? "Out of Stock" : "In Stock"}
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
          assetSummary.variantCount > 0) && (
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
            {assetSummary.variantCount > 0 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-neutral-950/80 text-white font-mono text-[9px] uppercase tracking-wider">
                <Palette className="w-2.5 h-2.5 text-amber-300" />
                {assetSummary.variantCount} Colors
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
        </div>

        <div className="flex flex-col gap-2 pt-2 border-t border-border/70">
          <button
            type="button"
            onClick={() => onToggleStock(product)}
            className={cn(
              "w-full h-10 px-3 inline-flex items-center justify-center gap-2 font-mono text-xs font-bold uppercase tracking-wider border transition-colors cursor-pointer",
              outOfStock
                ? "border-emerald-600/50 bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                : "border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white"
            )}
          >
            {outOfStock ? (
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
 * enabling instant Out-of-Stock / In-Stock inventory toggling.
 */
export default function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [stockFilter, setStockFilter] = useState("all");

  const {
    isOutOfStock,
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
    const unique = new Set(
      products.map((p) => p.category).filter(Boolean)
    );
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

  // Filter visible inventory items by search query, category, and stock status
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const out = isOutOfStock(product.collectionId);

      if (stockFilter === "in-stock" && out) return false;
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
  }, [products, searchQuery, selectedCategory, stockFilter, isOutOfStock]);

  const handleToggleStock = (product) => {
    const nextOutOfStock = toggleStockStatus(product.collectionId);
    toast({
      title: nextOutOfStock ? "Marked Out of Stock" : "Restored In Stock",
      description: `${product.title} (${product.collectionId}) is now ${
        nextOutOfStock ? "Out of Stock" : "In Stock"
      } on customer view.`,
    });
  };

  const handleRestoreAll = () => {
    clearAllOutOfStock();
    toast({
      title: "Inventory Reset",
      description: "All products have been marked back In Stock.",
    });
  };

  const inStockCount = Math.max(0, products.length - outOfStockCount);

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
              Live product collections and media assets synced from Umber Cloud. Mark any item out of stock while keeping product media visible on the storefront.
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
              {loading ? "..." : inStockCount}
            </p>
          </div>
          <div className="border border-border bg-background/70 p-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-destructive font-semibold">
              Out of Stock
            </span>
            <p className="font-serif text-2xl font-bold text-destructive mt-1">
              {loading ? "..." : outOfStockCount}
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
          {filteredProducts.map((product) => (
            <AdminProductCard
              key={product.collectionId}
              product={product}
              outOfStock={isOutOfStock(product.collectionId)}
              onToggleStock={handleToggleStock}
            />
          ))}
        </div>
      )}
    </div>
  );
}
