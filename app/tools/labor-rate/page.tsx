import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { checkToolAccess, getTool } from '@/lib/toolbox/registry';
import { pageMetadata } from '@/lib/seo';
import LaborRateTool from './LaborRateTool';

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  title: 'Free Labor Rate Calculator for Contractors | ListWorx',
  description:
    'Find what an hour of labor really costs once payroll taxes, workers’ comp, benefits and unbilled time are counted, and the rate you need to bill. Free, with a PDF download.',
  path: '/tools/labor-rate',
});

/** Free tool. While it is a draft only admins can open it; everyone else gets a 404. */
export default async function LaborRatePage() {
  const tool = getTool('labor-rate');
  let isAdmin = false;
  try {
    const { data } = await createClient().auth.getUser();
    if (data.user) {
      const { data: profile } = await createSupabaseAdminClient().from('users').select('role').eq('id', data.user.id).maybeSingle();
      isAdmin = profile?.role === 'ADMIN';
    }
  } catch {
    /* signed out */
  }
  if (!checkToolAccess(tool, { signedIn: isAdmin, tier: null, isAdmin }).ok) notFound();
  return <LaborRateTool />;
}
