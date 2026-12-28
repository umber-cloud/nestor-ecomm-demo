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
 * Global Provider managing Storefront View Mode ("customer" | "admin")
 * and product-level Out-of-Stock overrides across the entire storefront.
 */
export function AdminProvider({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [viewMode, setViewMode] = useState("customer");
  const [outOfStockIds, setOutOfStockIds] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Hydrate persisted state from localStorage after mount to avoid SSR mismatches
  useEffect(() => {
    const savedMode = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    const savedOutOfStock = readStorageJson(OUT_OF_STOCK_STORAGE_KEY, []);

    if (savedMode === "admin" || savedMode === "customer") {
      setViewMode(savedMode);
    } else if (window.location.pathname.startsWith("/admin")) {
      setViewMode("admin");
    }

    if (Array.isArray(savedOutOfStock)) {
      setOutOfStockIds(savedOutOfStock);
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

  // Persist out-of-stock IDs whenever updated
  useEffect(() => {
    if (!isLoaded || typeof window === "undefined") return;
    window.localStorage.setItem(
      OUT_OF_STOCK_STORAGE_KEY,
      JSON.stringify(outOfStockIds)
    );
  }, [outOfStockIds, isLoaded]);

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
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // O(1) lookup set for checking product stock status
  const outOfStockSet = useMemo(
    () => new Set(outOfStockIds),
    [outOfStockIds]
  );

  const isOutOfStock = useCallback(
    (collectionId) => {
      if (!collectionId || !isLoaded) return false;
      return outOfStockSet.has(collectionId);
    },
    [outOfStockSet, isLoaded]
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
      return nextIsOutOfStock;
    },
    [outOfStockSet]
  );

  const clearAllOutOfStock = useCallback(() => {
    setOutOfStockIds([]);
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

  const value = useMemo(
    () => ({
      viewMode,
      isAdminView,
      isLoaded,
      outOfStockIds,
      outOfStockCount: outOfStockIds.length,
      isOutOfStock,
      setProductOutOfStock,
      toggleStockStatus,
      clearAllOutOfStock,
      switchToAdminView,
      switchToCustomerView,
    }),
    [
      viewMode,
      isAdminView,
      isLoaded,
      outOfStockIds,
      isOutOfStock,
      setProductOutOfStock,
      toggleStockStatus,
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
