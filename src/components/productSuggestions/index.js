"use client";
import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import { useAdmin } from "@/lib/adminContext";

function ProductSugg({ collectionId, cover, title, price, href: customHref }) {
    const href = customHref || `/products/${title.replace(/\s+/g, '-')}`;
    const rawUrl = typeof cover === 'string' ? cover : cover?.url;
    const mediaUrl = typeof rawUrl === 'string' && rawUrl.trim().length > 0 ? rawUrl : null;
    const { isOutOfStock } = useAdmin();
    const outOfStock = isOutOfStock(collectionId);

    return (
        <Link href={href} className="group block bg-card rounded-none p-3 transition-shadow hover:shadow-lg">
            <div className="image-wrapper relative">
                {cover?.type === 'video' && mediaUrl ? (
                    <video
                        src={mediaUrl}
                        className={`w-full h-full object-cover ${outOfStock ? "opacity-75 grayscale-[25%]" : ""}`}
                        autoPlay
                        loop
                        muted
                        playsInline
                    />
                ) : mediaUrl ? (
                    <Image
                        src={mediaUrl}
                        width={600}
                        height={600}
                        unoptimized
                        className={`w-full h-full object-cover ${outOfStock ? "opacity-75 grayscale-[25%]" : ""}`}
                        alt={title}
                    />
                ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground bg-muted min-h-[160px]">
                        <ImageOff className="h-6 w-6" />
                        <span className="text-xs">Coming soon</span>
                    </div>
                )}
                {outOfStock && (
                    <span className="absolute top-2 left-2 z-10 px-2 py-0.5 bg-neutral-950/90 text-red-400 border border-red-500/50 font-mono text-[10px] font-bold uppercase tracking-widest">
                        Out of Stock
                    </span>
                )}
            </div>
            <div className="px-1.5 pt-3 pb-1">
                <h3 className="font-serif text-sm md:text-base font-bold uppercase tracking-tight truncate group-hover:text-accent transition-colors">
                    {title}
                </h3>
                <p className="font-mono text-sm text-primary font-bold mt-0.5">{price}</p>
            </div>
        </Link>
    )
}

export default ProductSugg;
