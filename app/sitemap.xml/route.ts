import { createSupabaseAdminClient } from '@/lib/supabase-admin';

const SITE_URL = 'https://listworx.co';

export const dynamic = 'force-dynamic';

/** Lists public pages and every published blog post for search engines. */
export async function GET() {
  const urls: { loc: string; lastmod?: string; priority: number }[] = [
    '', '/request', '/contractors', '/realtors', '/ironclad', '/about', '/faq', '/blog',
    '/media-partners', '/media-partners/kevin-craig', '/become-a-supplier-partner', '/become-a-brokerage-partner', '/contact', '/apply',
    '/academy', '/listing-studio',
    '/flat-monthly-contractor-network', '/vs/angi', '/vs/homeadvisor', '/vs/thumbtack', '/building-listworx',
    '/pricing', '/scorecard', '/newsletter', '/toolbox', '/tools/labor-rate', '/tools/break-even', '/tools/final-walkthrough', '/tools/before-after-photos', '/tools/ironclad-self-assessment', '/tools/hiring-a-contractor', '/tools/home-sale-prep', '/tools/home-sale', '/tools/new-homeowner', '/tools/home-maintenance', '/tools/rental-property', '/tools/fix-and-flip', '/tools/rental-property-walkthrough', '/media-services', '/faith-and-purpose', '/learning-center',
    '/learning-center/how-to-hire-a-contractor', '/learning-center/ironclad-standards-explained',
    '/learning-center/realtor-pre-listing-repairs', '/learning-center/getting-started-on-listworx',
    // Not listed yet: /terms and /privacy (pending owner review of the address
    // they display) and contractor profiles (no profiles are currently public).
  ].map((path) => ({ loc: `${SITE_URL}${path}`, priority: path === '' ? 1 : 0.7 }));

  try {
    const supabase = createSupabaseAdminClient();
    const { data: posts } = await supabase.from('blog_posts').select('slug, updated_at, published_at').eq('is_draft', false);
    for (const p of posts || []) {
      urls.push({ loc: `${SITE_URL}/blog/${p.slug}`, lastmod: p.updated_at || p.published_at, priority: 0.8 });
    }
  } catch {
    // Static pages still listed if the database is unreachable.
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${new Date(u.lastmod).toISOString()}</lastmod>` : ''}<priority>${u.priority}</priority></url>`).join('\n')}
</urlset>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' } });
}
