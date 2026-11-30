import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { getChecklist } from '@/lib/toolbox/checklists';
import { buildFormPdf } from '@/lib/toolbox/form-pdf';
import { REALTOR_HANDOUTS } from '@/lib/toolbox/realtor-handouts';

export const dynamic = 'force-dynamic';

async function bytes(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url, { cache: 'force-cache' });
    if (!res.ok) return null;
    if (!/image\/(png|jpe?g)/.test(res.headers.get('content-type') || '')) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.length <= 3_000_000 ? buf : null;
  } catch {
    return null;
  }
}

/**
 * GET /api/realtor/handouts/:slug - a client handout co-branded for the
 * signed-in realtor: their name (and logo, if their Brand Kit has a PNG or JPG
 * logo) in the header, and "Shared by" with their brokerage and phone in the footer.
 */
export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  if (!REALTOR_HANDOUTS.some((h) => h.slug === params.slug)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const checklist = getChecklist(params.slug);
  if (!checklist) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: 'Sign in' }, { status: 401 });
  const db = createSupabaseAdminClient();
  const { data: u } = await db.from('users').select('role, name, email').eq('id', user.id).maybeSingle();
  if (u?.role !== 'REALTOR' && u?.role !== 'ADMIN') return NextResponse.json({ error: 'Realtor accounts only' }, { status: 403 });

  const [{ data: kit }, { data: rp }] = await Promise.all([
    db.from('realtor_brand_kits').select('display_name, brokerage_name, phone, personal_logo_url, brokerage_logo_url').eq('user_id', user.id).maybeSingle(),
    db.from('realtor_profiles').select('brokerage_name, phone, logo_url').eq('user_id', user.id).maybeSingle(),
  ]);
  const name = String(kit?.display_name || u?.name || '').trim() || 'Your Realtor';
  const brokerage = kit?.brokerage_name || rp?.brokerage_name || null;
  const phone = kit?.phone || rp?.phone || null;
  const logoUrl = [kit?.personal_logo_url, kit?.brokerage_logo_url, rp?.logo_url].find((x) => x && /^https:\/\//.test(x));

  const origin = request.nextUrl.origin;
  const [logo, wordmark, shield] = await Promise.all([
    logoUrl ? bytes(logoUrl) : Promise.resolve(null),
    bytes(`${origin}/brand/badge-kit/listworx-wordmark-for-dark-backgrounds-560.png`),
    bytes(`${origin}/brand/badge-kit/ironclad-standards-240.png`),
  ]);
  const pdf = await buildFormPdf(checklist, {
    companyName: logo ? name : null,
    logo,
    wordmark,
    shield,
    sharedBy: { name, detail: [brokerage, phone].filter(Boolean).join(' · ') || null },
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${checklist.slug}-from-${name.replace(/[^a-z0-9]+/gi, '-')}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
