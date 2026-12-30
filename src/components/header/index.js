"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
    Sheet,
    SheetContent,
    SheetTrigger,
    SheetTitle,
    SheetDescription,
} from "@/components/ui/sheet";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Searchbar from "../search";
import {
    ShoppingCart,
    User,
    Menu,
    ChevronDown,
    Shield,
    ShieldCheck,
    Store,
    LayoutDashboard,
} from "lucide-react";
import { useCart } from "@/lib/cartContext";
import { useAdmin } from "@/lib/adminContext";
import { getVirtualAssetUrl } from "@/lib/adnService";
import { CartSheet } from "@/components/CartSheet";
import { useCartFlyAnimation } from "@/components/cartFlyAnimation";
import AnnouncementBar from "@/components/announcementBar";

const components = [
    { title: "HOME", href: "/" },
    { title: "CATEGORY", href: "/category" },
    { title: "SHOWCASE", href: "/showcase" },
    { title: "SUPPORT", href: "/support" },
];

export default function Header() {
    const pathname = usePathname();
    const router = useRouter();
    const [isMounted, setIsMounted] = useState(false);
    const [cartOpen, setCartOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [logoError, setLogoError] = useState(false);
    const headerRef = useRef(null);
    const { isAdminView, switchToAdminView, switchToCustomerView } = useAdmin();
    const logoUrl = getVirtualAssetUrl("ecom-logo");

    // Dynamically calculate and sync exact header height to CSS variable --header-height
    const updateHeaderHeight = useCallback(() => {
        if (headerRef.current && typeof document !== "undefined") {
            const applyHeight = () => {
                if (headerRef.current) {
                    const height = headerRef.current.offsetHeight;
                    document.documentElement.style.setProperty("--header-height", `${height}px`);
                }
            };
            applyHeight();
            requestAnimationFrame(applyHeight);
        }
    }, []);

    useEffect(() => {
        setIsMounted(true);
        updateHeaderHeight();
    }, [updateHeaderHeight]);

    useEffect(() => {
        updateHeaderHeight();
        window.addEventListener("resize", updateHeaderHeight);
        return () => window.removeEventListener("resize", updateHeaderHeight);
    }, [pathname, isMounted, updateHeaderHeight]);

    const { getCartItemsCount } = useCart();
    const { cartIconRef, pulseKey } = useCartFlyAnimation();
    const itemCount = isMounted ? getCartItemsCount() : 0;

    return (
        <>
            <CartSheet isOpen={cartOpen} onClose={() => setCartOpen(false)} />

            <header
                ref={headerRef}
                className="fixed top-0 left-0 w-full z-50 border-b border-border bg-white shadow-sm transition-[height] duration-200"
            >
                {/* Announcement promo band: only renders on homepage */}
                {pathname === "/" && (
                    <AnnouncementBar onVisibilityChange={updateHeaderHeight} />
                )}

                <nav className="max-w-7xl mx-auto h-16 px-4 md:px-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 lg:hidden">
                        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                            <SheetTrigger asChild>
                                <button
                                    className="p-2 -ml-2 text-foreground hover:text-primary transition-colors"
                                    aria-label="Open menu"
                                >
                                    <Menu className="w-5 h-5" />
                                </button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-[85vw] max-w-72 bg-card border-r border-border rounded-none">
                                <SheetTitle className="sr-only">Site menu</SheetTitle>
                                <SheetDescription className="sr-only">
                                    Browse product categories and site navigation links.
                                </SheetDescription>
                                <nav className="mt-12 flex flex-col gap-1 font-mono">
                                    <span className="px-4 pb-3 text-[11px] tracking-[0.3em] text-secondary font-semibold">&gt; NAVIGATE</span>
                                    {components.map((component) => (
                                        <Link
                                            key={component.href}
                                            href={component.href}
                                            onClick={() => setMobileOpen(false)}
                                            className="px-4 py-3 border-l-2 border-transparent hover:border-primary hover:bg-muted text-sm tracking-widest text-foreground transition-colors"
                                        >
                                            [ {component.title} ]
                                        </Link>
                                    ))}
                                </nav>
                            </SheetContent>
                        </Sheet>
                    </div>

                    <Link href="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 group">
                        {!logoError && logoUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                                src={logoUrl}
                                alt="InfinityGadgets logo"
                                onError={() => setLogoError(true)}
                                className="h-9 sm:h-10 w-auto max-w-[160px] object-contain block"
                            />
                        ) : (
                            <>
                                <span className="relative flex h-8 w-8 items-center justify-center border-2 border-primary font-serif text-sm font-bold text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                    IG
                                </span>
                                <span className="hidden sm:flex flex-col leading-none">
                                    <span className="font-serif text-sm font-bold tracking-[0.2em] text-foreground">INFINITY</span>
                                    <span className="font-mono text-[10px] tracking-[0.35em] text-secondary font-semibold">GADGETS_</span>
                                </span>
                            </>
                        )}
                        <span className="font-serif text-[10px] sm:text-[11px] font-medium text-muted-foreground border border-border px-2 py-0.5 rounded-none bg-muted/70 tracking-wide whitespace-nowrap">
                            Powered by <span className="text-red-500 font-bold">Umber</span>
                        </span>
                    </Link>

                    <div className="hidden lg:flex items-center gap-1 font-mono text-xs tracking-widest">
                        {components.map((component) => (
                            <Link
                                key={component.href}
                                href={component.href}
                                className="px-3 py-2 text-foreground/80 hover:text-primary font-medium transition-colors"
                            >
                                [ {component.title} ]
                            </Link>
                        ))}
                    </div>

                    <div className="flex items-center gap-1">
                        <Searchbar />

                        <button
                            ref={cartIconRef}
                            onClick={() => setCartOpen(true)}
                            className="relative p-2 text-foreground/80 hover:text-primary transition-colors"
                            aria-label="Open cart"
                        >
                            <span
                                key={pulseKey}
                                className={cn("relative block", pulseKey > 0 && "animate-cart-pop")}
                            >
                                <ShoppingCart className="w-5 h-5" />
                                {itemCount > 0 && (
                                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 bg-accent text-accent-foreground font-mono text-[10px] font-bold flex items-center justify-center shadow-xs">
                                        {itemCount > 99 ? "99+" : itemCount}
                                    </span>
                                )}
                            </span>
                        </button>

                        <Link
                            href="/profile"
                            className="p-2 text-foreground/80 hover:text-primary transition-colors"
                            aria-label="Account"
                        >
                            <User className="w-5 h-5" />
                        </Link>

                        {/* Top-Right View Mode Switcher Dropdown (Customer <-> Admin) */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    aria-label="Switch storefront view"
                                    className={cn(
                                        "ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 border transition-colors font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer outline-none",
                                        isMounted && isAdminView
                                            ? "border-primary bg-primary/10 text-primary hover:bg-primary/15"
                                            : "border-border bg-muted/60 text-foreground/80 hover:border-primary/70 hover:text-primary"
                                    )}
                                >
                                    {isMounted && isAdminView ? (
                                        <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                                    ) : (
                                        <Shield className="w-4 h-4 shrink-0" />
                                    )}
                                    {isMounted && isAdminView && (
                                        <span className="hidden sm:inline">Admin</span>
                                    )}
                                    <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="end"
                                className="w-56 rounded-none border-border bg-card font-mono shadow-lg"
                            >
                                <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">
                                    Mode: {isMounted && isAdminView ? "Admin View" : "Customer View"}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {isMounted && isAdminView ? (
                                    <>
                                        {!pathname?.startsWith("/admin") && (
                                            <DropdownMenuItem
                                                onClick={() => router.push("/admin")}
                                                className="cursor-pointer rounded-none text-xs font-medium py-2"
                                            >
                                                <LayoutDashboard className="w-4 h-4 text-primary" />
                                                <span>Admin Panel</span>
                                            </DropdownMenuItem>
                                        )}
                                        <DropdownMenuItem
                                            onClick={switchToCustomerView}
                                            className="cursor-pointer rounded-none text-xs font-semibold py-2"
                                        >
                                            <Store className="w-4 h-4 text-secondary" />
                                            <span>Switch to customer view</span>
                                        </DropdownMenuItem>
                                    </>
                                ) : (
                                    <DropdownMenuItem
                                        onClick={switchToAdminView}
                                        className="cursor-pointer rounded-none text-xs font-semibold py-2"
                                    >
                                        <ShieldCheck className="w-4 h-4 text-primary" />
                                        <span>Switch to admin view</span>
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </nav>
            </header>
        </>
    );
}
