"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { useRouter, usePathname } from "next/navigation";

const VIEW_MODE_STORAGE_KEY = "infinity_view_mode";
const OUT_OF_STOCK_STORAGE_KEY = "infinity_out_of_stock";
const OUT_OF_STOCK_VARIANTS_STORAGE_KEY = "infinity_out_of_stock_variants";
const LAST_CUSTOMER_PATH_KEY = "infinity_last_customer_path";

const AdminContext = createContext(null);

/**
 * Safely reads a JSON-serialized value from localStorage on the client.
 */
function readStorageJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Global Provider managing Storefront View Mode ("customer" | "admin"),
 * product-level Out-of-Stock overrides, and per-color variant availability
 * across the entire storefront.
 */
export function AdminProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [viewMode, setViewMode] = useState("customer");
  const [outOfStockIds, setOutOfStockIds] = useState([]);
  const [outOfStockVariants, setOutOfStockVariants] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  // Hydrate persisted state from localStorage after mount to avoid SSR mismatches
  useEffect(() => {
    const savedMode = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    const savedOutOfStock = readStorageJson(OUT_OF_STOCK_STORAGE_KEY, []);
    const savedVariants = readStorageJson(OUT_OF_STOCK_VARIANTS_STORAGE_KEY, {});

    if (savedMode === "admin" || savedMode === "customer") {
      setViewMode(savedMode);
    } else if (window.location.pathname.startsWith("/admin")) {
      setViewMode("admin");
    }

    if (Array.isArray(savedOutOfStock)) {
      setOutOfStockIds(savedOutOfStock);
    }

    if (savedVariants && typeof savedVariants === "object" && !Array.isArray(savedVariants)) {
      setOutOfStockVariants(savedVariants);
    }

    setIsLoaded(true);
  }, []);

  // Track the last visited customer route so switching back from Admin returns smoothly
  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    if (pathname && !pathname.startsWith("/admin")) {
      window.sessionStorage.setItem(LAST_CUSTOMER_PATH_KEY, pathname);
    }
  }, [pathname, isLoaded]);

  // If user directly navigates to /admin, ensure viewMode reflects Admin View
  useEffect(() => {
    if (!isLoaded) return;
    if (pathname?.startsWith("/admin") && viewMode !== "admin") {
      setViewMode("admin");
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, "admin");
    }
  }, [pathname, viewMode, isLoaded]);

  // Persist out-of-stock product IDs whenever updated
  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    window.localStorage.setItem(
      OUT_OF_STOCK_STORAGE_KEY,
      JSON.stringify(outOfStockIds)
    );
  }, [outOfStockIds, isLoaded]);

  // Persist out-of-stock variant map whenever updated
  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    window.localStorage.setItem(
      OUT_OF_STOCK_VARIANTS_STORAGE_KEY,
      JSON.stringify(outOfStockVariants)
    );
  }, [outOfStockVariants, isLoaded]);

  // Keep multiple browser tabs synchronized via storage events
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === VIEW_MODE_STORAGE_KEY) {
        if (event.newValue === "admin" || event.newValue === "customer") {
          setViewMode(event.newValue);
        }
      } else if (event.key === OUT_OF_STOCK_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : [];
          if (Array.isArray(parsed)) {
            setOutOfStockIds(parsed);
          }
        } catch {
          // Ignore malformed storage updates
        }
      } else if (event.key === OUT_OF_STOCK_VARIANTS_STORAGE_KEY) {
        try {
          const parsed = event.newValue ? JSON.parse(event.newValue) : {};
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            setOutOfStockVariants(parsed);
          }
        } catch {
          // Ignore malformed storage updates
        }
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // O(1) lookup set for whole-product stock status
  const outOfStockSet = useMemo(
    () => new Set(outOfStockIds),
    [outOfStockIds]
  );

  /**
   * Checks whether a specific color variant is out of stock.
   */
  const isVariantOutOfStock = useCallback(
    (collectionId, variantId, baseAvailable = true) => {
      if (baseAvailable === false) return true;
      if (!collectionId || !isLoaded) return false;
      if (outOfStockSet.has(collectionId)) return true;
      if (!variantId) return false;
      const disabledList = outOfStockVariants[collectionId];
      return Array.isArray(disabledList) && disabledList.includes(variantId);
    },
    [outOfStockSet, outOfStockVariants, isLoaded]
  );

  /**
   * Checks whether a product is completely out of stock
   * (either marked at product level or every variant is out of stock).
   */
  const isOutOfStock = useCallback(
    (collectionId, variants = null) => {
      if (!collectionId || !isLoaded) return false;
      if (outOfStockSet.has(collectionId)) return true;
      if (Array.isArray(variants) && variants.length > 0) {
        return variants.every((v) =>
          isVariantOutOfStock(collectionId, v.id, v.available)
        );
      }
      return false;
    },
    [outOfStockSet, isLoaded, isVariantOutOfStock]
  );

  /**
   * Returns all variant IDs currently marked out of stock for a given product.
   */
  const getOutOfStockVariantIds = useCallback(
    (collectionId, variants = []) => {
      if (!collectionId || !Array.isArray(variants)) return [];
      return variants
        .filter((v) => isVariantOutOfStock(collectionId, v.id, v.available))
        .map((v) => v.id);
    },
    [isVariantOutOfStock]
  );

  /**
   * Returns true when some (but not all) color variants are out of stock.
   */
  const hasPartialVariantOutOfStock = useCallback(
    (collectionId, variants = []) => {
      if (!collectionId || !Array.isArray(variants) || variants.length === 0) {
        return false;
      }
      if (outOfStockSet.has(collectionId)) return false;
      const disabledCount = getOutOfStockVariantIds(collectionId, variants).length;
      return disabledCount > 0 && disabledCount < variants.length;
    },
    [outOfStockSet, getOutOfStockVariantIds]
  );

  const setProductOutOfStock = useCallback((collectionId, markOutOfStock) => {
    if (!collectionId) return;
    setOutOfStockIds((prev) => {
      const exists = prev.includes(collectionId);
      if (markOutOfStock && !exists) {
        return [...prev, collectionId];
      }
      if (!markOutOfStock && exists) {
        return prev.filter((id) => id !== collectionId);
      }
      return prev;
    });
  }, []);

  /**
   * Applies complete stock configuration for a product (whole product or specific colors).
   */
  const setProductStockConfig = useCallback(
    (collectionId, { wholeProductOutOfStock, variantIds = [] }) => {
      if (!collectionId) return;

      // Update whole-product override
      setOutOfStockIds((prev) => {
        const exists = prev.includes(collectionId);
        if (wholeProductOutOfStock && !exists) return [...prev, collectionId];
        if (!wholeProductOutOfStock && exists) {
          return prev.filter((id) => id !== collectionId);
        }
        return prev;
      });

      // Update per-variant overrides
      setOutOfStockVariants((prev) => {
        const next = { ...prev };
        if (wholeProductOutOfStock || variantIds.length === 0) {
          delete next[collectionId];
        } else {
          next[collectionId] = variantIds;
        }
        return next;
      });
    },
    []
  );

  const toggleStockStatus = useCallback(
    (collectionId) => {
      if (!collectionId) return false;
      const nextIsOutOfStock = !outOfStockSet.has(collectionId);
      setOutOfStockIds((prev) =>
        nextIsOutOfStock
          ? prev.includes(collectionId)
            ? prev
            : [...prev, collectionId]
          : prev.filter((id) => id !== collectionId)
      );
      if (!nextIsOutOfStock) {
        // Also clear per-variant locks when restoring the whole product in stock
        setOutOfStockVariants((prev) => {
          if (!prev[collectionId]) return prev;
          const next = { ...prev };
          delete next[collectionId];
          return next;
        });
      }
      return nextIsOutOfStock;
    },
    [outOfStockSet]
  );

  const toggleVariantStockStatus = useCallback((collectionId, variantId) => {
    if (!collectionId || !variantId) return;
    setOutOfStockVariants((prev) => {
      const current = Array.isArray(prev[collectionId]) ? prev[collectionId] : [];
      const nextList = current.includes(variantId)
        ? current.filter((id) => id !== variantId)
        : [...current, variantId];
      const next = { ...prev };
      if (nextList.length === 0) {
        delete next[collectionId];
      } else {
        next[collectionId] = nextList;
      }
      return next;
    });
  }, []);

  const clearAllOutOfStock = useCallback(() => {
    setOutOfStockIds([]);
    setOutOfStockVariants({});
  }, []);

  const switchToAdminView = useCallback(() => {
    setViewMode("admin");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, "admin");
    }
    router.push("/admin");
  }, [router]);

  const switchToCustomerView = useCallback(() => {
    setViewMode("customer");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, "customer");
    }
    if (pathname?.startsWith("/admin")) {
      const returnPath =
        typeof window !== "undefined"
          ? window.sessionStorage.getItem(LAST_CUSTOMER_PATH_KEY) || "/"
          : "/";
      router.push(returnPath);
    }
  }, [pathname, router]);

  const isAdminView = viewMode === "admin";

  const outOfStockVariantProductCount = useMemo(
    () =>
      Object.keys(outOfStockVariants).filter(
        (key) =>
          !outOfStockSet.has(key) &&
          Array.isArray(outOfStockVariants[key]) &&
          outOfStockVariants[key].length > 0
      ).length,
    [outOfStockVariants, outOfStockSet]
  );

  const value = useMemo(
    () => ({
      viewMode,
      isAdminView,
      isLoaded,
      outOfStockIds,
      outOfStockVariants,
      outOfStockCount: outOfStockIds.length + outOfStockVariantProductCount,
      isOutOfStock,
      isVariantOutOfStock,
      getOutOfStockVariantIds,
      hasPartialVariantOutOfStock,
      setProductOutOfStock,
      setProductStockConfig,
      toggleStockStatus,
      toggleVariantStockStatus,
      clearAllOutOfStock,
      switchToAdminView,
      switchToCustomerView,
    }),
    [
      viewMode,
      isAdminView,
      isLoaded,
      outOfStockIds,
      outOfStockVariants,
      outOfStockVariantProductCount,
      isOutOfStock,
      isVariantOutOfStock,
      getOutOfStockVariantIds,
      hasPartialVariantOutOfStock,
      setProductOutOfStock,
      setProductStockConfig,
      toggleStockStatus,
      toggleVariantStockStatus,
      clearAllOutOfStock,
      switchToAdminView,
      switchToCustomerView,
    ]
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

/**
 * Hook to access storefront view mode and stock management controls.
 */
export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
