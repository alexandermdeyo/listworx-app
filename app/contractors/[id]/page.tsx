import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import Navigation from '@/components/Navigation';
import { PageShell } from '@/components/design-system';
import { Reveal } from '@/components/motion';
import MediaPartnerRequestButton from '@/components/site/MediaPartnerRequestButton';
import ProofOfInsuranceRequestButton from '@/components/site/ProofOfInsuranceRequestButton';
import { formatDateOnly, isPastDateOnly } from '@/lib/date-only';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Shield,
} from 'lucide-react';
import IroncladBadge from '@/components/site/IroncladBadge';
import Brushstroke from '@/components/brand/Brushstroke';
import SocialBrandIcon, { type SocialNetwork } from '@/components/site/SocialBrandIcon';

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
  banner_url: string | null;
  allow_texts: boolean | null;
  text_phone: string | null;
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

function getLicenseState(profile: ContractorProfile) {
  const code = String(profile.state || profile.service_area_state || '').trim().toUpperCase();
  return code ? { code, lookup: STATE_LICENSE_LOOKUP[code] } : null;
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
      banner_url,
      allow_texts,
      text_phone,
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
  const phoneDigits = (profile.phone || '').replace(/[^0-9+]/g, '');
  const showPhone = Boolean(profile.show_phone_public && phoneDigits);
  const showEmail = Boolean(profile.show_email_public && profile.email);
  const textDigits = (profile.text_phone || profile.phone || '').replace(/[^0-9+]/g, '');
  const showText = Boolean(profile.allow_texts && textDigits);
  // The text opens already written, so the contractor knows it came from ListWorx.
  const textBody = `Hi ${businessName}, I found you on ListWorx and I'd like to talk about a project.`;
  const hasPublicContact = Boolean(website || showPhone || showEmail || showText);
  const isMember = profile.partner_status === 'active';
  const socialLinks = ([
    { network: 'facebook', url: profile.facebook_url },
    { network: 'instagram', url: profile.instagram_url },
    { network: 'youtube', url: profile.youtube_url },
    { network: 'tiktok', url: profile.tiktok_url },
    { network: 'linkedin', url: profile.linkedin_url },
    { network: 'google', url: profile.google_business_url },
  ] as Array<{ network: SocialNetwork; url: string | null }>).filter((item) => item.url);

  const card = 'rounded-2xl border border-brand-line bg-white p-5 text-mkt-ink shadow-sm sm:p-6';
  const h2 = 'mb-4 text-2xl font-bold text-mkt-ink';

  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />

      {/* Banner: the contractor's own photo, or a standard ListWorx banner */}
      <section className="relative isolate h-56 overflow-hidden bg-brand-navy sm:h-72 md:h-80">
        {profile.banner_url ? (
          <img src={profile.banner_url} alt={`${businessName} banner`} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-brand-navy via-brand-navy-soft to-brand-navy-deep" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-brand-navy/10 via-transparent to-brand-navy/80" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[90px] md:w-[150px]" />
      </section>

      <main className="relative z-20 mx-auto max-w-6xl px-4 pb-14">
        {/* Identity card */}
        <Reveal as="section" className="-mt-20 flex flex-col gap-6 rounded-3xl border border-brand-line bg-white p-5 shadow-xl sm:-mt-24 sm:p-7 lg:flex-row lg:items-start">
          {profile.logo_url ? (
            <img src={profile.logo_url} alt={`${businessName} logo`} className="h-24 w-24 flex-shrink-0 rounded-2xl border-4 border-white bg-white object-contain p-2 shadow-md sm:h-28 sm:w-28" />
          ) : (
            <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-brand-mist shadow-md sm:h-28 sm:w-28"><Building2 className="h-10 w-10 text-mkt-ink/40" /></div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-2">
              {isMember && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-line bg-brand-mist py-1 pl-1.5 pr-3 text-sm font-semibold">
                  <IroncladBadge variant="standards" className="h-6 w-6" />IronClad Standards member
                </span>
              )}
              {isActiveIronClad(profile) && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800"><Shield className="h-4 w-4" />IronClad Certified</span>
              )}
              {profile.years_in_business ? (
                <span className="rounded-full border border-brand-line bg-brand-mist px-3 py-1 text-sm font-semibold">{profile.years_in_business} years in business</span>
              ) : null}
            </div>
            <h1 className="mt-3 break-words text-3xl font-bold leading-tight text-mkt-ink sm:text-4xl md:text-5xl">{businessName}</h1>
            {profile.tagline && <p className="mt-2 text-lg text-mkt-ink/75 sm:text-xl">{profile.tagline}</p>}
            {counties.length > 0 && (
              <p className="mt-2 flex items-start gap-1.5 text-base text-mkt-ink/65"><MapPin className="mt-1 h-4 w-4 flex-shrink-0" />Serving {counties.map((county) => county.name).join(', ')}</p>
            )}
            {trades.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {trades.map((trade) => <span key={trade.id} className="rounded-md bg-lw-rust px-2.5 py-1 text-sm font-bold text-white">{trade.name}</span>)}
              </div>
            )}
          </div>

          <div className="flex w-full flex-col gap-2.5 lg:w-64 lg:flex-shrink-0">
            {profile.is_media_partner ? (
              <MediaPartnerRequestButton mediaPartnerId={profile.id} companyName={businessName} />
            ) : hasPublicContact ? (
              <>
                {website && (
                  <a href={normalizeWebsiteUrl(website)} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-lw-rust px-4 font-bold text-white hover:bg-lw-rust-hover"><Globe className="h-4 w-4" />Visit our website</a>
                )}
                {showPhone && (
                  <a href={`tel:${phoneDigits}`} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-lw-rust bg-white px-4 font-bold text-lw-rust hover:bg-orange-50"><Phone className="h-4 w-4" />Call {profile.phone}</a>
                )}
                {showText && (
                  // Phones only: most computers can't send texts.
                  <a href={`sms:${textDigits}?&body=${encodeURIComponent(textBody)}`} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-lw-rust bg-white px-4 font-bold text-lw-rust hover:bg-orange-50 md:hidden"><MessageSquare className="h-4 w-4" />Text us</a>
                )}
                {showEmail && (
                  <a href={`mailto:${profile.email}`} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-brand-line bg-white px-4 font-bold text-mkt-ink hover:bg-brand-mist"><Mail className="h-4 w-4" />Email us</a>
                )}
              </>
            ) : (
              <Link href="/request" className="flex min-h-[48px] items-center justify-center rounded-xl bg-lw-rust px-4 text-center font-bold text-white hover:bg-lw-rust-hover">Request this kind of work</Link>
            )}
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {socialLinks.map((item) => <SocialBrandIcon key={item.network} network={item.network} href={normalizeWebsiteUrl(item.url!)} />)}
              </div>
            )}
          </div>
        </Reveal>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr),320px]">
          <div className="min-w-0 space-y-6">
            {description && (
              <Reveal delay={0}>
                <section className={card}>
                  <h2 className={h2}>About us</h2>
                  <p className="whitespace-pre-line text-base leading-7 text-mkt-ink/80 sm:text-lg">{description}</p>
                </section>
              </Reveal>
            )}

            {projectPairs.length > 0 && (
              <Reveal delay={60}>
                <section className={card}>
                  <h2 className={h2}>Before and after</h2>
                  <div className="space-y-6">
                    {projectPairs.map((pair) => (
                      <figure key={pair.pairId}>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative">
                            <img src={pair.before!.public_url} alt={`${pair.label || 'Project'}, before`} className="aspect-[4/3] w-full rounded-xl object-cover" />
                            <span className="absolute left-2 top-2 rounded-md bg-mkt-ink px-2 py-0.5 text-xs font-bold text-white">BEFORE</span>
                          </div>
                          <div className="relative">
                            <img src={pair.after!.public_url} alt={`${pair.label || 'Project'}, after`} className="aspect-[4/3] w-full rounded-xl object-cover" />
                            <span className="absolute left-2 top-2 rounded-md bg-lw-rust px-2 py-0.5 text-xs font-bold text-white">AFTER</span>
                          </div>
                        </div>
                        {pair.label && <figcaption className="mt-2 text-base text-mkt-ink/80">{pair.label}</figcaption>}
                      </figure>
                    ))}
                  </div>
                </section>
              </Reveal>
            )}

            {photos.length > 0 && (
              <Reveal delay={90}>
                <section className={card}>
                  <h2 className={h2}>Our work</h2>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                    {photos.map((photo) => (
                      <a key={photo.id} href={photo.public_url || '#'} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-xl bg-brand-mist">
                        <img src={photo.public_url || ''} alt={photo.caption || `${businessName} work photo`} className="aspect-square w-full object-cover transition group-hover:scale-105" />
                        {photo.caption && <p className="p-2 text-sm text-mkt-ink/75">{photo.caption}</p>}
                      </a>
                    ))}
                  </div>
                </section>
              </Reveal>
            )}

            {videos.length > 0 && (
              <Reveal delay={120}>
                <section className={card}>
                  <h2 className={h2}>Videos</h2>
                  <div className="grid gap-5 md:grid-cols-2">
                    {videos.map((video) => {
                      const embedUrl = getVideoEmbedUrl(video.video_url);
                      if (!embedUrl) return null;
                      return (
                        <div key={video.id} className="overflow-hidden rounded-xl bg-brand-mist">
                          <iframe src={embedUrl} title={video.caption || `${businessName} video`} className="aspect-video w-full" allowFullScreen />
                          {video.caption && <p className="p-3 text-sm text-mkt-ink/75">{video.caption}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </Reveal>
            )}

            {counties.length > 0 && (
              <Reveal delay={150}>
                <section className={card}>
                  <h2 className={h2}>Where we work</h2>
                  <div className="flex flex-wrap gap-2">
                    {counties.map((county) => <span key={county.id} className="rounded-full border border-brand-line px-3 py-1.5 text-base">{county.name}</span>)}
                  </div>
                </section>
              </Reveal>
            )}
          </div>

          <aside className="min-w-0 space-y-6">
            {isMember && (
              <Reveal delay={0}>
                <section className="rounded-2xl bg-brand-navy p-6 text-center text-white">
                  <IroncladBadge variant="standards" href="/ironclad" className="mx-auto h-28" />
                  <h2 className="mt-3 text-2xl font-bold">IronClad Standards</h2>
                  <p className="mt-2 text-base leading-relaxed text-white/85">{businessName} is part of the ListWorx network and has agreed to the IronClad Standards: licensed in their trade if their trade requires a license, at least $1 million in liability insurance, at least two years in business, a 24-hour response to referrals, professional conduct, and clean work areas.</p>
                  <Link href="/ironclad" className="mt-3 inline-flex min-h-[44px] items-center font-bold text-brand-orange hover:underline">Read the standards</Link>
                </section>
              </Reveal>
            )}

            {verifiedCredentials.length > 0 && (
              <Reveal delay={60}>
                <section className={card}>
                  <h2 className="mb-4 text-xl font-bold text-mkt-ink">Verified credentials</h2>
                  <div className="space-y-4">
                    {verifiedCredentials.map((credential) => {
                      const isLicense = credential === verifiedLicense;
                      const isInsurance = credential === verifiedInsurance;
                      return (
                        <div key={credential.id} className="text-base">
                          <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />{getDocumentLabel(credential.document_type)}: Verified</p>
                          {isLicense && licenseNumber && (
                            <div className="ml-7 mt-1 space-y-0.5 text-sm text-mkt-ink/65">
                              <p>License #{licenseNumber}{licenseState ? ` (${licenseState.lookup?.name || licenseState.code})` : ''}</p>
                              {licenseState?.lookup && (
                                <a href={licenseState.lookup.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                                  Verify with the state<ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          )}
                          {isInsurance && credential.expiration_date && (
                            <p className="ml-7 mt-1 text-sm text-mkt-ink/65">Valid through {formatDateOnly(credential.expiration_date)}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {verifiedInsurance && <ProofOfInsuranceRequestButton contractorId={profile.id} businessName={businessName} />}
                  {lastCredentialDate && <p className="mt-4 text-xs text-mkt-ink/55">Credentials verified by ListWorx as of {new Date(lastCredentialDate).toLocaleDateString('en-US')}.</p>}
                </section>
              </Reveal>
            )}

            <Reveal delay={120}>
              <section className={card}>
                <h2 className="mb-2 text-xl font-bold text-mkt-ink">Need a different trade?</h2>
                <p className="mb-4 text-base text-mkt-ink/75">Tell ListWorx what you need and we&apos;ll match you with up to three vetted local contractors.</p>
                <Link href="/request" className="flex min-h-[44px] items-center justify-center rounded-xl bg-brand-navy px-4 font-bold text-white hover:bg-brand-navy-soft">Request a contractor</Link>
              </section>
            </Reveal>
          </aside>
        </div>
      </main>
    </PageShell>
  );
}
