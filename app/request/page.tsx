'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Loader as Loader2, Phone, Mail, Globe, User, Shield, Crown, ExternalLink, FileText, Search, ShieldCheck } from 'lucide-react';
import confetti from 'canvas-confetti';
import Navigation from '@/components/Navigation';
import { createClient } from '@/lib/supabase-browser';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { PageShell } from '@/components/design-system';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Brushstroke from '@/components/brand/Brushstroke';

interface StateItem {
  id: string;
  code: string;
  name: string;
}

interface CountyItem {
  id: string;
  name: string;
  state_code: string;
}

interface CategoryItem {
  id: string;
  name: string;
  group_name: string | null;
}

const TRADE_GROUP_ORDER = [
  'Interior',
  'Exterior',
  'Systems & Mechanical',
  'Outdoor & Landscaping',
  'Cleaning Services',
  'Construction & Structural',
  'Specialty & Luxury',
  'Property Systems & Remediation',
  'Real Estate & Media Services',
  'Moving & Hauling',
];

interface Contractor {
  id: string;
  company_name: string;
  owner_name: string;
  email: string;
  phone: string;
  website: string | null;
  bio?: string | null;
  trade?: string | null;
  years_in_business?: number | null;
  response_time?: string | null;
  ironclad_accepted?: boolean | null;
  ironclad_certified?: boolean | null;
  founder_status?: boolean | null;
  founding_partner?: boolean | null;
  founding_partner_badge?: boolean | null;
  profile_slug?: string | null;
}

function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (!digits) return '';
  if (digits.length < 4) return `(${digits}`;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function formatZipCode(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function normalizeClientType(role: string | null | undefined) {
  const normalized = String(role || '').toUpperCase();

  if (normalized === 'REALTOR') return 'Realtor';
  if (normalized === 'PROPERTY_MANAGER') return 'Property Manager';
  return 'Homeowner';
}

function RequestPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();
  const [pendingCategoryName, setPendingCategoryName] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [dashboardUrl, setDashboardUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [matching, setMatching] = useState(false);
  const [matched, setMatched] = useState(false);

  const [states, setStates] = useState<StateItem[]>([]);
  const [counties, setCounties] = useState<CountyItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  // Whether the trade list is scoped to verified pros actually covering the
  // chosen county. `covered` = at least one active pro serves it (list is a
  // real subset); when false the API fell back to showing every trade because
  // no pro covers the county yet.
  const [tradeCoverage, setTradeCoverage] = useState<{ covered: boolean } | null>(null);
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [matchEmailSent, setMatchEmailSent] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  // spam honeypot — hidden from real users, bots tend to fill every field
  const [honeypot, setHoneypot] = useState('');

  const [formData, setFormData] = useState({
    clientType: 'Homeowner',
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    companyName: '',
    propertyAddressLine1: '',
    propertyCity: '',
    propertyStateCode: '',
    propertyCountyId: '',
    propertyZip: '',
    urgencyLevel: 'Standard',
    description: '',
  });

  // Prefill from the homepage job-request widget (?category=&zip=). ZIP is an
  // independent field, so it applies immediately; category selection depends
  // on the county-scoped `categories` list below, so we stash the desired
  // name and apply it once that list has loaded (see the effect after it).
  useEffect(() => {
    const zip = searchParams.get('zip');
    const category = searchParams.get('category');

    if (zip) {
      setFormData((prev) => ({ ...prev, propertyZip: formatZipCode(zip) }));
    }
    if (category) {
      setPendingCategoryName(category);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!pendingCategoryName || categories.length === 0) return;

    const match = categories.find(
      (c) => c.name.toLowerCase() === pendingCategoryName.toLowerCase()
    );

    if (match) {
      setSelectedCategories((prev) => (prev.includes(match.id) ? prev : [...prev, match.id]));
    }
    setPendingCategoryName(null);
  }, [categories, pendingCategoryName]);

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setAuthReady(true);
        return;
      }

      const user = session.user;

      const { data: appUser, error: appUserError } = await supabase
        .from('users')
        .select('role, name, email')
        .eq('id', user.id)
        .maybeSingle();

      if (appUserError) {
        console.error('[request] app user lookup failed:', appUserError);
      }

      const role = String(appUser?.role || '').toUpperCase();

      // Contractors and admins who click "Request a Contractor" get the form, not their dashboard.
      // The request API takes the form fields as entered, so they submit like a guest.
      if (role === 'CONTRACTOR' || role === 'ADMIN') {
        setAuthReady(true);
        return;
      }

      if (role === 'REALTOR' || role === 'HOMEOWNER' || role === 'PROPERTY_MANAGER') {
        setDashboardUrl('/requestor-dashboard');
      }

      let companyName = '';

      if (role === 'REALTOR') {
        const { data: realtorProfile, error: realtorProfileError } = await supabase
          .from('realtor_profiles')
          .select('brokerage_name')
          .eq('user_id', user.id)
          .maybeSingle();

        if (realtorProfileError) {
          console.error('[request] realtor profile lookup failed:', realtorProfileError);
        }

        companyName = realtorProfile?.brokerage_name || '';
      } else if (role === 'HOMEOWNER' || role === 'PROPERTY_MANAGER') {
        const { data: requestorProfile, error: requestorProfileError } = await supabase
          .from('requestor_profiles')
          .select('company_name')
          .eq('user_id', user.id)
          .maybeSingle();

        if (requestorProfileError) {
          console.error('[request] requestor profile lookup failed:', requestorProfileError);
        }

        companyName = requestorProfile?.company_name || '';
      }

      setFormData((prev) => ({
        ...prev,
        clientType: normalizeClientType(appUser?.role),
        clientName: appUser?.name || '',
        clientEmail: appUser?.email || user.email || '',
        companyName,
      }));

      setAuthReady(true);
    };

    loadUser();
  }, [router, supabase]);

  useEffect(() => {
    if (authReady) {
      fetch('/api/states')
        .then((r) => r.json())
        .then((data) => setStates(Array.isArray(data) ? data : []))
        .catch(() => setStates([]));
    }
  }, [authReady]);

  useEffect(() => {
    if (!formData.propertyStateCode) {
      setCounties([]);
      return;
    }

    fetch(`/api/counties?state_code=${encodeURIComponent(formData.propertyStateCode)}`)
      .then((r) => r.json())
      .then((data) => setCounties(Array.isArray(data) ? data : []))
      .catch(() => setCounties([]));
  }, [formData.propertyStateCode]);

  useEffect(() => {
    if (!formData.propertyCountyId) {
      setCategories([]);
      setSelectedCategories([]);
      setTradeCoverage(null);
      return;
    }

    fetch(
      `/api/available-trades?countyId=${encodeURIComponent(
        formData.propertyCountyId
      )}&stateCode=${encodeURIComponent(formData.propertyStateCode)}`
    )
      .then((r) => r.json())
      .then((data) => {
        setCategories(Array.isArray(data?.categories) ? data.categories : []);
        setTradeCoverage({ covered: data?.covered === true });
      })
      .catch(() => {
        setCategories([]);
        setTradeCoverage(null);
      });
  }, [formData.propertyCountyId, formData.propertyStateCode]);

  const handleCategoryToggle = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const categoryGroups = TRADE_GROUP_ORDER.map((groupName) => ({
    groupName,
    items: categories.filter((c) => c.group_name === groupName),
  })).filter((g) => g.items.length > 0);
  const ungroupedCategories = categories.filter(
    (c) => !TRADE_GROUP_ORDER.includes(c.group_name || '')
  );
  if (ungroupedCategories.length > 0) {
    categoryGroups.push({ groupName: 'Other', items: ungroupedCategories });
  }

  const resetForm = () => {
    setMatched(false);
    setMatching(false);
    setSelectedCategories([]);
    setContractors([]);
    setRequestId(null);
    setFormData((prev) => ({
      ...prev,
      clientPhone: '',
      propertyAddressLine1: '',
      propertyCity: '',
      propertyStateCode: '',
      propertyCountyId: '',
      propertyZip: '',
      urgencyLevel: 'Standard',
      description: '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedCategories.length === 0) {
      alert('Please select at least one service.');
      return;
    }

    setLoading(true);
    setMatching(true);

    try {
      const createResponse = await fetch('/api/job-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          categoryIds: selectedCategories,
          // spam honeypot — real users never see or fill this
          company_website: honeypot,
        }),
      });

      const createData = await createResponse.json();

      if (!createResponse.ok) {
        throw new Error(createData?.error || 'Failed to create request.');
      }

      const jobRequestId = createData?.jobRequestId;
      if (!jobRequestId) throw new Error('No request ID returned.');

      setRequestId(jobRequestId);

      const matchedContractors = Array.isArray(createData?.contractors)
        ? createData.contractors
        : [];

      setContractors(matchedContractors);
      setMatchEmailSent(createData?.emailSent === true);
      setMatched(true);
      setMatching(false);

      if (matchedContractors.length > 0) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.5 } });
      }
    } catch (err: any) {
      setMatching(false);
      alert(err.message || 'Job request saved, but matched contractors failed to load.');
    } finally {
      setLoading(false);
    }
  };

  if (!authReady) {
    return (
      <PageShell surface="marketing" className="flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </PageShell>
    );
  }

  if (matching) {
    return (
      <PageShell surface="marketing">
        <Navigation variant="light" />
        <div className="container mx-auto px-4 py-16 flex justify-center">
          <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm w-full max-w-xl p-10 text-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold mb-2 text-mkt-ink">Finding Your Referrals</h2>
            <p className="text-mkt-ink/70">
              Matching your request with vetted contractors now.
            </p>
          </Card>
        </div>
      </PageShell>
    );
  }

  if (matched) {
    return (
      <PageShell surface="marketing">
        <Navigation variant="light" />
        <div className="container mx-auto max-w-5xl px-4 py-12">
          <div className="text-center mb-10">
            <h1 className="text-4xl font-bold mb-3 text-mkt-ink">
              {contractors.length > 0 ? 'Your Referrals Are Ready' : 'Request Received'}
            </h1>
            <p className="text-mkt-ink/70">
              {contractors.length > 0
                ? `Here ${contractors.length === 1 ? 'is your vetted contractor match' : `are your ${contractors.length} vetted contractor matches`}.${matchEmailSent ? ` We've also emailed this to ${formData.clientEmail}.` : ''} Questions? Call 615-362-4996 or email adeyo@listworx.co.`
                : `Thanks! We're hand-matching you with IronClad-verified pros and will email ${formData.clientEmail} within one business day. Need it sooner? Call 615-362-4996.`}
            </p>
          </div>

          {contractors.length > 0 ? (
            <>
              <div className="mb-6 rounded-xl border border-lw-rust/30 bg-orange-50 p-4 text-sm text-mkt-ink/80">{contractors.length === 1 ? 'This contractor has' : `These ${contractors.length === 2 ? 'two' : 'three'} contractors have`} been vetted by ListWorx. Contact them directly: ListWorx does not manage scheduling or payments.</div>
              <div className="grid md:grid-cols-3 gap-6 mb-6">
              {contractors.map((contractor, index) => (
                <Card key={contractor.id} className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-6">
                  <div className="mb-4">
                    <div className="text-xs uppercase tracking-wider text-mkt-ink/60 mb-1">
                      Referral {index + 1}
                    </div>
                    <h3 className="text-xl font-bold text-mkt-ink">{contractor.company_name}</h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {contractor.ironclad_certified === true && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-1 text-xs text-emerald-700">
                          <Shield className="h-3 w-3" /> IronClad
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-mkt-ink/60 flex items-center gap-1">
                      <User className="h-3 w-3" />
                      {contractor.owner_name}
                    </p>
                  </div>

                  <div className="space-y-3 text-sm">
                    {contractor.trade && <p className="text-mkt-ink/60">Trade: {contractor.trade}</p>}
                    <p className="text-mkt-ink/60">Years in business: {contractor.years_in_business || 'Available on request'}</p>
                    <p className="text-mkt-ink/60">Response time: {contractor.response_time || 'Typically within 24 hours'}</p>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-primary" />
                      <a href={`tel:${contractor.phone}`} className="text-mkt-ink hover:text-primary">
                        {contractor.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-primary" />
                      <a href={`mailto:${contractor.email}`} className="text-mkt-ink hover:text-primary break-all">
                        {contractor.email}
                      </a>
                    </div>
                    {contractor.website && (
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-primary" />
                        <a
                          href={
                            contractor.website.startsWith('http')
                              ? contractor.website
                              : `https://${contractor.website}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-mkt-ink hover:text-primary break-all"
                        >
                          {contractor.website}
                        </a>
                      </div>
                    )}
                    {contractor.bio && (
                      <p className="text-mkt-ink/60 pt-2">{contractor.bio}</p>
                    )}
                    <a
                      href={`/contractors/${contractor.profile_slug || contractor.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center rounded-md bg-lw-rust px-3 py-2 text-sm font-medium text-white hover:bg-lw-rust-hover"
                    >
                      View Full Profile
                      <ExternalLink className="ml-2 h-3.5 w-3.5" />
                    </a>
                  </div>
                </Card>
              ))}
              </div>
              <p className="mb-10 text-center text-sm text-mkt-ink/60">Didn&apos;t hear back within 24 hours? Let us know at adeyo@listworx.co and we&apos;ll follow up with the contractor on your behalf.</p>
            </>
          ) : (
            <Card className="bg-white border-zinc-200 text-mkt-ink shadow-sm p-8 text-center mb-10">
              <p className="text-mkt-ink/60">
                Your request is in. We review every request personally and line up the right pros for the job. Watch your inbox (and spam folder) for an email from ListWorx.
              </p>
            </Card>
          )}

          <div className="flex justify-center gap-4">
            <Button variant="outlineOrange" onClick={() => router.push('/requestor-dashboard')}>
              View My Requests
            </Button>
            <Button onClick={resetForm}>Submit Another Request</Button>
          </div>

          {requestId && (
            <p className="text-center text-xs text-mkt-ink/50 mt-6">
              Request ID: {requestId}
            </p>
          )}
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell surface="marketing">
      <Navigation variant="light" />
      {dashboardUrl && (
        <div className="w-full bg-orange-50 border-l-4 border-lw-rust px-6 py-3 flex items-center justify-between">
          <p className="text-sm text-mkt-ink/80">
            You are already logged in. Want to go to your dashboard instead?
          </p>
          <Link
            href={dashboardUrl}
            className="text-sm font-semibold text-lw-rust hover:text-lw-rust-hover whitespace-nowrap ml-4"
          >
            Go to Dashboard →
          </Link>
        </div>
      )}
      <section className="relative overflow-hidden flex items-center min-h-[70vh] md:min-h-[600px] py-14">
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <img
          src="/optimized/painter-fireplace.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[35%_center]"
          aria-hidden="true"
        />
        <div className="lw-photo-scrim" />
        <div
          className="absolute inset-x-0 bottom-0 h-40 pointer-events-none"
          style={{ background: 'linear-gradient(to bottom, rgba(74,74,74,0) 0%, #4A4A4A 100%)' }}
          aria-hidden="true"
        />
        <div className="relative z-20 container mx-auto px-4 max-w-4xl text-center">
          <img
            src="/optimized/Ironclad_Standards_Logo.webp"
            alt=""
            className="mx-auto mb-6 h-20 md:h-24 w-auto drop-shadow-md"
            aria-hidden="true"
          />
          <h1 className="text-3xl sm:text-5xl font-bold mb-5 break-words text-white">Request a Contractor Referral</h1>
          <p className="text-xl text-white/80 max-w-2xl mx-auto leading-relaxed">
            Tell us about your project and we&apos;ll match you with up to three approved network contractors, licensed and insured, usually in under 30 seconds. No bidding wars, no spam calls, no guessing who&apos;s legit. Review their profiles and reach out to the ones you like. It&apos;s free, with no obligation to hire anyone.
          </p>
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <FileText className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">1. Describe It</p>
                <p className="text-xs text-white/70">Tell us the job and where you&apos;re located.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <Search className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">2. Get Matched</p>
                <p className="text-xs text-white/70">See 3 vetted pros in your area, instantly.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <ShieldCheck className="h-5 w-5 text-lw-rust shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-white">3. Choose With Confidence</p>
                <p className="text-xs text-white/70">Every pro is IronClad Verified, no guesswork.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-lw-gray py-16">
        <div className="container mx-auto px-4 max-w-4xl">
        <Card className="bg-white border-zinc-200 text-mkt-ink shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* honeypot: off-screen, not a real field */}
            <div aria-hidden="true" className="absolute left-[-9999px] top-[-9999px] h-0 w-0 overflow-hidden">
              <label>
                Company website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </label>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4 text-mkt-ink">Your Information</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-mkt-ink">I am a *</Label>
                  <Select
                    value={formData.clientType}
                    onValueChange={(value) => setFormData({ ...formData, clientType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Realtor">Realtor</SelectItem>
                      <SelectItem value="Property Manager">Property Manager</SelectItem>
                      <SelectItem value="Homeowner">Homeowner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-mkt-ink">Full Name *</Label>
                  <Input
                    autoComplete="name"
                    value={formData.clientName}
                    onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                    required
                  />
                </div>

                {formData.clientType !== 'Homeowner' && (
                  <div className="md:col-span-2">
                    <Label className="text-mkt-ink">Company Name *</Label>
                    <Input
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      required
                    />
                  </div>
                )}

                <div>
                  <Label className="text-mkt-ink">Email *</Label>
                  <Input
                    type="email"
                    autoComplete="email"
                    value={formData.clientEmail}
                    onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label className="text-mkt-ink">Phone</Label>
                  <Input
                    type="tel"
                    autoComplete="tel"
                    value={formData.clientPhone}
                    onChange={(e) =>
                      setFormData({ ...formData, clientPhone: formatPhoneNumber(e.target.value) })
                    }
                    placeholder="(615) 555-1234"
                  />
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4 text-mkt-ink">Property Location</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <Label className="text-mkt-ink">Property Address</Label>
                  <Input
                    value={formData.propertyAddressLine1}
                    onChange={(e) =>
                      setFormData({ ...formData, propertyAddressLine1: e.target.value })
                    }
                    placeholder="Street address (optional)"
                  />
                  <p className="mt-1 text-xs text-mkt-ink/55">
                    Optional. County and city are enough to match you. Contractors never see your
                    address or any of your details. You share what you want when you talk to them.
                  </p>
                </div>

                <div>
                  <Label className="text-mkt-ink">City *</Label>
                  <Input
                    value={formData.propertyCity}
                    onChange={(e) => setFormData({ ...formData, propertyCity: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label className="text-mkt-ink">State *</Label>
                  <Select
                    value={formData.propertyStateCode}
                    onValueChange={(value) =>
                      setFormData({
                        ...formData,
                        propertyStateCode: value,
                        propertyCountyId: '',
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {states.map((state) => (
                        <SelectItem key={state.id} value={state.code}>
                          {state.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-mkt-ink">County *</Label>
                  <Select
                    value={formData.propertyCountyId}
                    onValueChange={(value) =>
                      setFormData({ ...formData, propertyCountyId: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select county" />
                    </SelectTrigger>
                    <SelectContent>
                      {counties.map((county) => (
                        <SelectItem key={county.id} value={county.id}>
                          {county.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-mkt-ink">Zip Code *</Label>
                  <Input
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={formData.propertyZip}
                    onChange={(e) =>
                      setFormData({ ...formData, propertyZip: formatZipCode(e.target.value) })
                    }
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-1 text-mkt-ink">Job Type / Trade Needed *</h2>

              {formData.propertyCountyId && tradeCoverage && (
                <p className="mb-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed text-mkt-ink/70">
                  {tradeCoverage.covered ? (
                    <>
                      This list shows the trades that verified ListWorx pros currently cover in{' '}
                      <span className="font-semibold text-mkt-ink">
                        {counties.find((c) => c.id === formData.propertyCountyId)?.name ??
                          'your county'}
                      </span>
                      . If the trade you need isn&apos;t here, we don&apos;t have a verified pro for
                      it in your county yet, submit anyway with a description and we&apos;ll reach
                      out if one comes into range.
                    </>
                  ) : (
                    <>
                      ListWorx is still adding verified pros in{' '}
                      <span className="font-semibold text-mkt-ink">
                        {counties.find((c) => c.id === formData.propertyCountyId)?.name ??
                          'your county'}
                      </span>
                      . You&apos;re seeing every trade we handle, submit your request and we&apos;ll
                      follow up as soon as there&apos;s a match in your area.
                    </>
                  )}
                </p>
              )}
              {!formData.propertyCountyId && (
                <p className="mb-4 text-sm text-mkt-ink/55">
                  Pick your county above to see the trades available near you.
                </p>
              )}

              <div className="space-y-5">
                {categoryGroups.map((group) => (
                  <div key={group.groupName}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-mkt-ink/40 mb-2">
                      {group.groupName}
                    </p>
                    <div className="grid md:grid-cols-2 gap-3">
                      {group.items.map((category) => (
                        <div key={category.id} className="flex items-center gap-2">
                          <Checkbox
                            id={category.id}
                            checked={selectedCategories.includes(category.id)}
                            onCheckedChange={() => handleCategoryToggle(category.id)}
                          />
                          <label htmlFor={category.id} className="text-sm cursor-pointer text-mkt-ink">
                            {category.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-4 text-mkt-ink">Job Details</h2>
              <div className="space-y-6">
                <div>
                  <Label className="text-mkt-ink">Urgency *</Label>
                  <Select
                    value={formData.urgencyLevel}
                    onValueChange={(value) => setFormData({ ...formData, urgencyLevel: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Flexible">Flexible</SelectItem>
                      <SelectItem value="Urgent">Within 1 week</SelectItem>
                      <SelectItem value="ASAP">Within 48 hours</SelectItem>
                      <SelectItem value="Emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-mkt-ink">Job Description</Label>
                  <Textarea
                    rows={6}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-6 border-t border-zinc-200">
              <Button type="button" variant="outlineOrange" onClick={() => router.push('/')}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || selectedCategories.length === 0}
                className="bg-lw-rust hover:bg-lw-rust-hover text-white"
              >
                {loading ? 'Submitting...' : 'Request a Referral'}
              </Button>
            </div>
          </form>
        </Card>
        </div>
      </section>
    </PageShell>
  );
}

export default function RequestPage() {
  return (
    <Suspense fallback={null}>
      <RequestPageContent />
    </Suspense>
  );
}