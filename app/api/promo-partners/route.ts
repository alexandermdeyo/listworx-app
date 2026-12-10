import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { isPartnerLive, normalizePartnerType as normalizeType } from '@/lib/partners/rules';

// Public: no contact details or member discount codes (those live in
// promo_partner_private and are only shown to signed-in contractors).
const PUBLIC_COLUMNS =
  'id, name, logo_url, link_url, is_featured, display_order, partner_type, description, category, member_perk, trades, county_ids, is_visible, starts_at, ends_at';
const ADMIN_COLUMNS =
  'id, name, logo_url, link_url, is_visible, is_featured, display_order, partner_type, description, category, member_perk, trades, county_ids, starts_at, ends_at, created_at, updated_at';

const text = (v: unknown, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) || null : null);
const dateOrNull = (v: unknown) => {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
const tradesList = (v: unknown) =>
  Array.isArray(v) ? Array.from(new Set(v.map((t) => String(t).trim()).filter(Boolean))).slice(0, 40) : [];

/** Optional fields shared by create and update. */
function detailFields(raw: Record<string, any>) {
  const out: Record<string, unknown> = {};
  if ('description' in raw) out.description = text(raw.description, 400);
  if ('category' in raw) out.category = text(raw.category, 80);
  if ('member_perk' in raw) out.member_perk = text(raw.member_perk, 200);
  if ('trades' in raw) out.trades = tradesList(raw.trades);
  if ('county_ids' in raw) out.county_ids = Array.isArray(raw.county_ids) ? Array.from(new Set(raw.county_ids.map((c: unknown) => String(c).trim()).filter((c: string) => /^[\w-]{1,64}$/.test(c)))).slice(0, 200) : [];
  if ('starts_at' in raw) out.starts_at = dateOrNull(raw.starts_at);
  if ('ends_at' in raw) out.ends_at = dateOrNull(raw.ends_at);
  return out;
}

async function savePrivate(supabase: ReturnType<typeof createSupabaseAdminClient>, id: string, raw: Record<string, any>) {
  if (!('perk_code' in raw) && !('contact_name' in raw) && !('contact_email' in raw)) return;
  const row: Record<string, unknown> = { partner_id: id, updated_at: new Date().toISOString() };
  if ('perk_code' in raw) row.perk_code = text(raw.perk_code, 80);
  if ('contact_name' in raw) row.contact_name = text(raw.contact_name, 120);
  if ('contact_email' in raw) row.contact_email = text(raw.contact_email, 200)?.toLowerCase() || null;
  await supabase.from('promo_partner_private').upsert(row, { onConflict: 'partner_id' });
}

/**
 * Confirms the caller is an admin via the `Authorization: Bearer <access_token>`
 * header (same pattern as /api/admin/site-content). Returns the admin client on
 * success, or null.
 */
async function requireAdmin(request: NextRequest) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return null;

  const supabase = createSupabaseAdminClient();
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return null;

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (profile?.role !== 'ADMIN') return null;
  return supabase;
}

// GET /api/promo-partners            → visible partners, ordered for display
// GET /api/promo-partners?all=true   → every partner (admin manager); requires admin
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get('all') === 'true';

    if (all) {
      const supabase = await requireAdmin(request);
      if (!supabase) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const { data, error } = await supabase
        .from('promo_partners')
        .select(ADMIN_COLUMNS)
        .order('is_featured', { ascending: false })
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw error;
      const ids = (data || []).map((p: any) => p.id);
      const since = new Date(Date.now() - 30 * 86400000).toISOString();
      const [{ data: priv }, { data: logins }] = ids.length
        ? await Promise.all([
            supabase.from('promo_partner_private').select('*').in('partner_id', ids),
            supabase.from('promo_partner_users').select('partner_id, user_id').in('partner_id', ids),
          ])
        : [{ data: [] }, { data: [] }];
      // Exact counts per partner (not row downloads, which cap at 1,000).
      const counts = await Promise.all(
        ids.map(async (pid: string) => {
          const [all, recent] = await Promise.all([
            supabase.from('promo_partner_clicks').select('id', { count: 'exact', head: true }).eq('partner_id', pid),
            supabase.from('promo_partner_clicks').select('id', { count: 'exact', head: true }).eq('partner_id', pid).gte('clicked_at', since),
          ]);
          return [pid, { total: all.count || 0, recent: recent.count || 0 }] as const;
        }),
      );
      const countMap = new Map(counts);
      const partners = (data || []).map((p: any) => {
        const pr = (priv || []).find((x: any) => x.partner_id === p.id) || {};
        return {
          ...p,
          perk_code: pr.perk_code || '',
          contact_name: pr.contact_name || '',
          contact_email: pr.contact_email || '',
          clicks_total: countMap.get(p.id)?.total || 0,
          clicks_30d: countMap.get(p.id)?.recent || 0,
          login_count: (logins || []).filter((l: any) => l.partner_id === p.id).length,
          is_live: isPartnerLive(p),
        };
      });
      return NextResponse.json({ partners });
    }

    const supabase = createSupabaseAdminClient();
    const { data, error } = await supabase
      .from('promo_partners')
      .select(PUBLIC_COLUMNS)
      .eq('is_visible', true)
      .not('logo_url', 'is', null)
      .neq('logo_url', '')
      .order('is_featured', { ascending: false })
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    const partners = (data || [])
      .filter((p: any) => isPartnerLive(p))
      .map(({ is_visible, starts_at, ends_at, ...p }: any) => p);
    return NextResponse.json({ partners }, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch {
    // Fail closed — the homepage section renders nothing on an empty list.
    return NextResponse.json({ partners: [] }, { status: 200 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await requireAdmin(request);
  if (!supabase) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const name = (body.name || '').trim();
  const logo_url = (body.logo_url || '').trim();
  if (!name || !logo_url) {
    return NextResponse.json({ error: 'name and logo_url are required' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('promo_partners')
    .insert({
      name,
      logo_url,
      link_url: (body.link_url || '').trim() || null,
      is_visible: Boolean(body.is_visible),
      is_featured: Boolean(body.is_featured),
      display_order: Number.isFinite(body.display_order) ? Math.trunc(body.display_order) : 0,
      partner_type: normalizeType(body.partner_type),
      ...detailFields(body),
    })
    .select(ADMIN_COLUMNS)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await savePrivate(supabase, data.id, body);
  return NextResponse.json(data, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const supabase = await requireAdmin(request);
  if (!supabase) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { id, ...raw } = body;
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof raw.name === 'string') updates.name = raw.name.trim();
  if (typeof raw.logo_url === 'string') updates.logo_url = raw.logo_url.trim();
  if ('link_url' in raw) updates.link_url = (raw.link_url || '').trim() || null;
  if ('is_visible' in raw) updates.is_visible = Boolean(raw.is_visible);
  if ('is_featured' in raw) updates.is_featured = Boolean(raw.is_featured);
  if ('partner_type' in raw) updates.partner_type = normalizeType(raw.partner_type);
  if ('display_order' in raw && Number.isFinite(raw.display_order)) {
    updates.display_order = Math.trunc(raw.display_order);
  }
  Object.assign(updates, detailFields(raw));

  const { data, error } = await supabase
    .from('promo_partners')
    .update(updates)
    .eq('id', id)
    .select(ADMIN_COLUMNS)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await savePrivate(supabase, id, raw);
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest) {
  const supabase = await requireAdmin(request);
  if (!supabase) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const { error } = await supabase.from('promo_partners').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
