import React from "react";
import { connection } from "next/server";
import { DealsSection } from "@/components/home/DealsSection";
import { getPublicHomepageSections } from "@/backend/services/homepageSectionService";

export const instant = false;

export default async function OffersPage() {
  await connection();
  const sections = await getPublicHomepageSections().catch(() => []);
  const dealsSection = (sections || []).find((s: any) => String(s?.key) === "deals-of-day");
  const products = Array.isArray(dealsSection?.products) ? dealsSection.products : [];

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-4 py-6">
      <DealsSection
        products={products as any}
        title={dealsSection?.title || "Deals of the Day"}
        subtitle={dealsSection?.subtitle || "Lowest prices guaranteed on top-rated brands"}
        viewAllHref={dealsSection?.viewAllHref || "/offers"}
        timerEndsAt={dealsSection?.timerEndsAt || null}
        showViewAll={false}
      />
    </div>
  );
}
