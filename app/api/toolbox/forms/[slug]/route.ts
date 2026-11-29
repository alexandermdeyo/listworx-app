import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { authorizeTool, deniedResponse } from '@/lib/server/toolbox-access';
import { getChecklist } from '@/lib/toolbox/checklists';
import { buildFormPdf } from '@/lib/toolbox/form-pdf';
import { tierHasDocLogo, tierHasPaidTools } from '@/lib/toolbox/registry';

export const dynamic = 'force-dynamic';

async function bytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || '';
    if (!/image\/(png|jpe?g)/.test(type)) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.length <= 3_000_000 ? buf : null;
  } catch {
    return null;
  }
}

/**
 * GET /api/toolbox/forms/:slug - the print-and-fill PDF for a checklist.
 * Free forms download for anyone; paid forms need a verified Growth or Business Pro
 * membership, checked here on the server. Business Pro members get their logo on it.
 */
export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  const checklist = getChecklist(params.slug);
  const { tool, viewer, access } = await authorizeTool(request, params.slug);
  if (!checklist || !tool) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!access.ok) {
    const d = deniedResponse(access);
    return NextResponse.json(d.body, { status: d.status });
  }

  const origin = request.nextUrl.origin;
  let companyName: string | null = null;
  let logo: Uint8Array | null = null;
  if (viewer.contractorId && tierHasPaidTools(viewer.tier)) {
    const { data: cp } = await createSupabaseAdminClient()
      .from('contractor_profiles')
      .select('company_name, logo_url')
      .eq('id', viewer.contractorId)
      .maybeSingle();
    companyName = cp?.company_name || null;
    if (tierHasDocLogo(viewer.tier) && cp?.logo_url && /^https:\/\//.test(cp.logo_url)) logo = await bytes(cp.logo_url);
  }

  const [wordmark, shield] = await Promise.all([
    bytes(`${origin}/brand/badge-kit/listworx-wordmark-for-dark-backgrounds-560.png`),
    bytes(`${origin}/brand/badge-kit/ironclad-standards-240.png`),
  ]);
  const pdf = await buildFormPdf(checklist, { companyName, logo, wordmark, shield });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="ListWorx-${checklist.slug}.pdf"`,
      // Branded per member, so never cached by shared caches.
      'Cache-Control': 'private, no-store',
    },
  });
}
