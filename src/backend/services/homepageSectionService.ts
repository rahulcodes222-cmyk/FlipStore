import { HomepageSectionModel, ProductModel } from '@/backend/models';
import { isPubliclyVisibleProduct, syncProductApprovalState } from '@/backend/utils/productApproval';
import type { HomepageSectionKey, HomepageSectionMode } from '@/backend/models/HomepageSection';

export interface HomepageDealOverride {
  productId: string;
  dealPrice: number | null;
  badges: string[];
}

export interface HomepageSectionConfig {
  key: HomepageSectionKey;
  title: string;
  subtitle: string;
  enabled: boolean;
  mode: HomepageSectionMode;
  limit: number;
  productIds: string[];
  viewAllHref: string;
  timerEndsAt: string | null;
  dealOverrides: HomepageDealOverride[];
}

export interface HomepageSectionPublic extends HomepageSectionConfig {
  products: any[];
}

export const HOMEPAGE_SECTION_DEFS: HomepageSectionConfig[] = [
  { key: 'deals-of-day', title: 'Deals of the Day', subtitle: 'Top discounts ending tonight – grab them before stock runs out', enabled: true, mode: 'hybrid', limit: 5, productIds: [], viewAllHref: '/offers', timerEndsAt: null, dealOverrides: [] },
  { key: 'trending', title: 'Trending Products', subtitle: 'Most popular items Indian shoppers are loving right now', enabled: true, mode: 'hybrid', limit: 5, productIds: [], viewAllHref: '/search?q=trending', timerEndsAt: null, dealOverrides: [] },
  { key: 'best-selling', title: 'Best-Selling Products', subtitle: 'Customer favorites with 4.5+ star ratings and Flipkart Assured badge', enabled: true, mode: 'hybrid', limit: 5, productIds: [], viewAllHref: '/search?q=bestseller', timerEndsAt: null, dealOverrides: [] },
  { key: 'home-lifestyle', title: 'Home & Lifestyle Essentials', subtitle: 'Transform your space with modern furniture, appliances & kitchen gear', enabled: true, mode: 'hybrid', limit: 5, productIds: [], viewAllHref: '/category/home-furniture', timerEndsAt: null, dealOverrides: [] },
];

function cleanId(v: any): string { return typeof v === 'string' ? v.trim() : ''; }
function sanitizeIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>(); const out: string[] = [];
  for (const id of ids) { const v = cleanId(id); if (!v || !/^[a-f\d]{24}$/i.test(v) || seen.has(v)) continue; seen.add(v); out.push(v); }
  return out;
}

function sanitizeTimerEndsAt(value: unknown, fallback: string | null): string | null {
  if (value === null || value === '') return null;
  if (typeof value === 'string' || value instanceof Date) {
    const d = new Date(value as any);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallback;
}

function sanitizeDealOverrides(value: unknown): HomepageDealOverride[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: HomepageDealOverride[] = [];
  for (const raw of value) {
    const productId = cleanId((raw as any)?.productId);
    if (!productId || !/^[a-f\d]{24}$/i.test(productId) || seen.has(productId)) continue;
    seen.add(productId);
    const dpRaw = (raw as any)?.dealPrice;
    const dealPrice = dpRaw === null || dpRaw === '' || dpRaw === undefined ? null : Number(dpRaw);
    const badges = Array.isArray((raw as any)?.badges)
      ? (raw as any).badges.map((b: any) => String(b || '').trim().slice(0, 40)).filter(Boolean).slice(0, 5)
      : [];
    out.push({
      productId,
      dealPrice: dealPrice !== null && Number.isFinite(dealPrice) && dealPrice >= 0 ? Math.round(dealPrice * 100) / 100 : null,
      badges,
    });
  }
  return out.slice(0, 50);
}

export function sanitizeSectionInput(input: Partial<HomepageSectionConfig>, fallback: HomepageSectionConfig): HomepageSectionConfig {
  const mode: HomepageSectionMode = input.mode === 'manual' || input.mode === 'auto' || input.mode === 'hybrid' ? input.mode : fallback.mode;
  const limitRaw = Number(input.limit);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(20, Math.floor(limitRaw))) : fallback.limit;
  return {
    key: fallback.key,
    title: String(input.title ?? fallback.title).trim().slice(0, 120) || fallback.title,
    subtitle: String(input.subtitle ?? fallback.subtitle).trim().slice(0, 240),
    enabled: typeof input.enabled === 'boolean' ? input.enabled : fallback.enabled,
    mode, limit,
    productIds: sanitizeIds(input.productIds),
    viewAllHref: String(input.viewAllHref ?? fallback.viewAllHref).trim().slice(0, 300),
    timerEndsAt: sanitizeTimerEndsAt((input as any).timerEndsAt, fallback.timerEndsAt ?? null),
    dealOverrides: sanitizeDealOverrides((input as any).dealOverrides ?? fallback.dealOverrides),
  };
}

function toPublicProduct(p: any) {
  const obj = p?.toObject ? p.toObject() : p;
  syncProductApprovalState(obj);
  const images = Array.isArray(obj?.images) ? obj.images.map((img: any) => (typeof img === 'string' ? img : img?.url)).filter(Boolean) : [];
  const primary = Array.isArray(obj?.images) ? (obj.images.find((i: any) => i?.isPrimary) || obj.images[0]) : null;
  const thumbnail = typeof primary === 'string' ? primary : primary?.url || images[0] || '';
  const categoryName = String(obj?.category || obj?.categoryName || '');
  return {
    id: String(obj?._id || obj?.id || ''),
    title: String(obj?.name || obj?.title || ''),
    slug: String(obj?.slug || ''),
    brandId: String(obj?.brandId || ''),
    brandName: String(obj?.brand || obj?.brandName || ''),
    categoryId: String(obj?.categoryId || ''),
    categoryName,
    categorySlug: String(obj?.categorySlug || categoryName.toLowerCase().replace(/\s+/g, '-')),
    description: String(obj?.description || ''),
    shortDescription: String(obj?.shortDescription || ''),
    highlights: Array.isArray(obj?.highlights) ? obj.highlights : [],
    specifications: obj?.specifications && typeof obj.specifications === 'object' ? obj.specifications : {},
    price: Number(obj?.price || 0),
    mrp: Number(obj?.mrp || obj?.price || 0),
    discountPercentage: Number(obj?.discountPercentage || 0),
    rating: Number(obj?.rating || 0),
    ratingCount: Number(obj?.reviewCount || obj?.ratingCount || 0),
    reviewCount: Number(obj?.reviewCount || obj?.ratingCount || 0),
    images, thumbnail,
    stock: Number(obj?.stock || 0),
    inStock: Number(obj?.stock || 0) > 0,
    isAssured: !!obj?.isAssured,
    isFreeDelivery: !!obj?.isFreeDelivery,
    estimatedDeliveryDays: Number(obj?.estimatedDeliveryDays || 3),
    seller: { id: String(obj?.sellerId || ''), name: String(obj?.sellerName || obj?.seller?.name || 'Seller'), rating: Number(obj?.seller?.rating || obj?.rating || 0) },
    tags: Array.isArray(obj?.tags) ? obj.tags : [],
    createdAt: obj?.createdAt ? new Date(obj.createdAt).toISOString() : new Date().toISOString(),
  };
}

async function getVisibleProductsByIds(ids: string[]) {
  if (!ids.length) return [] as any[];
  const docs = await ProductModel.find({ _id: { $in: ids } }).lean().exec();
  const map = new Map<string, any>();
  for (const doc of docs) { if (!isPubliclyVisibleProduct(doc)) continue; map.set(String((doc as any)._id), toPublicProduct(doc)); }
  return ids.map((id) => map.get(id)).filter(Boolean);
}

function isDealActive(cfg: HomepageSectionConfig): boolean {
  if (cfg.key !== 'deals-of-day') return false;
  if (!cfg.timerEndsAt) return false;
  const end = new Date(cfg.timerEndsAt).getTime();
  return Number.isFinite(end) && end > Date.now();
}

function applyDealOverrides(products: any[], cfg: HomepageSectionConfig): any[] {
  if (cfg.key !== 'deals-of-day') return products;
  const active = isDealActive(cfg);
  const byId = new Map((cfg.dealOverrides || []).map((o) => [String(o.productId), o]));
  return products.map((p: any) => {
    const o = byId.get(String(p?.id || ''));
    if (!o) return p;
    const baseMrp = Number(p?.mrp || p?.price || 0);
    const dealPrice = o.dealPrice !== null && o.dealPrice !== undefined && Number.isFinite(Number(o.dealPrice)) ? Number(o.dealPrice) : null;
    if (active && dealPrice !== null && dealPrice >= 0 && baseMrp > 0) {
      const finalPrice = Math.min(dealPrice, baseMrp);
      const discountPercentage = baseMrp > finalPrice ? Math.round(((baseMrp - finalPrice) / baseMrp) * 100) : 0;
      return {
        ...p,
        price: finalPrice,
        mrp: baseMrp,
        discountPercentage,
        dealActive: true,
        dealEndsAt: cfg.timerEndsAt,
        dealBadges: Array.isArray(o.badges) ? o.badges : [],
        originalPrice: Number(p?.originalPrice ?? p?.price ?? finalPrice),
      };
    }
    const originalPrice = Number(p?.price || 0);
    const originalMrp = Number(p?.mrp || originalPrice || 0);
    return {
      ...p,
      price: originalPrice,
      mrp: originalMrp,
      discountPercentage: originalMrp > originalPrice ? Math.round(((originalMrp - originalPrice) / originalMrp) * 100) : 0,
      dealActive: false,
      dealEndsAt: cfg.timerEndsAt,
      dealBadges: [],
    };
  });
}

function autoSortForKey(key: HomepageSectionKey): Record<string, 1 | -1> {
  switch (key) {
    case 'deals-of-day': return { discountPercentage: -1, rating: -1, createdAt: -1 };
    case 'trending': return { unitsSold: -1, rating: -1, createdAt: -1 };
    case 'best-selling': return { unitsSold: -1, reviewCount: -1, rating: -1 };
    case 'home-lifestyle': return { createdAt: -1, rating: -1 };
    default: return { createdAt: -1 };
  }
}

function autoFilterForKey(key: HomepageSectionKey): Record<string, any> {
  if (key === 'home-lifestyle') return { $or: [{ category: /home|lifestyle|furniture|kitchen|decor/i }, { categorySlug: /home|lifestyle|furniture|kitchen|decor/i }] };
  return {};
}

async function getAutoProducts(key: HomepageSectionKey, limit: number, excludeIds: Set<string>) {
  if (limit <= 0) return [] as any[];
  const docs = await ProductModel.find({ ...autoFilterForKey(key), stock: { $gt: 0 } }).sort(autoSortForKey(key) as any).limit(Math.max(limit * 4, 20)).lean().exec();
  const out: any[] = [];
  for (const doc of docs) {
    if (!isPubliclyVisibleProduct(doc)) continue;
    const id = String((doc as any)._id);
    if (excludeIds.has(id)) continue;
    out.push(toPublicProduct(doc)); excludeIds.add(id);
    if (out.length >= limit) break;
  }
  return out;
}

export async function ensureHomepageSections() {
  for (const def of HOMEPAGE_SECTION_DEFS) {
    await HomepageSectionModel.updateOne({ key: def.key }, { $setOnInsert: { ...def } }, { upsert: true }).exec();
  }
}

export async function getHomepageSectionConfigs(): Promise<HomepageSectionConfig[]> {
  await ensureHomepageSections();
  const docs = await HomepageSectionModel.find({ key: { $in: HOMEPAGE_SECTION_DEFS.map((d) => d.key) } }).lean().exec();
  const byKey = new Map(docs.map((d: any) => [String(d.key), d]));
  return HOMEPAGE_SECTION_DEFS.map((def) => { const doc: any = byKey.get(def.key); return doc ? sanitizeSectionInput(doc, def) : def; });
}

export async function updateHomepageSectionConfig(key: HomepageSectionKey, input: Partial<HomepageSectionConfig>, actorId?: string) {
  const fallback = HOMEPAGE_SECTION_DEFS.find((d) => d.key === key);
  if (!fallback) throw new Error('Invalid homepage section key.');
  const sanitized = sanitizeSectionInput(input, fallback);
  const doc = await HomepageSectionModel.findOneAndUpdate({ key }, { $set: { ...sanitized, updatedBy: actorId || null } }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean().exec();
  return sanitizeSectionInput(doc as any, fallback);
}

export async function getPublicHomepageSections(): Promise<HomepageSectionPublic[]> {
  const configs = await getHomepageSectionConfigs();
  const sections: HomepageSectionPublic[] = [];
  for (const cfg of configs) {
    if (!cfg.enabled) { sections.push({ ...cfg, products: [] }); continue; }
    const manualIds = cfg.mode === 'auto' ? [] : cfg.productIds;
    const manualProducts = await getVisibleProductsByIds(manualIds);
    const selected: any[] = []; const seen = new Set<string>();
    for (const p of manualProducts) { if (selected.length >= cfg.limit) break; if (seen.has(p.id)) continue; selected.push(p); seen.add(p.id); }
    if ((cfg.mode === 'auto' || cfg.mode === 'hybrid') && selected.length < cfg.limit) {
      const auto = await getAutoProducts(cfg.key, cfg.limit - selected.length, seen);
      selected.push(...auto);
    }
    const finalProducts = applyDealOverrides(selected.slice(0, cfg.limit), cfg);
    sections.push({ ...cfg, products: finalProducts });
  }
  return sections;
}


export async function getActiveDealOverrideMap(productIds: string[]): Promise<Map<string, { dealPrice: number | null; badges: string[]; timerEndsAt: string | null }>> {
  const ids = sanitizeIds(productIds);
  const map = new Map<string, { dealPrice: number | null; badges: string[]; timerEndsAt: string | null }>();
  if (!ids.length) return map;
  const cfgDoc: any = await HomepageSectionModel.findOne({ key: 'deals-of-day' }).lean().exec();
  if (!cfgDoc) return map;
  const cfg = sanitizeSectionInput(cfgDoc, HOMEPAGE_SECTION_DEFS.find((d) => d.key === 'deals-of-day')!);
  if (!isDealActive(cfg)) return map;
  for (const o of cfg.dealOverrides || []) {
    if (!ids.includes(o.productId)) continue;
    map.set(o.productId, { dealPrice: o.dealPrice ?? null, badges: Array.isArray(o.badges) ? o.badges : [], timerEndsAt: cfg.timerEndsAt ?? null });
  }
  return map;
}
