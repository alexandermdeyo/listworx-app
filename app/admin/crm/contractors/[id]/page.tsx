'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MonitorCog,
  Users,
  Clock,
  FileText,
  Home,
  PenLine,
  ClipboardCheck,
  Images,
  Mail,
  Settings,
  Shield,
  ArrowLeft,
  CircleAlert as AlertCircle,
  Loader as Loader2,
  CircleCheck as CheckCircle2,
  Image as ImageIcon,
  Video,
  UserCog,
  ShoppingCart,
  History,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import DashboardLayout from '@/components/DashboardLayout';
import type { NavItem } from '@/components/DashboardLayout';
import { checkAdminAuth } from '@/lib/admin-auth';
import { signOut } from '@/lib/auth';

import AdminContractorDocuments from '../AdminContractorDocuments';
import MembershipControl, { type PlanInfo } from '../MembershipControl';
import StatusSection from './StatusSection';
import ProfileInfoSection from './ProfileInfoSection';
import AddonsPurchasesSection from './AddonsPurchasesSection';
import PhotosSection from './PhotosSection';
import VideosSection from './VideosSection';
import ActivityLogSection from './ActivityLogSection';

export interface ContractorBundle {
  profile: Record<string, any>;
  counties: Array<{ id: string; name: string; state_code: string }>;
  allCounties: Array<{ id: string; name: string; state_code: string }>;
  trades: Array<{ id: string; name: string }>;
  allTrades: Array<{ id: string; name: string }>;
  subscription: Record<string, any> | null;
  purchases: Array<any>;
  workPhotos: Array<any>;
  projectPhotos: Array<any>;
  workVideos: Array<any>;
}

export default function AdminContractorDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const contractorId = params.id;

  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);

  const [bundle, setBundle] = useState<ContractorBundle | null>(null);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [planInfo, setPlanInfo] = useState<PlanInfo | undefined>(undefined);

  const loadPlanInfo = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/contractor-membership?ids=${contractorId}`, { cache: 'no-store' });
      if (res.ok) setPlanInfo((await res.json()).plans?.[contractorId]);
    } catch {
      /* plan info is optional */
    }
  }, [contractorId]);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadBundle = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/contractors/${contractorId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load contractor');
      setBundle(data);
      setBundleError(null);
    } catch (err: any) {
      setBundleError(err.message || 'Failed to load contractor');
    }
  }, [contractorId]);

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function checkAuth() {
    const result = await checkAdminAuth();
    if (!result.ok) {
      if (result.reason === 'not_admin') setAccessDenied(true);
      else router.push(`/login?redirect=/admin/crm/contractors/${contractorId}`);
      return;
    }
    setIsAuthenticated(true);
    await Promise.all([loadBundle(), loadPlanInfo()]);
    setLoading(false);
  }

  async function handleSignOut() {
    await signOut();
    router.push('/login');
  }

  const adminNavItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin/crm' },
    { id: 'site-editor', label: 'Site Editor', icon: MonitorCog, href: '/admin/crm/site-editor' },
    { id: 'contractors', label: 'Contractors', icon: Users, href: '/admin/crm/contractors' },
    { id: 'applications', label: 'Applications', icon: Clock, href: '/admin/crm/applications' },
    { id: 'job-requests', label: 'Job Requests', icon: FileText, href: '/admin/crm/job-requests' },
    { id: 'realtors', label: 'Realtors', icon: Home, href: '/admin/crm/realtors' },
    { id: 'blog', label: 'Blog', icon: PenLine, href: '/admin/crm/blog' },
    { id: 'content', label: 'Content', icon: ClipboardCheck, href: '/admin/crm/content' },
    { id: 'photos', label: 'Photos', icon: Images, href: '/admin/crm/photos' },
    { id: 'newsletter', label: 'Newsletter', icon: Mail, href: '/admin/crm/newsletter' },
    { id: 'settings', label: 'Settings', icon: Settings, href: '/admin/crm/settings' },
  ];

  if (accessDenied) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-lw-dark">
        <div className="max-w-md text-center p-8 rounded-xl border border-lw-dark-border bg-lw-dark-card">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2 text-white">Access Denied</h2>
          <Button onClick={handleSignOut} className="mt-4 bg-lw-rust hover:bg-lw-rust-hover text-white">Sign Out</Button>
        </div>
      </div>
    );
  }

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-lw-dark">
        <Loader2 className="h-10 w-10 animate-spin text-lw-rust" />
      </div>
    );
  }

  if (bundleError || !bundle) {
    return (
      <DashboardLayout
        userName="Admin"
        pageTitle="CONTRACTOR NOT FOUND"
        navItems={adminNavItems}
        activeNavId="contractors"
        onLogout={handleSignOut}
        hasNotifications={false}
      >
        <div className="min-h-full bg-lw-dark p-6">
          <Button variant="ghost" className="text-zinc-300 hover:bg-lw-dark-surface hover:text-white" onClick={() => router.push('/admin/crm/contractors')}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Contractors
          </Button>
          <p className="mt-4 text-sm text-red-400">{bundleError || 'Contractor not found.'}</p>
        </div>
      </DashboardLayout>
    );
  }

  const { profile } = bundle;

  return (
    <DashboardLayout
      userName="Admin"
      pageTitle={profile.company_name?.toUpperCase() || 'CONTRACTOR'}
      navItems={adminNavItems}
      activeNavId="contractors"
      onLogout={handleSignOut}
      hasNotifications={false}
    >
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2 transition-all ${
          toast.type === 'success'
            ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
            : 'bg-red-50 border border-red-200 text-red-700'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {toast.msg}
        </div>
      )}

      <div className="min-h-full bg-lw-dark text-white p-6 max-w-5xl space-y-5">
        <Button variant="ghost" size="sm" className="text-zinc-400 hover:bg-lw-dark-surface hover:text-white" onClick={() => router.push('/admin/crm/contractors')}>
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Back to Contractors
        </Button>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold text-white">{profile.company_name || '(No name)'}</h1>
          <Badge
            variant={profile.partner_status === 'active' ? 'default' : 'outline'}
            className={`capitalize text-xs ${profile.partner_status !== 'active' ? 'text-zinc-300 border-lw-dark-border bg-lw-dark-surface' : ''}`}
          >
            {profile.partner_status}
          </Badge>
          {profile.archived && <Badge variant="outline" className="text-xs text-zinc-400 border-lw-dark-border bg-lw-dark-surface">Archived</Badge>}
          {planInfo?.planName && (
            <Badge variant="outline" className="text-lw-rust border-lw-rust/40 bg-lw-rust/10 text-xs">
              {planInfo.planName}
              {planInfo.source === 'admin' ? ' (given by admin)' : ''}
            </Badge>
          )}
          <Badge variant="outline" className={`text-xs ${profile.ironclad_certified ? 'text-emerald-400 border-emerald-800 bg-emerald-950/40' : 'text-red-400 border-red-900 bg-red-950/30'}`}>
            <Shield className="h-3 w-3 mr-1" /> {profile.ironclad_certified ? 'IronClad' : 'IronClad Review'}
          </Badge>
        </div>
        <p className="text-sm text-zinc-400">{profile.owner_name} · {profile.users?.email || profile.email}</p>

        <Tabs defaultValue="status" className="space-y-5">
          <TabsList className="flex h-auto w-full flex-wrap gap-1 bg-lw-dark-surface border border-lw-dark-border p-1">
            <TabsTrigger value="status" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><UserCog className="h-3.5 w-3.5" /> Status</TabsTrigger>
            <TabsTrigger value="membership" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><Shield className="h-3.5 w-3.5" /> Membership</TabsTrigger>
            <TabsTrigger value="addons" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><ShoppingCart className="h-3.5 w-3.5" /> Add-ons</TabsTrigger>
            <TabsTrigger value="documents" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><FileText className="h-3.5 w-3.5" /> Documents</TabsTrigger>
            <TabsTrigger value="photos" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><ImageIcon className="h-3.5 w-3.5" /> Photos</TabsTrigger>
            <TabsTrigger value="videos" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><Video className="h-3.5 w-3.5" /> Videos</TabsTrigger>
            <TabsTrigger value="profile" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><Users className="h-3.5 w-3.5" /> Profile</TabsTrigger>
            <TabsTrigger value="activity" className="gap-1.5 text-zinc-400 data-[state=active]:bg-lw-rust data-[state=active]:text-white"><History className="h-3.5 w-3.5" /> Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="status">
            <StatusSection contractorId={contractorId} profile={profile} onChanged={loadBundle} showToast={showToast} />
          </TabsContent>

          <TabsContent value="membership">
            <Card className="bg-lw-dark-card border-lw-dark-border p-5">
              <MembershipControl
                key={`${contractorId}-${profile.partner_status}-${planInfo?.plan || ''}`}
                contractorId={contractorId}
                partnerStatus={profile.partner_status}
                info={planInfo}
                onChanged={() => { void loadBundle(); void loadPlanInfo(); }}
                dark
              />
            </Card>
          </TabsContent>

          <TabsContent value="addons">
            <AddonsPurchasesSection
              contractorId={contractorId}
              purchasedAddons={profile.purchased_addons || []}
              purchases={bundle.purchases}
              onChanged={loadBundle}
              showToast={showToast}
            />
          </TabsContent>

          <TabsContent value="documents">
            <AdminContractorDocuments contractorId={contractorId} dark />
          </TabsContent>

          <TabsContent value="photos">
            <PhotosSection
              contractorId={contractorId}
              workPhotos={bundle.workPhotos}
              projectPhotos={bundle.projectPhotos}
              onChanged={loadBundle}
              showToast={showToast}
            />
          </TabsContent>

          <TabsContent value="videos">
            <VideosSection
              contractorId={contractorId}
              workVideos={bundle.workVideos}
              profile={profile}
              onChanged={loadBundle}
              showToast={showToast}
            />
          </TabsContent>

          <TabsContent value="profile">
            <ProfileInfoSection
              contractorId={contractorId}
              profile={profile}
              counties={bundle.counties}
              allCounties={bundle.allCounties}
              trades={bundle.trades}
              allTrades={bundle.allTrades}
              onChanged={loadBundle}
              showToast={showToast}
            />
          </TabsContent>

          <TabsContent value="activity">
            <ActivityLogSection contractorId={contractorId} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
