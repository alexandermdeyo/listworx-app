import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';

const SOCIAL_FIELDS = [
  'facebook_url',
  'instagram_url',
  'tiktok_url',
  'linkedin_url',
  'youtube_url',
  'google_business_url',
  'google_review_url',
  'yelp_url',
  'bbb_url',
] as const;

const PROFILE_FIELDS = [
  'company_name',
  'owner_name',
  'email',
  'phone',
  'tagline',
  'business_description',
  'bio',
  'years_in_business',
  'website',
  'business_website',
  'show_phone_public',
  'show_email_public',
  'featured_on_homepage',
  'is_media_partner',
  'media_quarterly_rate',
  'ironclad_certified',
  'admin_notes',
  'profile_published',
  'profile_video_url',
  'profile_video_title',
  'profile_video_description',
  'profile_video_is_public',
  ...SOCIAL_FIELDS,
] as const;

async function logAudit(
  supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>,
  adminId: string,
  contractorId: string,
  action: string,
  changes: Record<string, any>
) {
  await supabaseAdmin.from('audit_logs').insert({
    user_id: adminId,
    action,
    table_name: 'contractor_profiles',
    record_id: contractorId,
    changes: { admin_id: adminId, ...changes },
    created_at: new Date().toISOString(),
  });
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();
  const contractorId = params.id;

  try {
    const [
      profileRes,
      countiesRes,
      allCountiesRes,
      categoriesRes,
      allCategoriesRes,
      subscriptionRes,
      purchasesRes,
      workPhotosRes,
      projectPhotosRes,
      workVideosRes,
    ] = await Promise.all([
      supabaseAdmin.from('contractor_profiles').select('*, users(email, phone)').eq('id', contractorId).maybeSingle(),
      supabaseAdmin.from('contractor_counties').select('county_id, counties(id, name, state_code)').eq('contractor_id', contractorId),
      supabaseAdmin.from('counties').select('id, name, state_code').order('name'),
      supabaseAdmin.from('contractor_categories').select('category_id, categories(id, name)').eq('contractor_id', contractorId),
      supabaseAdmin.from('categories').select('id, name').order('name'),
      supabaseAdmin.from('subscriptions').select('*, tiers(name)').eq('contractor_id', contractorId).maybeSingle(),
      supabaseAdmin.from('contractor_purchases').select('*').eq('contractor_id', contractorId).order('purchased_at', { ascending: false }),
      supabaseAdmin.from('contractor_work_photos').select('*').eq('contractor_id', contractorId).order('display_order'),
      supabaseAdmin.from('contractor_project_photos').select('*').eq('contractor_id', contractorId).order('display_order'),
      supabaseAdmin.from('contractor_work_videos').select('*').eq('contractor_id', contractorId).order('display_order'),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (!profileRes.data) return NextResponse.json({ error: 'Contractor not found' }, { status: 404 });

    return NextResponse.json({
      profile: profileRes.data,
      counties: (countiesRes.data || []).map((r: any) => r.counties).filter(Boolean),
      allCounties: allCountiesRes.data || [],
      trades: (categoriesRes.data || []).map((r: any) => r.categories).filter(Boolean),
      allTrades: allCategoriesRes.data || [],
      subscription: subscriptionRes.data || null,
      purchases: purchasesRes.data || [],
      workPhotos: workPhotosRes.data || [],
      projectPhotos: projectPhotosRes.data || [],
      workVideos: workVideosRes.data || [],
    });
  } catch (err: any) {
    console.error('Admin contractor detail GET error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();
  const contractorId = params.id;

  try {
    const body = await request.json();
    const { countyIds, tradeIds, purchasedAddons, ...rest } = body as {
      countyIds?: string[];
      tradeIds?: string[];
      purchasedAddons?: string[];
      [key: string]: any;
    };

    const updatePayload: Record<string, any> = {};
    for (const field of PROFILE_FIELDS) {
      if (field in rest) updatePayload[field] = rest[field];
    }
    if (Array.isArray(purchasedAddons)) updatePayload.purchased_addons = purchasedAddons;

    if (Object.keys(updatePayload).length > 0) {
      updatePayload.updated_at = new Date().toISOString();
      const { error } = await supabaseAdmin.from('contractor_profiles').update(updatePayload).eq('id', contractorId);
      if (error) throw error;
    }

    if (Array.isArray(countyIds)) {
      const { data: existing } = await supabaseAdmin
        .from('contractor_counties')
        .select('county_id')
        .eq('contractor_id', contractorId);
      const existingIds = (existing || []).map((r: any) => r.county_id);
      const toAdd = countyIds.filter((id) => !existingIds.includes(id));
      const toRemove = existingIds.filter((id: string) => !countyIds.includes(id));
      if (toRemove.length) {
        await supabaseAdmin.from('contractor_counties').delete().eq('contractor_id', contractorId).in('county_id', toRemove);
      }
      if (toAdd.length) {
        await supabaseAdmin.from('contractor_counties').insert(toAdd.map((county_id) => ({ contractor_id: contractorId, county_id })));
      }
    }

    if (Array.isArray(tradeIds)) {
      const { data: existing } = await supabaseAdmin
        .from('contractor_categories')
        .select('category_id')
        .eq('contractor_id', contractorId);
      const existingIds = (existing || []).map((r: any) => r.category_id);
      const toAdd = tradeIds.filter((id) => !existingIds.includes(id));
      const toRemove = existingIds.filter((id: string) => !tradeIds.includes(id));
      if (toRemove.length) {
        await supabaseAdmin.from('contractor_categories').delete().eq('contractor_id', contractorId).in('category_id', toRemove);
      }
      if (toAdd.length) {
        await supabaseAdmin.from('contractor_categories').insert(toAdd.map((category_id) => ({ contractor_id: contractorId, category_id })));
      }
    }

    await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_profile_edit', {
      fields: Object.keys(updatePayload).filter((k) => k !== 'updated_at'),
      countyIds: Array.isArray(countyIds) ? countyIds.length : undefined,
      tradeIds: Array.isArray(tradeIds) ? tradeIds.length : undefined,
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Admin contractor detail PATCH error:', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
