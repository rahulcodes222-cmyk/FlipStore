import { NextResponse } from 'next/server';
import { withDatabase } from '@/backend/middleware/connectDb';
import { createErrorResponse, createSuccessResponse } from '@/backend/utils/response';
import { HTTP_STATUS } from '@/backend/constants';
import { getPublicHomepageSections } from '@/backend/services/homepageSectionService';

export const GET = withDatabase(async (): Promise<NextResponse> => {
  try {
    const sections = await getPublicHomepageSections();
    return NextResponse.json(createSuccessResponse(sections, { message: 'Homepage sections fetched.' }), { status: HTTP_STATUS.OK });
  } catch (error: any) {
    return NextResponse.json(createErrorResponse(error?.message || 'Failed to fetch homepage sections.', { code: 'HOMEPAGE_SECTIONS_FETCH_FAILED' }), { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
  }
});
