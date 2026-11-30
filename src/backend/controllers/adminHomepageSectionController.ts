import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withDatabase } from '@/backend/middleware/connectDb';
import { withAuth } from '@/backend/middleware/auth';
import { withRole } from '@/backend/middleware/rbac';
import { USER_ROLES } from '@/backend/constants/roles';
import { HTTP_STATUS } from '@/backend/constants';
import { createErrorResponse, createSuccessResponse } from '@/backend/utils/response';
import { getHomepageSectionConfigs, updateHomepageSectionConfig } from '@/backend/services/homepageSectionService';
import type { HomepageSectionKey } from '@/backend/models/HomepageSection';

const sectionSchema = z.object({
  key: z.enum(['deals-of-day', 'trending', 'best-selling', 'home-lifestyle']),
  title: z.string().min(1).max(120),
  subtitle: z.string().max(240).optional().default(''),
  enabled: z.boolean(),
  mode: z.enum(['manual', 'auto', 'hybrid']),
  limit: z.number().int().min(1).max(20),
  productIds: z.array(z.string().regex(/^[a-f\d]{24}$/i)).max(50).optional().default([]),
  viewAllHref: z.string().max(300).optional().default(''),
  timerEndsAt: z.string().datetime().nullable().optional().default(null),
  dealOverrides: z.array(z.object({
    productId: z.string().regex(/^[a-f\d]{24}$/i),
    dealPrice: z.number().min(0).nullable().optional().default(null),
    badges: z.array(z.string().min(1).max(40)).max(5).optional().default([]),
  })).max(50).optional().default([]),
});

const patchSchema = z.object({
  sections: z.array(sectionSchema).min(1).max(10),
});

export const adminHomepageSectionsGET = withDatabase(withAuth(withRole(USER_ROLES.ADMIN)(async (): Promise<NextResponse> => {
  try {
    const sections = await getHomepageSectionConfigs();
    return NextResponse.json(createSuccessResponse(sections, { message: 'Homepage sections fetched.' }), { status: HTTP_STATUS.OK });
  } catch (error: any) {
    return NextResponse.json(createErrorResponse(error?.message || 'Failed to fetch homepage sections.', { code: 'HOMEPAGE_SECTIONS_FETCH_FAILED' }), { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
  }
})));

export const adminHomepageSectionsPATCH = withDatabase(withAuth(withRole(USER_ROLES.ADMIN)(async (req: any): Promise<NextResponse> => {
  try {
    const body = await (req as NextRequest).json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        createErrorResponse('Invalid request body.', { statusCode: HTTP_STATUS.UNPROCESSABLE_ENTITY, code: 'VALIDATION_ERROR', details: parsed.error.flatten().fieldErrors as Record<string, string[]> }),
        { status: HTTP_STATUS.UNPROCESSABLE_ENTITY },
      );
    }
    const actorId = req.user?.id;
    const updated = [] as any[];
    for (const section of parsed.data.sections) {
      updated.push(await updateHomepageSectionConfig(section.key as HomepageSectionKey, section, actorId));
    }
    return NextResponse.json(createSuccessResponse(updated, { message: 'Homepage sections updated.' }), { status: HTTP_STATUS.OK });
  } catch (error: any) {
    return NextResponse.json(createErrorResponse(error?.message || 'Failed to update homepage sections.', { code: 'HOMEPAGE_SECTIONS_UPDATE_FAILED' }), { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
  }
})));
