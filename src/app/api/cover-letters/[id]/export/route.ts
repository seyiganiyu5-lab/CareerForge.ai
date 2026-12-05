import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/subscription/auth-helpers';
import { docWhere } from '@/lib/subscription/documents';
import { db } from '@/lib/db';
import { checkAndIncrementUsage } from '@/lib/subscription/service';
import { FEATURE_KEYS } from '@/lib/subscription/features';

type Params = { params: Promise<{ id: string }> };

/**
 * GET /api/cover-letters/[id]/export — Returns HTML for client-side PDF export
 */
export async function GET(_request: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthUser(_request);
    if (!auth) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const letter = await db.coverLetter.findFirst({
      where: { id, ...(await docWhere(auth.userId)) },
    });

    if (!letter) {
      return NextResponse.json({ success: false, error: 'Cover letter not found' }, { status: 404 });
    }

    // Return the cover letter data for client-side PDF rendering
    return NextResponse.json({
      success: true,
      coverLetter: letter,
    });
  } catch (error) {
    console.error('Cover letter export fetch error:', error);
    return NextResponse.json({ success: false, error: 'Failed to prepare export' }, { status: 500 });
  }
}

/**
 * POST /api/cover-letters/[id]/export — count a PDF download or print against
 * the plan's download limit (shared with CV downloads) before the browser makes it
 */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const auth = await getAuthUser(request);
    if (!auth) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const letter = await db.coverLetter.findFirst({ where: { id, ...(await docWhere(auth.userId)) }, select: { id: true } });
    if (!letter) return NextResponse.json({ success: false, error: 'Cover letter not found' }, { status: 404 });

    const access = await checkAndIncrementUsage(auth.userId, FEATURE_KEYS.PDF_EXPORT);
    if (!access.allowed) {
      return NextResponse.json(
        { success: false, error: access.reason === 'limit_reached' ? 'limit_reached' : 'upgrade_required', limit: access.limit, used: access.used },
        { status: 403 },
      );
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Cover letter export check error:', error);
    return NextResponse.json({ success: false, error: 'Failed to prepare export' }, { status: 500 });
  }
}
