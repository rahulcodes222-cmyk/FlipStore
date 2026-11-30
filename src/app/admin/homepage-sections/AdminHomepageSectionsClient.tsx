"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { LayoutGrid, Loader2, Plus, RefreshCw, Save, Search, Trash2, ArrowUp, ArrowDown, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/common/Toast";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

type SectionKey = "deals-of-day" | "trending" | "best-selling" | "home-lifestyle";
type SectionMode = "manual" | "auto" | "hybrid";

interface DealOverride { productId: string; dealPrice: number | null; badges: string[]; }
interface SectionConfig { key: SectionKey; title: string; subtitle: string; enabled: boolean; mode: SectionMode; limit: number; productIds: string[]; viewAllHref: string; timerEndsAt?: string | null; dealOverrides?: DealOverride[]; }
interface ProductOption { id: string; title: string; slug: string; thumbnail: string; price: number; mrp: number; discountPercentage: number; stock: number; categoryName: string; brandName: string; inStock: boolean; }

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  try { const token = window.localStorage.getItem("my_ecommerce_access_token_v1"); return token ? { Authorization: `Bearer ${token}` } : {}; } catch { return {}; }
}

async function apiFetch(input: string, init: RequestInit = {}) {
  const res = await fetch(API_BASE + input, { ...init, credentials: "include", headers: { ...(init.headers || {}), ...getAuthHeaders() } });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json?.success === false) throw new Error(json?.message || json?.error?.message || "Request failed");
  return json;
}

function mapProduct(p: any): ProductOption {
  const images = Array.isArray(p?.images) ? p.images.map((i: any) => (typeof i === "string" ? i : i?.url)).filter(Boolean) : [];
  return { id: String(p?.id || p?._id || ""), title: String(p?.title || p?.name || ""), slug: String(p?.slug || ""), thumbnail: String(p?.thumbnail || images[0] || ""), price: Number(p?.price || 0), mrp: Number(p?.mrp || 0), discountPercentage: Number(p?.discountPercentage || 0), stock: Number(p?.stock || 0), categoryName: String(p?.categoryName || p?.category || ""), brandName: String(p?.brandName || p?.brand || ""), inStock: p?.inStock ?? Number(p?.stock || 0) > 0 };
}

export function AdminHomepageSectionsClient() {
  const { success, error } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sections, setSections] = useState<SectionConfig[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [searchBySection, setSearchBySection] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const [secRes, prodRes] = await Promise.all([
        apiFetch("/api/v1/admin/homepage-sections"),
        apiFetch("/api/v1/products?adminView=true&limit=100"),
      ]);
      setSections(Array.isArray(secRes?.data) ? secRes.data : []);
      setProducts(Array.isArray(prodRes?.data) ? prodRes.data.map(mapProduct) : []);
    } catch (e: any) { error(e?.message || "Failed to load homepage sections."); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const updateSection = (key: SectionKey, patch: Partial<SectionConfig>) => setSections((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const addProduct = (key: SectionKey, productId: string) => setSections((prev) => prev.map((s) => (s.key !== key || s.productIds.includes(productId) ? s : { ...s, productIds: [...s.productIds, productId].slice(0, 50) })));
  const removeProduct = (key: SectionKey, productId: string) => setSections((prev) => prev.map((s) => (s.key === key ? { ...s, productIds: s.productIds.filter((id) => id !== productId) } : s)));
  const moveProduct = (key: SectionKey, productId: string, dir: -1 | 1) => setSections((prev) => prev.map((s) => {
    if (s.key !== key) return s; const idx = s.productIds.indexOf(productId); const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= s.productIds.length) return s;
    const ids = [...s.productIds]; const [item] = ids.splice(idx, 1); ids.splice(nextIdx, 0, item); return { ...s, productIds: ids };
  }));
  const updateDealOverride = (key: SectionKey, productId: string, patch: Partial<DealOverride>) => setSections((prev) => prev.map((s) => {
    if (s.key !== key) return s;
    const list = Array.isArray(s.dealOverrides) ? [...s.dealOverrides] : [];
    const idx = list.findIndex((o) => o.productId === productId);
    const base: DealOverride = idx >= 0 ? { ...list[idx] } : { productId, dealPrice: null, badges: [] };
    const next = { ...base, ...patch, productId };
    if (idx >= 0) list[idx] = next; else list.push(next);
    return { ...s, dealOverrides: list };
  }));
  const getDealOverride = (s: SectionConfig, productId: string) => (s.dealOverrides || []).find((o) => o.productId === productId) || { productId, dealPrice: null, badges: [] };

  const save = async () => {
    setSaving(true);
    try {
      await apiFetch("/api/v1/admin/homepage-sections", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sections }) });
      success("Homepage sections saved.");
      await load();
    } catch (e: any) { error(e?.message || "Failed to save homepage sections."); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2"><h1 className="text-2xl font-black text-[#212121] tracking-tight">Homepage Sections</h1><Badge className="bg-blue-50 text-[#2874F0] border-blue-100">Merchandising</Badge></div>
          <p className="text-xs text-gray-500 mt-1">Control which products appear in Deals of the Day, Trending, Best-Selling, and Home &amp; Lifestyle sections.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading || saving}><RefreshCw size={14} className={"mr-1.5 " + (loading ? "animate-spin" : "")} />Refresh</Button>
          <Button size="sm" onClick={save} disabled={loading || saving} className="bg-[#2874F0] hover:bg-[#1259c7] text-white">{saving ? <Loader2 size={14} className="mr-1.5 animate-spin" /> : <Save size={14} className="mr-1.5" />}Save Changes</Button>
        </div>
      </div>
      {loading ? (<div className="py-20 text-center text-sm text-gray-500"><RefreshCw className="w-6 h-6 animate-spin text-[#2874F0] mx-auto mb-2" />Loading homepage sections...</div>) : sections.map((section) => {
        const q = (searchBySection[section.key] || "").toLowerCase().trim();
        const selected = section.productIds.map((id) => productMap.get(id)).filter(Boolean) as ProductOption[];
        const candidates = products.filter((p) => !section.productIds.includes(p.id) && (!q || [p.title,p.slug,p.categoryName,p.brandName,p.id].join(" ").toLowerCase().includes(q))).slice(0, 8);
        return (
          <Card key={section.key} className="border-[#E0E0E0] shadow-xs">
            <CardHeader className="pb-3 border-b border-gray-100"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><LayoutGrid size={16} className="text-[#2874F0]" /><CardTitle className="text-sm font-bold text-[#212121]">{section.title}</CardTitle><Badge variant="secondary" className={section.enabled ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}>{section.enabled ? "Enabled" : "Disabled"}</Badge><Badge variant="outline" className="text-[10px] uppercase">{section.mode}</Badge></div><Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => updateSection(section.key, { enabled: !section.enabled })}>{section.enabled ? <EyeOff size={13} className="mr-1" /> : <Eye size={13} className="mr-1" />}{section.enabled ? "Disable" : "Enable"}</Button></div></CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2"><label className="block text-xs font-semibold text-gray-700 mb-1">Section Title</label><Input value={section.title} onChange={(e) => updateSection(section.key, { title: e.target.value })} className="h-9 text-xs" /></div>
                <div><label className="block text-xs font-semibold text-gray-700 mb-1">Mode</label><select value={section.mode} onChange={(e) => updateSection(section.key, { mode: e.target.value as SectionMode })} className="w-full h-9 px-2 text-xs border border-[#E0E0E0] rounded-sm bg-white"><option value="manual">Manual</option><option value="auto">Auto</option><option value="hybrid">Hybrid (Manual + Auto fill)</option></select></div>
                <div><label className="block text-xs font-semibold text-gray-700 mb-1">Max Products</label><Input type="number" min={1} max={20} value={section.limit} onChange={(e) => updateSection(section.key, { limit: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} className="h-9 text-xs" /></div>
                <div className="md:col-span-3"><label className="block text-xs font-semibold text-gray-700 mb-1">Subtitle</label><Input value={section.subtitle} onChange={(e) => updateSection(section.key, { subtitle: e.target.value })} className="h-9 text-xs" /></div>
                <div><label className="block text-xs font-semibold text-gray-700 mb-1">View All Link</label><Input value={section.viewAllHref} onChange={(e) => updateSection(section.key, { viewAllHref: e.target.value })} className="h-9 text-xs" placeholder="/offers" /></div>
                {section.key === "deals-of-day" && (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Deal Timer Ends At</label>
                    <div className="flex gap-2">
                      <Input
                        type="datetime-local"
                        value={section.timerEndsAt ? new Date(new Date(section.timerEndsAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0,16) : ""}
                        onChange={(e) => {
                          const v = e.target.value;
                          updateSection(section.key, { timerEndsAt: v ? new Date(v).toISOString() : null });
                        }}
                        className="h-9 text-xs"
                      />
                      <Button type="button" variant="outline" size="sm" className="h-9 text-xs" onClick={() => updateSection(section.key, { timerEndsAt: null })}>Clear</Button>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1">Set when Deals of the Day countdown should end. Leave empty to hide timer / use no fixed end.</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="border border-gray-200 rounded-sm"><div className="px-3 py-2 border-b border-gray-100 bg-gray-50 flex items-center justify-between"><p className="text-xs font-bold text-[#212121]">Selected Products ({selected.length}/{section.limit})</p><p className="text-[11px] text-gray-500">{section.mode === "auto" ? "Auto mode ignores manual picks" : "Order matters"}</p></div><div className="p-2 space-y-2 max-h-[360px] overflow-auto">{selected.length === 0 ? <p className="text-xs text-gray-400 p-3 text-center">No manual products selected.</p> : selected.map((p, idx) => { const ov = getDealOverride(section, p.id); const badgeText = Array.isArray(ov.badges) ? ov.badges.join(", ") : ""; return (<div key={p.id} className="border border-gray-100 rounded-sm p-2 bg-white space-y-2"><div className="flex items-center gap-2"><div className="relative w-12 h-12 bg-gray-50 rounded border border-gray-100 overflow-hidden shrink-0">{p.thumbnail ? <Image src={p.thumbnail} alt={p.title} fill className="object-contain p-1" /> : null}</div><div className="min-w-0 flex-1"><p className="text-xs font-semibold text-[#212121] truncate">{p.title}</p><p className="text-[11px] text-gray-500 truncate">{p.categoryName || "Category"} · MRP Rs.{p.mrp || p.price} · Current Rs.{p.price}{p.discountPercentage > 0 ? ` · ${p.discountPercentage}% off` : ""}</p>{!p.inStock && <p className="text-[10px] text-red-500 font-semibold">Out of stock (hidden on storefront)</p>}</div><div className="flex items-center gap-1"><button type="button" className="p-1 text-gray-500 hover:text-[#2874F0] disabled:opacity-30" disabled={idx===0} onClick={() => moveProduct(section.key, p.id, -1)}><ArrowUp size={14} /></button><button type="button" className="p-1 text-gray-500 hover:text-[#2874F0] disabled:opacity-30" disabled={idx===selected.length-1} onClick={() => moveProduct(section.key, p.id, 1)}><ArrowDown size={14} /></button><button type="button" className="p-1 text-red-500 hover:bg-red-50 rounded" onClick={() => removeProduct(section.key, p.id)}><Trash2 size={14} /></button></div></div>{section.key === "deals-of-day" && (<div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-14"><div><label className="block text-[10px] font-semibold text-gray-600 mb-1">Deal Price (Rs.)</label><Input type="number" min={0} step="1" value={ov.dealPrice ?? ""} onChange={(e) => { const v = e.target.value; updateDealOverride(section.key, p.id, { dealPrice: v === "" ? null : Math.max(0, Number(v)) }); }} className="h-8 text-xs" placeholder={`<= ${p.mrp || p.price}`} /></div><div><label className="block text-[10px] font-semibold text-gray-600 mb-1">Badges (comma separated)</label><Input value={badgeText} onChange={(e) => { const badges = e.target.value.split(",").map((b) => b.trim()).filter(Boolean).slice(0,5); updateDealOverride(section.key, p.id, { badges }); }} className="h-8 text-xs" placeholder="Deal of Day, Hot Deal" /></div><p className="sm:col-span-2 text-[10px] text-gray-500">Deal price/badges apply only while Deals timer is active. After timeout, original product price and no deal badges are shown.</p></div>)}</div>); })}</div></div>
                <div className="border border-gray-200 rounded-sm"><div className="px-3 py-2 border-b border-gray-100 bg-gray-50"><p className="text-xs font-bold text-[#212121] mb-2">Add Products</p><div className="relative"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" /><Input value={searchBySection[section.key] || ""} onChange={(e) => setSearchBySection((p) => ({ ...p, [section.key]: e.target.value }))} placeholder="Search by product name, brand, category..." className="h-8 text-xs pl-8 bg-white" /></div></div><div className="p-2 space-y-2 max-h-[360px] overflow-auto">{candidates.length === 0 ? <p className="text-xs text-gray-400 p-3 text-center">No matching products.</p> : candidates.map((p) => (<div key={p.id} className="flex items-center gap-2 border border-gray-100 rounded-sm p-2"><div className="relative w-11 h-11 bg-gray-50 rounded border border-gray-100 overflow-hidden shrink-0">{p.thumbnail ? <Image src={p.thumbnail} alt={p.title} fill className="object-contain p-1" /> : null}</div><div className="min-w-0 flex-1"><p className="text-xs font-medium text-[#212121] truncate">{p.title}</p><p className="text-[11px] text-gray-500 truncate">{p.brandName || "Brand"} · {p.categoryName || "Category"}</p></div><Button type="button" size="sm" variant="outline" className="h-7 text-xs px-2" onClick={() => addProduct(section.key, p.id)} disabled={section.mode === "auto"}><Plus size={12} className="mr-1" />Add</Button></div>))}{section.mode === "auto" && <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-100 rounded p-2">Auto mode uses automatic rules. Switch to Manual/Hybrid to pin products.</p>}</div></div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}