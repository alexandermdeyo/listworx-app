'use client';

import { useEffect, useState } from 'react';
import {
  Youtube, Instagram, Facebook, Link as LinkIcon, Upload,
  ExternalLink, Play,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navigation from '@/components/Navigation';
import Link from 'next/link';
import { Reveal } from '@/components/motion';
import HeroPhoto from '@/components/brand/HeroPhoto';
import Brushstroke from '@/components/brand/Brushstroke';
import { LIB } from '@/lib/brand/photos';
import IroncladBadge from '@/components/site/IroncladBadge';

interface MediaItem {
  id: string;
  title: string;
  platform: string;
  url: string;
  thumbnail_url: string | null;
  description: string | null;
  is_featured: boolean;
  display_order: number;
}

const PLATFORM_META: Record<string, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  youtube:   { label: 'YouTube',      icon: Youtube,   color: 'text-red-600',    bg: 'bg-red-50 border-red-200' },
  instagram: { label: 'Instagram',    icon: Instagram, color: 'text-pink-600',   bg: 'bg-pink-50 border-pink-200' },
  facebook:  { label: 'Facebook',     icon: Facebook,  color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-200' },
  upload:    { label: 'Media File',   icon: Upload,    color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  link:      { label: 'Link',         icon: LinkIcon,  color: 'text-slate-600',  bg: 'bg-slate-50 border-slate-200' },
  other:     { label: 'Link',         icon: LinkIcon,  color: 'text-slate-600',  bg: 'bg-slate-50 border-slate-200' },
};

function getYouTubeThumbnail(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  if (match) return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
  return null;
}

function resolvedThumbnail(item: MediaItem): string | null {
  if (item.thumbnail_url) return item.thumbnail_url;
  if (item.platform === 'youtube') return getYouTubeThumbnail(item.url);
  return null;
}

function PlatformBadge({ platform }: { platform: string }) {
  const meta = PLATFORM_META[platform] ?? PLATFORM_META.other;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${meta.bg} ${meta.color}`}>
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}

function MediaCard({ item }: { item: MediaItem }) {
  const thumb = resolvedThumbnail(item);
  const meta = PLATFORM_META[item.platform] ?? PLATFORM_META.other;
  const Icon = meta.icon;

  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`lw-hover-lift block rounded-2xl border bg-white overflow-hidden hover:border-zinc-300 transition-all group shadow-sm ${item.is_featured ? 'ring-1 ring-mkt-navy/30 border-zinc-200' : 'border-zinc-200'}`}
    >
      {/* Media area */}
      <div className="relative">
        {thumb ? (
          <div className="relative aspect-video bg-zinc-100 overflow-hidden">
            <img
              src={thumb}
              alt={item.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {item.platform === 'youtube' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/20 transition-colors">
                <div className="w-14 h-14 rounded-full bg-white/95 flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                  <Play className="h-6 w-6 text-red-600 ml-0.5" />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="aspect-video bg-zinc-100 flex items-center justify-center group-hover:bg-zinc-200 transition-colors">
            <Icon className={`h-14 w-14 ${meta.color} opacity-40 group-hover:opacity-60 transition-opacity`} />
          </div>
        )}

        {item.is_featured && (
          <div className="absolute top-3 left-3">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/90 text-mkt-ink border border-zinc-200 backdrop-blur-sm">
              Featured
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-sm font-semibold text-mkt-ink leading-snug line-clamp-2 flex-1">{item.title}</h3>
          <PlatformBadge platform={item.platform} />
        </div>
        {item.description && (
          <p className="text-xs text-mkt-ink/60 leading-relaxed mt-1.5 line-clamp-2">{item.description}</p>
        )}
        <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-mkt-ink/70 group-hover:text-lw-rust transition-colors">
          <ExternalLink className="h-3.5 w-3.5" />
          Open on {meta.label}
        </span>
      </div>
    </a>
  );
}

const FILTER_OPTIONS = [
  { value: 'all', label: 'All Media' },
  { value: 'youtube', label: 'Videos' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' },
];

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetch('/api/media')
      .then(r => r.json())
      .then(data => { setItems(Array.isArray(data) ? data : []); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const featured = items.filter(i => i.is_featured);
  const filtered = filter === 'all' ? items : items.filter(i => i.platform === filter);

  return (
    <div className="min-h-screen bg-white text-mkt-ink mkt-scope">
      <Navigation variant="light" />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-brand-navy py-12 text-white md:py-16">
        <HeroPhoto src={LIB.videoCrew.src} position="60% 40%" />
        <Brushstroke variant="corner" className="pointer-events-none absolute left-0 top-0 z-10 w-[110px] md:w-[180px]" />
        <div className="container relative z-20 mx-auto px-4">
          <Reveal immediate delay={0} as="div" className="max-w-2xl">
            <IroncladBadge variant="standards" href="/ironclad" className="mb-4 h-20" />
            <p className="text-xs font-semibold uppercase tracking-widest text-lw-rust mb-4">ListWorx Media</p>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-5 leading-tight">
              Videos & Content
            </h1>
            <p className="text-white/85 text-lg leading-relaxed max-w-xl">
              Watch how ListWorx works, see what our partners are up to, and get insights into the IronClad Standards network.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Featured */}
      {!loading && featured.length > 0 && (
        <section className="py-14 md:py-20 border-b border-zinc-200">
          <div className="container mx-auto px-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-mkt-ink/60 mb-6">Featured</p>
            <div className={`grid gap-6 ${featured.length === 1 ? 'max-w-2xl' : featured.length === 2 ? 'sm:grid-cols-2 max-w-4xl' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
              {featured.map((item, index) => (
                <Reveal key={item.id} delay={index * 70}>
                  <MediaCard item={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Media */}
      <section className="py-14 md:py-20">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-mkt-ink/60">
              {filter === 'all' ? 'All Media' : FILTER_OPTIONS.find(f => f.value === filter)?.label}
              {!loading && <span className="text-mkt-ink/40 ml-2">({filtered.length})</span>}
            </p>
            <div className="flex gap-2 flex-wrap">
              {FILTER_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setFilter(opt.value)}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all ${
                    filter === opt.value
                      ? 'bg-lw-rust text-white border-lw-rust'
                      : 'border-zinc-300 text-mkt-ink/70 hover:border-zinc-400 hover:text-mkt-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="rounded-2xl border border-zinc-200 bg-white overflow-hidden animate-pulse">
                  <div className="aspect-video bg-zinc-100" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-zinc-200 rounded w-3/4" />
                    <div className="h-3 bg-zinc-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24">
              <div className="w-16 h-16 rounded-full bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                <Youtube className="h-7 w-7 text-mkt-ink/40" />
              </div>
              <p className="text-mkt-ink/70 text-base mb-1">No media here yet</p>
              <p className="text-mkt-ink/60 text-sm">Check back soon for videos and content from ListWorx.</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, index) => (
                <Reveal key={item.id} delay={index * 70}>
                  <MediaCard item={item} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <Reveal as="section" className="bg-mkt-navy py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Ready to join the network?</h2>
          <p className="text-white/70 text-sm mb-6 max-w-md mx-auto">
            Partner with ListWorx as a vetted contractor or submit a request as a realtor.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link href="/apply">
              <Button className="bg-lw-rust hover:bg-lw-rust-hover text-white px-6">Apply as Contractor</Button>
            </Link>
            <Link href="/request">
              <Button variant="outlineOrange" className="px-6">Request a Contractor</Button>
            </Link>
          </div>
        </div>
      </Reveal>
    </div>
  );
}
