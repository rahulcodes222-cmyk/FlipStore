"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Timer, ArrowRight, Flame, Clock, Bell } from "lucide-react";
import { Product } from "@/types";
import { ProductCard } from "@/components/common/ProductCard";

export interface DealsSectionProps {
  products: Product[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  timerEndsAt?: string | null;
  showViewAll?: boolean;
}

export function DealsSection({
  products,
  title = "Deals of the Day",
  subtitle = "Lowest prices guaranteed on top-rated brands",
  viewAllHref = "/offers",
  timerEndsAt = null,
  showViewAll = true,
}: DealsSectionProps) {
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!timerEndsAt) { setTimeLeft(null); return; }
    const endMs = new Date(timerEndsAt).getTime();
    if (Number.isNaN(endMs)) { setTimeLeft(null); return; }
    const tick = () => {
      const diff = Math.max(0, endMs - Date.now());
      const totalSeconds = Math.floor(diff / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setTimeLeft({ hours, minutes, seconds });
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [timerEndsAt]);

  const formatUnit = (n: number) => n.toString().padStart(2, "0");
  const isExpired = !!timerEndsAt && timeLeft !== null && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0;

  const displayProducts = React.useMemo(() => {
    if (!isExpired) return products;
    return products.map((p: any) => {
      if (!p?.dealActive && !p?.dealEndsAt) return p;
      const baseMrp = Number(p?.mrp ?? p?.price ?? 0);
      const originalPrice = Number(p?.originalPrice ?? p?.price ?? 0);
      const price = originalPrice > 0 ? originalPrice : baseMrp;
      const discountPercentage = baseMrp > price ? Math.round(((baseMrp - price) / baseMrp) * 100) : 0;
      return {
        ...p,
        price,
        mrp: baseMrp,
        discountPercentage,
        dealActive: false,
        dealBadges: [],
      };
    });
  }, [products, isExpired]);

  return (
    <section className="w-full bg-white border border-[#E0E0E0] rounded-sm p-4 sm:p-5 shadow-2xs mb-6">
      {/* Header with Title & Live Timer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-4 border-b border-[#F0F0F0] gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-full bg-[#FFF3ED] text-[#FB641B]">
              <Flame size={20} className="animate-pulse" />
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#212121] tracking-tight">
              {title}
            </h2>
          </div>
          {!isExpired && <p className="text-xs text-[#878787] mt-0.5">{subtitle}</p>}
        </div>

        {/* Ended badge (top-right) */}
        {isExpired && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-[#E0E0E0] bg-[#F5F5F5] text-[#616161] text-xs font-semibold">
            <Timer size={12} className="text-[#878787]" />
            Ended
          </span>
        )}

        {/* Live Urgency Countdown Timer */}
        {!isExpired && (
          <div className="flex items-center gap-3 self-start sm:self-auto">
            {timeLeft ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#878787]">
                <Timer size={16} className="text-[#2874F0]" />
                <span className="hidden sm:inline">Ends in:</span>
                <div className="flex items-center gap-1 font-mono text-xs font-bold text-white">
                  <span className="bg-[#172337] px-1.5 py-0.5 rounded-xs">{formatUnit(timeLeft.hours)}h</span>
                  <span className="text-[#172337]">:</span>
                  <span className="bg-[#172337] px-1.5 py-0.5 rounded-xs">{formatUnit(timeLeft.minutes)}m</span>
                  <span className="text-[#172337]">:</span>
                  <span className="bg-[#FB641B] px-1.5 py-0.5 rounded-xs">{formatUnit(timeLeft.seconds)}s</span>
                </div>
              </div>
            ) : null}

            {showViewAll && (
              <Link
                href={viewAllHref}
                className="inline-flex items-center gap-1 bg-[#2874F0] hover:bg-[#1259c7] text-white text-xs font-bold px-3.5 py-1.5 rounded-xs shadow-2xs transition-colors shrink-0"
              >
                <span>VIEW ALL</span>
                <ArrowRight size={13} />
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Deals Ended Banner */}
      {isExpired && (
        <div className="relative flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6 px-4 py-6 rounded-2xl bg-[#F0F4FF] border border-[#E0E7FF] mb-6">
          {/* Illustration */}
          <div className="relative w-32 h-32 md:w-40 md:h-40 bg-white/70 rounded-2xl shadow-sm border border-white/80 flex items-center justify-center overflow-hidden shrink-0">
            <svg
              width="44"
              height="48"
              fill="none"
              stroke="#2874F0"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-[#2874F0]"
            >
              <path d="M8 16a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v12a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" />
              <path d="M12 8l2 8" />
              <path d="M20 8l-2 8" />
            </svg>
            <div className="absolute -right-3 -bottom-3 w-12 h-12 bg-[#2874F0] rounded-full flex items-center justify-center shadow-lg ring-4 ring-blue-100">
              <Clock size={20} className="text-white" />
            </div>
          </div>

          {/* Text content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-[#212121] leading-tight">
              Today's Deals Have Ended!
            </h3>
            <p className="text-sm text-[#616161] mt-1">
              Don't worry! New exciting deals are coming soon.
            </p>
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-1.5 mt-3 bg-[#2874F0] hover:bg-[#1259c7] text-white text-sm font-bold px-4 py-2 rounded-xs shadow-sm transition-colors"
            >
              Explore All Products
              <ArrowRight size={14} />
            </Link>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[#616161] hover:text-[#2874F0] transition-colors cursor-pointer select-none">
              <Bell size={14} />
              Notify me when new deals arrive
            </p>
          </div>
        </div>
      )}

      {/* Still interested section */}
      {isExpired && (
        <p className="text-sm text-[#878787] font-medium mb-3">
          Still interested? Here are some great products for you:
        </p>
      )}

      {/* Responsive Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2.5">
        {displayProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
