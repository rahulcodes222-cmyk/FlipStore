import { NextRequest, NextResponse } from 'next/server';
import { adminHomepageSectionsGET, adminHomepageSectionsPATCH } from '@/backend/controllers/adminHomepageSectionController';

export async function GET(req: NextRequest): Promise<NextResponse> {
  return (await adminHomepageSectionsGET(req as any, null)) as NextResponse;
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  return (await adminHomepageSectionsPATCH(req as any, null)) as NextResponse;
}
