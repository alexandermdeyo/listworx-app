import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import Navigation from '@/components/Navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import MediaPartnerRequestButton from '@/components/site/MediaPartnerRequestButton';
import { formatDateOnly, isPastDateOnly } from '@/lib/date-only';
import {
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Shield,
  Star,
  Video,
  Youtube,
} from 'lucide-react';
import IroncladBadge from '@/components/site/IroncladBadge';

export const dynamic = 'force-dynamic';

type ContractorProfile = {
  id: string;
  company_name: string | null;
  owner_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  bio: string | null;
  tagline: string | null;
  business_description: string | null;
  business_website: string | null;
  google_business_url: string | null;
  logo_url: string | null;
  profile_photo_url: string | null;
  years_in_business: number | null;
  partner_status: string | null;
  ironclad_accepted: boolean | null;
  ironclad_certified: boolean | null;
  founder_status: boolean | null;
  founding_partner: boolean | null;
  founding_partner_badge: boolean | null;
  license_number: string | null;
  state: string | null;
  service_area_state: string | null;
  show_phone_public: boolean | null;
  show_email_public: boolean | null;
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  linkedin_url: string | null;
  youtube_url: string | null;
  profile_slug: string | null;
  is_media_partner: boolean | null;
  created_at: string | null;
};

type County = { id: string; name: string; state_code: string };
type Trade = { id: string; name: string };
type WorkPhoto = { id: string; public_url: string | null; caption: string | null; display_order: number | null };
type WorkVideo = { id: string; video_url: string; platform: string | null; caption: string | null; display_order: number | null };
type Credential = { id: string; document_type: string; expiration_date?: string | null; status?: string | null; created_at?: string | null; updated_at?: string | null };
type ProjectPhoto = { id: string; pair_id: string; project_label: string; stage: 'before' | 'after'; public_url: string; caption: string | null };

type PublicProfileData = {
  profile: ContractorProfile;
  counties: County[];
  trades: Trade[];
  photos: WorkPhoto[];
  videos: WorkVideo[];
  credentials: Credential[];
  projectPhotos: ProjectPhoto[];
};

function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

function normalizeWebsiteUrl(url: string) {
  return url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isActiveIronClad(profile: ContractorProfile) {
  // Only an administrator can certify (database-enforced); a contractor's own
  // acceptance of the standards is not certification.
  return profile.partner_status === 'active' && profile.ironclad_certified === true;
}


function getVideoEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '');
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v') || parsed.pathname.match(/\/embed\/([^/?]+)/)?.[1] || parsed.pathname.match(/\/shorts\/([^/?]+)/)?.[1];
      return id ? `https://www.youtube.com/embed/${id}` : '';
    }
    if (parsed.hostname.includes('vimeo.com')) {
      const id = parsed.pathname.match(/\/(?:video\/)?(\d+)/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : '';
    }
  } catch (_e) {}
  return '';
}

// Official state license lookups. Only states with a confirmed public lookup page are listed;
// anywhere else the license number shows without a link.
const STATE_LICENSE_LOOKUP: Record<string, { name: string; url: string }> = {
  TN: { name: 'Tennessee', url: 'https://verify.tn.gov/' },
  MN: { name: 'Minnesota', url: 'https://www.dli.mn.gov/license-and-registration-lookup' },
};

const LISTWORX_SUPPORT_EMAIL = 'adeyo@listworx.co';

function getLicenseState(profile: ContractorProfile) {
  const code = String(profile.state || profile.service_area_state || '').trim().toUpperCase();
  return code ? { code, lookup: STATE_LICENSE_LOOKUP[code] } : null;
}

function getProofOfInsuranceHref(profile: ContractorProfile, businessName: string) {
  // Goes to the contractor when they chose to show their email publicly; otherwise to
  // ListWorx, which already holds the approved certificate on file.
  const toContractor = Boolean(profile.show_email_public && profile.email);
  const to = toContractor ? profile.email! : LISTWORX_SUPPORT_EMAIL;
  const subject = `Proof of insurance request: ${businessName}`;
  const body = toContractor
    ? `Hello ${businessName},\n\nI found you on ListWorx and I'm considering you for a project. Could you please send me a current certificate of insurance?\n\nThank you,\n`
    : `Hello ListWorx,\n\nI'm considering ${businessName} for a project. Could you help me get a current certificate of insurance for them?\n\nThank you,\n`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function getDocumentLabel(type: string) {
  const normalized = type.toLowerCase();
  if (normalized.includes('insurance')) return 'General Liability Insurance';
  if (normalized.includes('license')) return 'Business License';
  return type.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function isCredentialVerified(credential: Credential) {
  // Only documents a ListWorx administrator approved count; blank or pending never do.
  const status = String(credential.status || '').toLowerCase();
  if (status !== 'approved') return false;
  if (credential.expiration_date && isPastDateOnly(credential.expiration_date)) return false;
  return true;
}

async function getPublicProfile(idOrSlug: string): Promise<PublicProfileData | null> {
  const supabase = createAdminClient();
  const query = supabase
    .from('contractor_profiles')
    .select(`
      id,
      company_name,
      owner_name,
      email,
      phone,
      website,
      bio,
      tagline,
      business_description,
      business_website,
      google_business_url,
      logo_url,
      profile_photo_url,
      years_in_business,
      partner_status,
      ironclad_accepted,
      ironclad_certified,
      founder_status,
      founding_partner,
      founding_partner_badge,
      show_phone_public,
      show_email_public,
      license_number,
      state,
      service_area_state,
      facebook_url,
      instagram_url,
      tiktok_url,
      linkedin_url,
      youtube_url,
      profile_slug,
      is_media_partner,
      created_at,
      archived
    `)
    .eq('archived', false);

  const { data: profile, error } = isUuid(idOrSlug)
    ? await query.eq('id', idOrSlug).maybeSingle()
    : await query.eq('profile_slug', idOrSlug).maybeSingle();

  if (error || !profile) return null;

  const [countiesRes, tradesRes, photosRes, videosRes, credentialsRes, projectPhotosRes] = await Promise.all([
    supabase.from('contractor_counties').select('counties(id, name, state_code)').eq('contractor_id', profile.id),
    supabase.from('contractor_categories').select('categories(id, name)').eq('contractor_id', profile.id),
    supabase.from('contractor_work_photos').select('id, public_url, caption, display_order').eq('contractor_id', profile.id).order('display_order').order('created_at'),
    supabase.from('contractor_work_videos').select('id, video_url, platform, caption, display_order').eq('contractor_id', profile.id).order('display_order').order('created_at'),
    supabase.from('contractor_documents').select('id, document_type, expiration_date, status, created_at, updated_at').eq('contractor_id', profile.id),
    supabase.from('contractor_project_photos').select('id, pair_id, project_label, stage, public_url, caption').eq('contractor_id', profile.id).eq('is_public', true).order('display_order'),
  ]);

  return {
    profile: profile as ContractorProfile,
    counties: (countiesRes.data || []).map((row: any) => row.counties).filter(Boolean),
    trades: (tradesRes.data || []).map((row: any) => row.categories).filter(Boolean),
    photos: (photosRes.data || []) as WorkPhoto[],
    videos: (videosRes.data || []) as WorkVideo[],
    credentials: (credentialsRes.data || []) as Credential[],
    projectPhotos: (projectPhotosRes.data || []) as ProjectPhoto[],
  };
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const data = await getPublicProfile(params.id);
  if (!data) {
    return { title: 'Contractor Profile | ListWorx', robots: { index: false, follow: true } };
  }

  const trade = data.trades[0]?.name || 'Contractor';
  const county = data.counties[0]?.name || 'your area';
  const businessName = data.profile.company_name || 'Contractor';
  // No certification claim here: "IronClad certified" is a separate admin-set status,
  // and this description is shown in search results for every public profile.
  const description = `${businessName} is a ${trade} contractor in the ListWorx network serving ${county}.`;
  // Self-referencing so the profile doesn't inherit the /contractors page's canonical.
  // One canonical per contractor (slug when set), whether the visitor used the slug or the id.
  const url = `https://listworx.co/contractors/${data.profile.profile_slug || data.profile.id}`;

  return {
    title: `${businessName}, ${trade} in ${county} | ListWorx`,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: `${businessName} | ListWorx`,
      description,
      url,
      images: data.profile.logo_url ? [{ url: data.profile.logo_url }] : undefined,
    },
  };
}

export default async function ContractorProfilePage({ params }: { params: { id: string } }) {
  const data = await getPublicProfile(params.id);
  if (!data) notFound();

  const { profile, counties, trades, photos, videos, credentials, projectPhotos } = data;
  const projectPairs = Array.from(new Set(projectPhotos.map((p) => p.pair_id))).map((pairId) => {
    const items = projectPhotos.filter((p) => p.pair_id === pairId);
    return { pairId, label: items[0]?.project_label || '', before: items.find((p) => p.stage === 'before'), after: items.find((p) => p.stage === 'after') };
  }).filter((pair) => pair.before && pair.after);
  const businessName = profile.company_name || 'Contractor';
  const description = profile.business_description || profile.bio || '';
  const website = profile.business_website || profile.website;
  const verifiedCredentials = credentials.filter(isCredentialVerified);
  const verifiedLicense = verifiedCredentials.find((c) => c.document_type.toLowerCase().includes('license'));
  const verifiedInsurance = verifiedCredentials.find((c) => c.document_type.toLowerCase().includes('insurance'));
  const licenseNumber = verifiedLicense ? String(profile.license_number || '').trim() : '';
  const licenseState = licenseNumber ? getLicenseState(profile) : null;
  const lastCredentialDate = verifiedCredentials
    .map((credential) => credential.updated_at || credential.created_at)
    .filter(Boolean)
    .sort()
    .pop();
  const hasPublicContact = Boolean(website || (profile.show_phone_public && profile.phone) || (profile.show_email_public && profile.email));
  const socialLinks = [
    { label: 'Facebook', url: profile.facebook_url, icon: Facebook },
    { label: 'Instagram', url: profile.instagram_url, icon: Instagram },
    { label: 'TikTok', url: profile.tiktok_url, icon: Video },
    { label: 'LinkedIn', url: profile.linkedin_url, icon: Linkedin },
    { label: 'YouTube', url: profile.youtube_url, icon: Youtube },
  ].filter((item) => item.url);

  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />
      <main className="container mx-auto max-w-6xl px-4 py-12">
        <Reveal as="section" className="rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
          <div className="grid gap-8 lg:grid-cols-[1fr,260px]">
            <div className="flex flex-col gap-6 sm:flex-row">
              {profile.logo_url ? (
                <img src={profile.logo_url} alt={`${businessName} logo`} className="h-28 w-28 rounded-2xl border border-zinc-200 bg-white object-contain p-3" />
              ) : (
                <div className="flex h-28 w-28 items-center justify-center rounded-2xl border border-zinc-200 bg-zinc-100"><Building2 className="h-10 w-10 text-mkt-ink/40" /></div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-4xl font-bold text-mkt-ink md:text-5xl">{businessName}</h1>
                {profile.tagline && <p className="mt-3 text-xl text-mkt-ink/70">{profile.tagline}</p>}
                <div className="mt-5 flex flex-wrap gap-2">
                  {trades.map((trade) => <Badge key={trade.id} className="bg-lw-rust text-white"><Briefcase className="mr-1 h-3 w-3" />{trade.name}</Badge>)}
                  {isActiveIronClad(profile) && <Badge className="bg-emerald-50 text-emerald-700 border-emerald-300"><Shield className="mr-1 h-3 w-3" />IronClad Certified</Badge>}
                </div>
                <div className="mt-5 flex flex-wrap gap-4 text-sm text-mkt-ink/70">
                  {profile.years_in_business ? <span><Star className="mr-1 inline h-4 w-4" />{profile.years_in_business} years in business</span> : null}
                  {counties.length > 0 ? <span><MapPin className="mr-1 inline h-4 w-4" />Serving {counties.map((county) => county.name).join(', ')}</span> : null}
                </div>
              </div>
            </div>
            {profile.profile_photo_url && <img src={profile.profile_photo_url} alt={`${businessName} profile photo`} className="h-64 w-full rounded-2xl object-cover" />}
          </div>
        </Reveal>

        <section className="mt-8 grid gap-8 lg:grid-cols-[1fr,340px]">
          <div className="space-y-8">
            {profile.is_media_partner ? (
              <Reveal delay={0}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-2 text-2xl font-bold text-mkt-ink">Book {businessName}</h2>
                  <p className="mb-4 text-mkt-ink/70">
                    Media partners are booked through ListWorx. Send a request and they&apos;ll
                    confirm or decline, contact details are shared once they accept.
                  </p>
                  <MediaPartnerRequestButton mediaPartnerId={profile.id} companyName={businessName} />
                </Card>
              </Reveal>
            ) : hasPublicContact ? (
              <Reveal delay={0}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-4 text-2xl font-bold text-mkt-ink">Contact / Action</h2>
                  <div className="flex flex-wrap gap-3">
                    {website && <a href={normalizeWebsiteUrl(website)} target="_blank" rel="noopener noreferrer"><Button className="bg-lw-rust text-white hover:bg-lw-rust-hover"><Globe className="mr-2 h-4 w-4" />Visit Website</Button></a>}
                    {profile.show_phone_public && profile.phone && <a href={`tel:${profile.phone.replace(/[^0-9+]/g, '')}`}><Button variant="outlineOrange"><Phone className="mr-2 h-4 w-4" />{profile.phone}</Button></a>}
                    {profile.show_email_public && profile.email && <a href={`mailto:${profile.email}`}><Button variant="outlineOrange"><Mail className="mr-2 h-4 w-4" />Email Contractor</Button></a>}
                  </div>
                </Card>
              </Reveal>
            ) : (
              <Reveal delay={0}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <p className="text-mkt-ink/70">Contact information provided when referred by ListWorx.</p>
                  <Link href="/request"><Button className="mt-4 bg-lw-rust text-white hover:bg-lw-rust-hover">Need this contractor? Submit a job request →</Button></Link>
                </Card>
              </Reveal>
            )}

            {description && (
              <Reveal delay={70}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-4 text-2xl font-bold text-mkt-ink">About {businessName}</h2>
                  <p className="whitespace-pre-line leading-7 text-mkt-ink/70">{description}</p>
                  {profile.google_business_url && <a href={normalizeWebsiteUrl(profile.google_business_url)} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center text-lw-rust hover:underline">View our Google reviews <ExternalLink className="ml-1 h-4 w-4" /></a>}
                </Card>
              </Reveal>
            )}

            {projectPairs.length > 0 && (
              <Reveal delay={105}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-5 text-2xl font-bold text-mkt-ink">Before &amp; After</h2>
                  <div className="grid gap-6 sm:grid-cols-2">
                    {projectPairs.map((pair) => (
                      <div key={pair.pairId} className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                        <div className="grid grid-cols-2">
                          <div className="relative">
                            <img src={pair.before!.public_url} alt={`${pair.label} — before`} className="h-48 w-full object-cover" />
                            <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">Before</span>
                          </div>
                          <div className="relative">
                            <img src={pair.after!.public_url} alt={`${pair.label} — after`} className="h-48 w-full object-cover" />
                            <span className="absolute left-2 top-2 rounded-full bg-lw-rust px-2 py-0.5 text-xs font-semibold text-white">After</span>
                          </div>
                        </div>
                        {pair.label && <p className="p-3 text-sm font-medium text-mkt-ink/80">{pair.label}</p>}
                      </div>
                    ))}
                  </div>
                </Card>
              </Reveal>
            )}

            {photos.length > 0 && (
              <Reveal delay={140}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-5 text-2xl font-bold text-mkt-ink">Our Work</h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {photos.map((photo) => (
                      <a key={photo.id} href={photo.public_url || '#'} target="_blank" rel="noopener noreferrer" className="group overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                        <img src={photo.public_url || ''} alt={photo.caption || `${businessName} work photo`} className="h-52 w-full object-cover transition group-hover:scale-105" />
                        {photo.caption && <p className="p-3 text-sm text-mkt-ink/70">{photo.caption}</p>}
                      </a>
                    ))}
                  </div>
                </Card>
              </Reveal>
            )}

            {videos.length > 0 && (
              <Reveal delay={210}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-5 text-2xl font-bold text-mkt-ink">Watch Our Work</h2>
                  <div className="grid gap-5 md:grid-cols-2">
                    {videos.map((video) => {
                      const embedUrl = getVideoEmbedUrl(video.video_url);
                      if (!embedUrl) return null;
                      return (
                        <div key={video.id} className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                          <iframe src={embedUrl} title={video.caption || 'Contractor work video'} className="aspect-video w-full" allowFullScreen />
                          {video.caption && <p className="p-3 text-sm text-mkt-ink/70">{video.caption}</p>}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </Reveal>
            )}
          </div>

          <aside className="space-y-8">
            {socialLinks.length > 0 && (
              <Reveal delay={0}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-4 text-xl font-bold text-mkt-ink">Find Us Online</h2>
                  <div className="flex flex-wrap gap-3">
                    {socialLinks.map((item) => {
                      const Icon = item.icon;
                      return <a key={item.label} href={normalizeWebsiteUrl(item.url!)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-zinc-200 p-3 text-mkt-ink/60 hover:border-lw-rust hover:text-lw-rust"><Icon className="h-5 w-5" /><span className="sr-only">{item.label}</span></a>;
                    })}
                  </div>
                </Card>
              </Reveal>
            )}

            {verifiedCredentials.length > 0 && (
              <Reveal delay={70}>
                <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <h2 className="mb-4 text-xl font-bold text-mkt-ink">Verified Credentials</h2>
                  <div className="space-y-3">
                    {verifiedCredentials.map((credential) => {
                      const isLicense = credential === verifiedLicense;
                      const isInsurance = credential === verifiedInsurance;
                      return (
                        <div key={credential.id} className="text-sm text-mkt-ink/70">
                          <div className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />{getDocumentLabel(credential.document_type)}: Verified</div>
                          {isLicense && licenseNumber && (
                            <div className="ml-6 mt-1 space-y-0.5 text-xs text-mkt-ink/60">
                              <p>License #{licenseNumber}{licenseState ? ` (${licenseState.lookup?.name || licenseState.code})` : ''}</p>
                              {licenseState?.lookup && (
                                <a href={licenseState.lookup.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                                  Verify with the state<ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          )}
                          {isInsurance && credential.expiration_date && (
                            <p className="ml-6 mt-1 text-xs text-mkt-ink/60">Valid through {formatDateOnly(credential.expiration_date)}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {verifiedInsurance && (
                    <a href={getProofOfInsuranceHref(profile, businessName)} className="mt-4 block">
                      <Button variant="outlineOrange" size="sm" className="w-full"><Mail className="mr-2 h-4 w-4" />Request proof of insurance</Button>
                    </a>
                  )}
                  {lastCredentialDate && <p className="mt-4 text-xs text-mkt-ink/50">Credentials verified by ListWorx as of {new Date(lastCredentialDate).toLocaleDateString('en-US')}.</p>}
                </Card>
              </Reveal>
            )}

            {isActiveIronClad(profile) && (
              <Reveal delay={140}>
                <Card className="border-emerald-300 bg-emerald-50 p-6">
                  <IroncladBadge variant="standards" href="/ironclad" className="mb-3 h-24" />
                  <h2 className="mb-3 text-xl font-bold text-mkt-ink">IronClad Standards</h2>
                  <p className="text-sm leading-6 text-mkt-ink/70">This contractor is a member of the ListWorx network and maintains IronClad Standards, including 24-hour response time, valid insurance, and professional conduct. IronClad certification is monitored continuously.</p>
                  <Link href="/ironclad" className="mt-4 inline-flex text-sm font-semibold text-emerald-700 hover:underline">Learn more about IronClad Standards</Link>
                </Card>
              </Reveal>
            )}
          </aside>
        </section>

      </main>

      <Reveal as="section" className="mt-12 bg-mkt-ink py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-white">Referred by ListWorx? You&apos;re in good hands.</h2>
          <p className="mx-auto mt-3 max-w-2xl text-white/70">ListWorx refers active, approved contractors from its network.</p>
          <Link href="/request"><Button className="mt-6 bg-lw-rust text-white hover:bg-lw-rust-hover">Submit a job request</Button></Link>
        </div>
      </Reveal>
    </PageShell>
  );
}
