'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import imageCompression from 'browser-image-compression';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Plus,
  Copy,
  Check,
  ChevronLeft,
  Loader2,
  Wand2,
  FileText,
  Mail,
  Home,
  Share2,
  Globe,
  RefreshCw,
  Zap,
  Calendar,
  Image,
  X,
  Star,
  Upload,
  Camera,
} from 'lucide-react';
import type { RealtorProfile } from './SubscriptionCards';

// ─── Types ────────────────────────────────────────────────────────────────────

type Asset = {
  id: string;
  listing_id: string;
  asset_type: string;
  content: string;
  version: number;
};

type ListingPhoto = {
  id: string;
  listing_id: string;
  storage_path: string;
  display_order: number;
  is_primary: boolean;
};

type Listing = {
  id: string;
  user_id: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  beds: number;
  baths: number;
  sqft: number;
  price: number;
  description: string;
  brand_name: string | null;
  brand_phone: string | null;
  brand_email: string | null;
  brand_color: string | null;
  slug: string;
  status: string;
  created_at: string;
  // Extended fields
  lot_size: string | null;
  year_built: number | null;
  property_type: string | null;
  mls_number: string | null;
  open_house_date: string | null;
  open_house_end: string | null;
  features: string[] | null;
  highlights: string[] | null;
  lifestyle_notes: string | null;
  neighborhood_notes: string | null;
  virtual_tour_url: string | null;
  floor_plan_url: string | null;
  video_url: string | null;
  status_type: string | null;
  template_style: string | null;
  listing_assets?: Asset[];
  listing_photos?: ListingPhoto[];
};

type GeneratedContent = Record<string, string>;

type FormData = {
  address: string;
  city: string;
  state: string;
  zip: string;
  beds: string;
  baths: string;
  sqft: string;
  price: string;
  description: string;
  brand_name: string;
  brand_phone: string;
  brand_email: string;
  brand_color: string;
  // Extended fields
  property_type: string;
  year_built: string;
  lot_size: string;
  mls_number: string;
  status_type: string;
  open_house_date: string;
  open_house_end: string;
  features: string;
  highlights: string;
  lifestyle_notes: string;
  neighborhood_notes: string;
  virtual_tour_url: string;
  floor_plan_url: string;
  video_url: string;
  template_style: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const PLAN_LIMITS: Record<string, number> = {
  starter:   8,
  agent:     25,
  pro_agent: 60,
};

const EMPTY_FORM: FormData = {
  address:            '',
  city:               '',
  state:              'TN',
  zip:                '',
  beds:               '',
  baths:              '',
  sqft:               '',
  price:              '',
  description:        '',
  brand_name:         '',
  brand_phone:        '',
  brand_email:        '',
  brand_color:        '#ff6600',
  // Extended fields
  property_type:      'Single Family',
  year_built:         '',
  lot_size:           '',
  mls_number:         '',
  status_type:        'just_listed',
  open_house_date:    '',
  open_house_end:     '',
  features:           '',
  highlights:         '',
  lifestyle_notes:    '',
  neighborhood_notes: '',
  virtual_tour_url:   '',
  floor_plan_url:     '',
  video_url:          '',
  template_style:     'modern',
};

const COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
};

const MAX_PHOTOS = 15;

// Metadata for every known asset type — used to render dynamic content cards.
// Adding or removing types from the generate prompt automatically adjusts the UI.
const ASSET_META: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  instagram_caption_1:     { label: 'Instagram Caption 1',          icon: Image },
  instagram_caption_2:     { label: 'Instagram Caption 2',          icon: Image },
  instagram_caption_3:     { label: 'Instagram Caption 3',          icon: Image },
  facebook_post:           { label: 'Facebook Post',                icon: Share2 },
  linkedin_post:           { label: 'LinkedIn Post',                icon: Globe },
  email_subject:           { label: 'Email',                        icon: Mail },
  open_house_announcement: { label: 'Open House Announcement',      icon: Calendar },
  open_house_sheet:        { label: 'Open House Property Sheet',    icon: FileText },
  description_rewrite:     { label: 'Property Description Rewrite', icon: FileText },
};

// ─── Small components ─────────────────────────────────────────────────────────

function UsageBar({
  remaining,
  total,
}: {
  remaining: number;
  total: number;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-zinc-700 overflow-hidden">
        <div
          className="h-full rounded-full bg-lw-rust transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-zinc-400 whitespace-nowrap">
        {remaining} / {total} remaining
      </span>
    </div>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wide text-zinc-400 mb-1.5">
        {label}
        {required && <span className="text-lw-rust ml-1">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  'w-full rounded-lg bg-brand-navy-soft border border-lw-dark-border text-white placeholder-zinc-500 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-lw-rust/50 focus:border-lw-rust transition';

// ─── Main component ───────────────────────────────────────────────────────────

export function ListingStudio({
  realtorProfile,
}: {
  realtorProfile: RealtorProfile;
}) {
  const [view, setView]                   = useState<'list' | 'create' | 'generated'>('list');
  const [listings, setListings]           = useState<Listing[]>([]);
  const [currentListing, setCurrentListing] = useState<Listing | null>(null);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [isGenerating, setIsGenerating]   = useState(false);
  const [isSubmitting, setIsSubmitting]   = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError]                 = useState<string | null>(null);
  const [copiedKey, setCopiedKey]         = useState<string | null>(null);
  const [formData, setFormData]           = useState<FormData>(EMPTY_FORM);
  const [remainingPackages, setRemainingPackages] = useState(
    realtorProfile.content_packages_remaining
  );

  // Photo state
  const [photos, setPhotos]                     = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews]       = useState<string[]>([]);
  const [primaryPhotoIndex, setPrimaryPhotoIndex] = useState(0);
  const [isDraggingOver, setIsDraggingOver]     = useState(false);
  const [photoSignedUrls, setPhotoSignedUrls]   = useState<string[]>([]);

  const photoInputRef = useRef<HTMLInputElement>(null);

  const tier      = realtorProfile.listing_studio_tier || 'starter';
  const planLimit = PLAN_LIMITS[tier] || 8;

  // ── Load listings ──────────────────────────────────────────────────────────

  const loadListings = useCallback(async () => {
    try {
      const res = await fetch('/api/listing-studio/listings');
      if (!res.ok) throw new Error('Failed to load listings');
      const data = await res.json();
      setListings(data.listings || []);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  // ── Fetch signed URLs for generated view photos ────────────────────────────

  useEffect(() => {
    if (view !== 'generated' || !currentListing?.listing_photos?.length) {
      return;
    }

    const sorted = [...(currentListing.listing_photos || [])]
      .sort((a, b) => a.display_order - b.display_order);
    const paths = sorted.map((p) => p.storage_path);

    fetch('/api/listing-studio/photo-urls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.urls) {
          setPhotoSignedUrls(
            data.urls.map((u: { signedUrl: string }) => u.signedUrl)
          );
        }
      })
      .catch(() => {
        // Silently ignore — photo gallery is non-critical
      });
  }, [view, currentListing]);

  // ── Clipboard copy ─────────────────────────────────────────────────────────

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Clipboard API not available — silently ignore
    }
  }

  // ── Content generation ─────────────────────────────────────────────────────

  async function runGenerate(listingId: string): Promise<GeneratedContent> {
    const res = await fetch('/api/listing-studio/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Generation failed');
    return data.parsed as GeneratedContent;
  }

  // ── Photo handling ─────────────────────────────────────────────────────────

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files).filter((f) =>
      f.type.startsWith('image/')
    );
    if (incoming.length === 0) return;

    setPhotos((prev) => {
      const combined = [...prev, ...incoming].slice(0, MAX_PHOTOS);
      // Build previews for new files
      incoming.slice(0, MAX_PHOTOS - prev.length).forEach((file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result) {
            setPhotoPreviews((p) => [...p, e.target!.result as string].slice(0, MAX_PHOTOS));
          }
        };
        reader.readAsDataURL(file);
      });
      return combined;
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
    setPrimaryPhotoIndex((prev) => {
      if (prev === index) return 0;
      if (prev > index) return prev - 1;
      return prev;
    });
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files) {
      addFiles(e.dataTransfer.files);
    }
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingOver(false);
  }

  function handleFileInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      addFiles(e.target.files);
      // Reset input value so the same file can be re-selected
      e.target.value = '';
    }
  }

  // ── Form submission ────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      let listingId: string;

      if (currentListing) {
        // Re-generating for an existing listing — skip creation
        listingId = currentListing.id;
      } else {
        // 1. Compress photos
        let photoPaths: string[] = [];
        if (photos.length > 0) {
          setIsCompressing(true);
          setIsSubmitting(false);

          const compressedFiles = await Promise.all(
            photos.map((file) => imageCompression(file, COMPRESSION_OPTIONS))
          );

          setIsCompressing(false);
          setIsSubmitting(true);

          // 2. Upload to storage
          const fd = new FormData();
          compressedFiles.forEach((file) => fd.append('photos', file));

          const uploadRes = await fetch('/api/listing-studio/upload-photos', {
            method: 'POST',
            body: fd,
          });
          const uploadData = await uploadRes.json();
          if (!uploadRes.ok) {
            throw new Error(uploadData.error || 'Failed to upload photos');
          }
          photoPaths = uploadData.paths as string[];
        }

        // 3. Create listing record
        const listingRes = await fetch('/api/listing-studio/listings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            beds:                Number(formData.beds),
            baths:               Number(formData.baths),
            sqft:                Number(formData.sqft),
            price:               Number(formData.price),
            year_built:          formData.year_built ? Number(formData.year_built) : null,
            open_house_date:     formData.open_house_date || null,
            open_house_end:      formData.open_house_end  || null,
            features:            formData.features
              ? formData.features.split(',').map((s) => s.trim()).filter(Boolean)
              : [],
            highlights:          formData.highlights
              ? formData.highlights.split(',').map((s) => s.trim()).filter(Boolean)
              : [],
            photo_paths:         photoPaths,
            primary_photo_index: primaryPhotoIndex,
          }),
        });
        const listingData = await listingRes.json();
        if (!listingRes.ok) {
          throw new Error(listingData.error || 'Failed to create listing');
        }
        setCurrentListing(listingData.listing);
        listingId = listingData.listing.id;
      }

      // 4. Generate content
      setIsSubmitting(false);
      setIsGenerating(true);

      const content = await runGenerate(listingId);
      setGeneratedContent(content);
      setRemainingPackages((prev) => Math.max(0, prev - 1));
      await loadListings();
      setView('generated');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsCompressing(false);
      setIsSubmitting(false);
      setIsGenerating(false);
    }
  }

  // ── Regenerate all content for current listing ─────────────────────────────

  async function handleRegenerate() {
    if (!currentListing) return;
    setIsGenerating(true);
    setError(null);
    try {
      const content = await runGenerate(currentListing.id);
      setGeneratedContent(content);
      setRemainingPackages((prev) => Math.max(0, prev - 1));
      await loadListings();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  }

  // ── Navigation helpers ─────────────────────────────────────────────────────

  function resetPhotoState() {
    setPhotos([]);
    setPhotoPreviews([]);
    setPrimaryPhotoIndex(0);
    setPhotoSignedUrls([]);
  }

  function handleNewListing() {
    setCurrentListing(null);
    setGeneratedContent(null);
    setFormData(EMPTY_FORM);
    resetPhotoState();
    setError(null);
    setView('create');
  }

  function handleGenerateForExisting(listing: Listing) {
    setCurrentListing(listing);
    setGeneratedContent(null);
    setFormData({
      address:            listing.address,
      city:               listing.city,
      state:              listing.state,
      zip:                listing.zip,
      beds:               String(listing.beds),
      baths:              String(listing.baths),
      sqft:               String(listing.sqft),
      price:              String(listing.price),
      description:        listing.description,
      brand_name:         listing.brand_name         || '',
      brand_phone:        listing.brand_phone        || '',
      brand_email:        listing.brand_email        || '',
      brand_color:        listing.brand_color        || '#ff6600',
      property_type:      listing.property_type      || 'Single Family',
      year_built:         listing.year_built != null ? String(listing.year_built) : '',
      lot_size:           listing.lot_size            || '',
      mls_number:         listing.mls_number          || '',
      status_type:        listing.status_type         || 'just_listed',
      open_house_date:    listing.open_house_date
        ? listing.open_house_date.slice(0, 16)
        : '',
      open_house_end:     listing.open_house_end
        ? listing.open_house_end.slice(0, 16)
        : '',
      features:           (listing.features   || []).join(', '),
      highlights:         (listing.highlights || []).join(', '),
      lifestyle_notes:    listing.lifestyle_notes    || '',
      neighborhood_notes: listing.neighborhood_notes || '',
      virtual_tour_url:   listing.virtual_tour_url   || '',
      floor_plan_url:     listing.floor_plan_url      || '',
      video_url:          listing.video_url           || '',
      template_style:     listing.template_style      || 'modern',
    });
    resetPhotoState();
    setError(null);
    setView('create');
  }

  function handleViewContent(listing: Listing) {
    const content = (listing.listing_assets || []).reduce<GeneratedContent>(
      (acc, a) => ({ ...acc, [a.asset_type]: a.content }),
      {}
    );
    setCurrentListing(listing);
    setGeneratedContent(content);
    setPhotoSignedUrls([]);
    setError(null);
    setView('generated');
  }

  function handleBackToList() {
    setCurrentListing(null);
    setGeneratedContent(null);
    resetPhotoState();
    setError(null);
    setView('list');
  }

  // ── Field helpers ──────────────────────────────────────────────────────────

  function field(key: keyof FormData) {
    return {
      value: formData[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setFormData((prev) => ({ ...prev, [key]: e.target.value })),
    };
  }

  function formatPrice(price: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────────

  // Loading status label for the overlay
  const loadingLabel = isCompressing
    ? 'Compressing photos...'
    : isSubmitting
    ? photos.length > 0
      ? 'Uploading photos...'
      : 'Saving listing...'
    : 'Generating your content...';

  return (
    <div className="rounded-2xl bg-brand-navy-deep border border-lw-dark-border overflow-hidden">

      {/* ── SECTION A — List view ─────────────────────────────────────────── */}
      {view === 'list' && (
        <div className="p-6 md:p-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Wand2 className="h-5 w-5 text-lw-rust" />
                <h3 className="text-xl font-bold text-white">Listing Studio</h3>
              </div>
              <div className="mt-2 max-w-sm">
                <UsageBar remaining={remainingPackages} total={planLimit} />
              </div>
            </div>
            <Button
              onClick={handleNewListing}
              className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold shrink-0"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Listing
            </Button>
          </div>

          {error && (
            <Alert className="mb-4 bg-red-950/40 border-red-800">
              <AlertDescription className="text-red-300">{error}</AlertDescription>
            </Alert>
          )}

          {/* Listing cards */}
          {listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-lw-dark-border p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-brand-navy-soft border border-lw-dark-border flex items-center justify-center mx-auto mb-4">
                <Camera className="h-8 w-8 text-zinc-600" />
              </div>
              <p className="text-zinc-300 font-semibold text-base mb-1.5">No listings yet</p>
              <p className="text-zinc-500 text-sm mb-6 max-w-xs mx-auto">
                Create your first listing to generate captions, posts, emails, and a property description.
              </p>
              <Button onClick={handleNewListing} className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold">
                <Plus className="h-4 w-4 mr-2" />New Listing
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {listings.map((listing) => {
                const hasContent = (listing.listing_assets || []).length > 0;
                const primaryPhoto =
                  (listing.listing_photos || []).find((p) => p.is_primary) ??
                  (listing.listing_photos || [])[0];
                return (
                  <div
                    key={listing.id}
                    className="rounded-xl border border-lw-dark-border bg-brand-navy overflow-hidden flex flex-col"
                  >
                    {/* Photo */}
                    <div className="relative w-full aspect-[4/3] bg-brand-navy-soft">
                      {primaryPhoto ? (
                        <PhotoThumbnail path={primaryPhoto.storage_path} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Camera className="h-10 w-10 text-zinc-600" />
                        </div>
                      )}
                    </div>
                    {/* Details */}
                    <div className="p-4 flex flex-col flex-1">
                      <p className="text-white font-semibold text-sm leading-snug">{listing.address}</p>
                      <p className="text-zinc-400 text-xs mt-0.5">
                        {listing.city}, {listing.state} {listing.zip}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
                        <span>{listing.beds} bd</span>
                        <span>·</span>
                        <span>{listing.baths} ba</span>
                        <span>·</span>
                        <span>{listing.sqft?.toLocaleString()} sqft</span>
                      </div>
                      <p className="text-lw-rust font-semibold text-sm mt-1">{formatPrice(listing.price)}</p>
                      <div className="flex items-center gap-2 mt-auto pt-3">
                        {hasContent ? (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleViewContent(listing)}
                              className="flex-1 bg-lw-rust hover:bg-lw-rust-hover text-white text-xs"
                            >
                              <FileText className="h-3.5 w-3.5 mr-1.5" />
                              View Content
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateForExisting(listing)}
                              className="border-lw-dark-border text-zinc-400 hover:bg-brand-navy-soft text-xs px-2.5"
                              title="Regenerate"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => handleGenerateForExisting(listing)}
                            className="w-full bg-lw-rust hover:bg-lw-rust-hover text-white text-xs"
                          >
                            <Wand2 className="h-3.5 w-3.5 mr-1.5" />
                            Generate Content
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── SECTION B — Create / generate form ───────────────────────────── */}
      {view === 'create' && (
        <div className="p-6 md:p-8">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={handleBackToList}
              className="text-zinc-400 hover:text-white transition"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div>
              <h3 className="text-xl font-bold text-white">
                {currentListing ? 'Regenerate Content' : 'New Listing'}
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {currentListing
                  ? `${currentListing.address}, ${currentListing.city}`
                  : 'Fill in the listing details to generate marketing content'}
              </p>
            </div>
          </div>

          {/* Loading overlay */}
          {(isCompressing || isSubmitting || isGenerating) && (
            <div className="rounded-xl border border-lw-dark-border bg-brand-navy p-10 text-center mb-6">
              <Loader2 className="h-8 w-8 text-lw-rust animate-spin mx-auto mb-4" />
              <p className="text-white font-semibold mb-1">{loadingLabel}</p>
              {isGenerating && (
                <p className="text-zinc-400 text-sm">This takes about 30 seconds.</p>
              )}
            </div>
          )}

          {error && (
            <Alert className="mb-4 bg-red-950/40 border-red-800">
              <AlertDescription className="text-red-300">{error}</AlertDescription>
            </Alert>
          )}

          {!isCompressing && !isSubmitting && !isGenerating && (
            <form onSubmit={handleSubmit} className="space-y-8">

              {/* ─── Photo Upload ─────────────────────────────────────────────── */}
              {!currentListing && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                    Listing Photos <span className="text-zinc-500 font-normal normal-case tracking-normal ml-1">Optional · up to {MAX_PHOTOS}</span>
                  </p>

                  {/* Drop zone */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => photos.length < MAX_PHOTOS && photoInputRef.current?.click()}
                    className={`
                      relative rounded-xl border-2 border-dashed transition-all cursor-pointer
                      ${photos.length >= MAX_PHOTOS
                        ? 'border-lw-dark-border cursor-not-allowed opacity-60'
                        : isDraggingOver
                        ? 'border-lw-rust bg-lw-rust/5'
                        : 'border-lw-dark-border hover:border-zinc-500 hover:bg-brand-navy/60'
                      }
                      ${photoPreviews.length === 0 ? 'p-10' : 'p-4'}
                    `}
                  >
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handleFileInputChange}
                    />

                    {photoPreviews.length === 0 ? (
                      /* Empty state */
                      <div className="text-center">
                        <Upload className="h-8 w-8 text-zinc-600 mx-auto mb-3" />
                        <p className="text-sm text-zinc-400 mb-1">
                          Drag & drop photos here, or click to browse
                        </p>
                        <p className="text-xs text-zinc-600">
                          JPG, PNG, WebP, HEIC · Up to {MAX_PHOTOS} photos · Compressed automatically
                        </p>
                      </div>
                    ) : (
                      /* Photo preview grid */
                      <div>
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mb-3">
                          {photoPreviews.map((src, i) => (
                            <div
                              key={i}
                              className={`
                                relative aspect-square rounded-lg overflow-hidden border-2 transition-all
                                ${i === primaryPhotoIndex
                                  ? 'border-lw-rust ring-1 ring-lw-rust/40'
                                  : 'border-lw-dark-border'
                                }
                              `}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <img
                                src={src}
                                alt={`Photo ${i + 1}`}
                                className="w-full h-full object-cover"
                              />

                              {/* Primary badge */}
                              {i === primaryPhotoIndex && (
                                <div className="absolute top-1 left-1 bg-lw-rust text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                                  Primary
                                </div>
                              )}

                              {/* Action buttons */}
                              <div className="absolute top-1 right-1 flex flex-col gap-1">
                                {/* Remove */}
                                <button
                                  type="button"
                                  onClick={() => removePhoto(i)}
                                  className="h-5 w-5 rounded-full bg-black/70 text-white hover:bg-red-600 flex items-center justify-center transition"
                                  title="Remove photo"
                                >
                                  <X className="h-3 w-3" />
                                </button>

                                {/* Set as primary */}
                                {i !== primaryPhotoIndex && (
                                  <button
                                    type="button"
                                    onClick={() => setPrimaryPhotoIndex(i)}
                                    className="h-5 w-5 rounded-full bg-black/70 text-zinc-300 hover:bg-lw-rust hover:text-white flex items-center justify-center transition"
                                    title="Set as primary photo"
                                  >
                                    <Star className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}

                          {/* Add more tile */}
                          {photos.length < MAX_PHOTOS && (
                            <button
                              type="button"
                              onClick={() => photoInputRef.current?.click()}
                              className="aspect-square rounded-lg border-2 border-dashed border-lw-dark-border hover:border-zinc-500 flex items-center justify-center transition"
                            >
                              <Plus className="h-5 w-5 text-zinc-600" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-zinc-600">
                          {photos.length}/{MAX_PHOTOS} photos ·{' '}
                          {primaryPhotoIndex < photos.length
                            ? `Photo ${primaryPhotoIndex + 1} is primary`
                            : 'First photo is primary'}{' '}
                          · Click <Star className="inline h-3 w-3" /> to change primary · Click{' '}
                          <X className="inline h-3 w-3" /> to remove
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ─── Property Details ──────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Property Details
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <FormField label="Street Address" required>
                      <input
                        type="text"
                        className={inputClass}
                        placeholder="123 Main St"
                        required
                        {...field('address')}
                      />
                    </FormField>
                  </div>
                  <FormField label="City" required>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Nashville"
                      required
                      {...field('city')}
                    />
                  </FormField>
                  <div className="grid grid-cols-2 gap-3">
                    <FormField label="State" required>
                      <input
                        type="text"
                        className={inputClass}
                        placeholder="TN"
                        maxLength={2}
                        required
                        {...field('state')}
                      />
                    </FormField>
                    <FormField label="Zip" required>
                      <input
                        type="text"
                        className={inputClass}
                        placeholder="37201"
                        required
                        {...field('zip')}
                      />
                    </FormField>
                  </div>
                  <FormField label="Beds" required>
                    <input
                      type="number"
                      className={inputClass}
                      placeholder="3"
                      min={0}
                      step={1}
                      required
                      {...field('beds')}
                    />
                  </FormField>
                  <FormField label="Baths" required>
                    <input
                      type="number"
                      className={inputClass}
                      placeholder="2"
                      min={0}
                      step={0.5}
                      required
                      {...field('baths')}
                    />
                  </FormField>
                  <FormField label="Sqft" required>
                    <input
                      type="number"
                      className={inputClass}
                      placeholder="1800"
                      min={0}
                      required
                      {...field('sqft')}
                    />
                  </FormField>
                  <FormField label="List Price ($)" required>
                    <input
                      type="number"
                      className={inputClass}
                      placeholder="425000"
                      min={0}
                      required
                      {...field('price')}
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField label="Property Description" required>
                      <textarea
                        className={`${inputClass} min-h-[120px] resize-y`}
                        placeholder="Paste your MLS description here or describe the property..."
                        required
                        rows={5}
                        value={formData.description}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, description: e.target.value }))
                        }
                      />
                    </FormField>
                  </div>
                </div>
              </div>

              {/* ─── Extended Property Details ────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Additional Details
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Property Type">
                    <select
                      className={inputClass}
                      value={formData.property_type}
                      onChange={(e) => setFormData((prev) => ({ ...prev, property_type: e.target.value }))}
                    >
                      <option>Single Family</option>
                      <option>Condo</option>
                      <option>Townhouse</option>
                      <option>Multi-Family</option>
                      <option>Land</option>
                      <option>Commercial</option>
                    </select>
                  </FormField>
                  <FormField label="Status">
                    <select
                      className={inputClass}
                      value={formData.status_type}
                      onChange={(e) => setFormData((prev) => ({ ...prev, status_type: e.target.value }))}
                    >
                      <option value="just_listed">Just Listed</option>
                      <option value="price_reduced">Price Reduced</option>
                      <option value="back_on_market">Back on Market</option>
                      <option value="coming_soon">Coming Soon</option>
                      <option value="sold">Sold</option>
                    </select>
                  </FormField>
                  <FormField label="Year Built">
                    <input
                      type="number"
                      className={inputClass}
                      placeholder="1998"
                      min={1800}
                      max={new Date().getFullYear() + 1}
                      step={1}
                      {...field('year_built')}
                    />
                  </FormField>
                  <FormField label="Lot Size">
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="0.25 acres"
                      {...field('lot_size')}
                    />
                  </FormField>
                  <FormField label="MLS Number">
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="MLS-123456"
                      {...field('mls_number')}
                    />
                  </FormField>
                </div>
              </div>

              {/* ─── Open House ───────────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Open House
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Open House Start">
                    <input
                      type="datetime-local"
                      className={inputClass}
                      {...field('open_house_date')}
                    />
                  </FormField>
                  <FormField label="Open House End">
                    <input
                      type="datetime-local"
                      className={inputClass}
                      {...field('open_house_end')}
                    />
                  </FormField>
                </div>
              </div>

              {/* ─── Features & Highlights ────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Features &amp; Highlights
                </p>
                <div className="grid gap-4">
                  <FormField label="Features">
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Hardwood floors, granite countertops, stainless appliances"
                      {...field('features')}
                    />
                    <p className="text-xs text-zinc-600 mt-1">Comma-separated</p>
                  </FormField>
                  <FormField label="Highlights">
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Corner lot, cul-de-sac, mountain views"
                      {...field('highlights')}
                    />
                    <p className="text-xs text-zinc-600 mt-1">Comma-separated</p>
                  </FormField>
                  <FormField label="Lifestyle Notes">
                    <textarea
                      className={`${inputClass} min-h-[80px] resize-y`}
                      placeholder="Walkable to downtown, great school district, quiet neighborhood"
                      rows={3}
                      value={formData.lifestyle_notes}
                      onChange={(e) => setFormData((prev) => ({ ...prev, lifestyle_notes: e.target.value }))}
                    />
                  </FormField>
                  <FormField label="Neighborhood Notes">
                    <textarea
                      className={`${inputClass} min-h-[80px] resize-y`}
                      placeholder="5 minutes from Trader Joe's, close to Bledsoe Creek State Park"
                      rows={3}
                      value={formData.neighborhood_notes}
                      onChange={(e) => setFormData((prev) => ({ ...prev, neighborhood_notes: e.target.value }))}
                    />
                  </FormField>
                </div>
              </div>

              {/* ─── Media Links ──────────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Media Links
                </p>
                <div className="grid gap-4">
                  <FormField label="Virtual Tour URL">
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://my.matterport.com/show/?m=..."
                      {...field('virtual_tour_url')}
                    />
                  </FormField>
                  <FormField label="Floor Plan URL">
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://..."
                      {...field('floor_plan_url')}
                    />
                  </FormField>
                  <FormField label="Video URL">
                    <input
                      type="url"
                      className={inputClass}
                      placeholder="https://youtube.com/watch?v=..."
                      {...field('video_url')}
                    />
                  </FormField>
                </div>
              </div>

              {/* ─── Template Style ───────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Template Style
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Style">
                    <select
                      className={inputClass}
                      value={formData.template_style}
                      onChange={(e) => setFormData((prev) => ({ ...prev, template_style: e.target.value }))}
                    >
                      <option value="modern">Modern</option>
                      <option value="classic">Classic</option>
                      <option value="luxury">Luxury</option>
                      <option value="minimal">Minimal</option>
                    </select>
                  </FormField>
                </div>
              </div>

              {/* ─── Brand Details ─────────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-4">
                  Your Brand
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <FormField label="Agent / Team Name" required>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Jane Smith Realty"
                      required
                      {...field('brand_name')}
                    />
                  </FormField>
                  <FormField label="Phone" required>
                    <input
                      type="tel"
                      className={inputClass}
                      placeholder="(615) 555-0100"
                      required
                      {...field('brand_phone')}
                    />
                  </FormField>
                  <FormField label="Email" required>
                    <input
                      type="email"
                      className={inputClass}
                      placeholder="jane@example.com"
                      required
                      {...field('brand_email')}
                    />
                  </FormField>
                  <FormField label="Brand Color">
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        className="h-10 w-16 rounded-lg border border-lw-dark-border bg-brand-navy-soft cursor-pointer p-1"
                        {...field('brand_color')}
                      />
                      <span className="text-zinc-400 text-sm font-mono">
                        {formData.brand_color}
                      </span>
                    </div>
                  </FormField>
                </div>
              </div>

              {/* ─── Actions ───────────────────────────────────────────────────── */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackToList}
                  className="border-lw-dark-border text-zinc-400 hover:bg-brand-navy-soft hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-lw-rust hover:bg-lw-rust-hover text-white font-semibold flex-1 sm:flex-none"
                >
                  <Wand2 className="h-4 w-4 mr-2" />
                  {currentListing ? 'Regenerate Content' : 'Generate My Content'}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ── SECTION C — Generated content view ───────────────────────────── */}
      {view === 'generated' && generatedContent && currentListing && (
        <div className="p-6 md:p-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
            <div>
              <button
                onClick={handleBackToList}
                className="flex items-center gap-1 text-zinc-400 hover:text-white text-sm mb-2 transition"
              >
                <ChevronLeft className="h-4 w-4" />
                Back to listings
              </button>
              <h3 className="text-xl font-bold text-white">
                {currentListing.address}, {currentListing.city}
              </h3>
              <p className="text-sm text-zinc-500 mt-0.5">Your Marketing Content</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRegenerate}
              disabled={isGenerating || remainingPackages <= 0}
              className="border-lw-dark-border text-zinc-300 hover:bg-brand-navy-soft shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Regenerating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Regenerate All
                </>
              )}
            </Button>
          </div>

          {error && (
            <Alert className="mb-4 bg-red-950/40 border-red-800">
              <AlertDescription className="text-red-300">{error}</AlertDescription>
            </Alert>
          )}

          {/* ── Photo gallery ──────────────────────────────────────────────── */}
          {photoSignedUrls.length > 0 && (
            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-widest text-lw-rust mb-3">
                Listing Photos
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {photoSignedUrls.map((url, i) => {
                  const sorted = [...(currentListing.listing_photos || [])].sort(
                    (a, b) => a.display_order - b.display_order
                  );
                  const photo = sorted[i];
                  return (
                    <div
                      key={i}
                      className={`relative rounded-xl overflow-hidden aspect-video ${
                        photo?.is_primary ? 'ring-2 ring-lw-rust' : ''
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Photo ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      {photo?.is_primary && (
                        <span className="absolute top-1.5 left-1.5 bg-lw-rust text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                          Primary
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Content cards — rendered dynamically from actual assets ──────── */}
          {/* email_body is merged into the email_subject card; empty assets are skipped */}
          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            {Object.keys(generatedContent)
              .filter((key) => key !== 'email_body' && !!generatedContent[key]?.trim())
              .map((key) => {
                const isEmail = key === 'email_subject';
                const meta = ASSET_META[key] || { label: key.replace(/_/g, ' '), icon: FileText };
                const Icon = meta.icon;
                const displayText = isEmail
                  ? `Subject: ${generatedContent.email_subject || ''}\n\n${generatedContent.email_body || ''}`
                  : generatedContent[key] || '';
                const isCopied = copiedKey === key;

                return (
                  <div
                    key={key}
                    className="rounded-xl border border-lw-dark-border bg-brand-navy p-4 flex flex-col gap-3"
                  >
                    {/* Card header */}
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-lw-rust shrink-0" />
                      <p className="text-xs font-bold uppercase tracking-wide text-zinc-300">
                        {isEmail ? 'Email' : meta.label}
                      </p>
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      {isEmail ? (
                        <div className="space-y-2">
                          <div className="rounded-md bg-brand-navy-soft border border-lw-dark-border px-3 py-2">
                            <p className="text-xs text-zinc-500 mb-0.5">Subject</p>
                            <p className="text-sm text-white">
                              {generatedContent.email_subject || '—'}
                            </p>
                          </div>
                          <div className="rounded-md bg-brand-navy-soft border border-lw-dark-border px-3 py-2">
                            <p className="text-xs text-zinc-500 mb-0.5">Body</p>
                            <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                              {generatedContent.email_body || '—'}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-zinc-300 whitespace-pre-line leading-relaxed">
                          {displayText || '—'}
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-1 border-t border-lw-dark-border">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCopy(key, displayText)}
                        className="border-lw-dark-border text-zinc-300 hover:bg-brand-navy-soft text-xs h-8"
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 mr-1.5 text-green-400" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 mr-1.5" />
                            Copy
                          </>
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleRegenerate}
                        disabled={isGenerating || remainingPackages <= 0}
                        className="border-lw-dark-border text-zinc-400 hover:bg-brand-navy-soft text-xs h-8"
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                        Regenerate
                      </Button>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Usage summary */}
          <div className="rounded-xl border border-lw-dark-border bg-brand-navy/50 px-4 py-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-lw-rust shrink-0" />
            <p className="text-sm text-zinc-400">
              <span className="font-semibold text-white">{remainingPackages}</span>
              {' '}content package{remainingPackages !== 1 ? 's' : ''} remaining this month
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Thumbnail helper — fetches a signed URL for the list-view thumbnail ──────

function PhotoThumbnail({ path }: { path: string }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/listing-studio/photo-urls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paths: [path] }),
    })
      .then((r) => r.json())
      .then((data) => {
        const url = data.urls?.[0]?.signedUrl;
        if (url) setSrc(url);
      })
      .catch(() => {});
  }, [path]);

  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-brand-navy-soft">
        <Camera className="h-8 w-8 text-zinc-600" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt=""
      className="w-full h-full object-cover"
    />
  );
}
