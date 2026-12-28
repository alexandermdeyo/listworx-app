import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import '@fontsource/cormorant-garamond/500.css';
import { KEVIN_LOGO_LIGHT, KEVIN_PATH, PHOTOS } from '@/lib/partners/kevin-craig';

/** Homepage spotlight for the featured media partner. Links to his ListWorx page, never to his own site. */
export default function FeaturedMediaPartner() {
  return (
    <section className="relative isolate overflow-hidden bg-[#1c1a14] text-[#f3eee6]">
      <img src={PHOTOS.dusk.src} alt={PHOTOS.dusk.alt} loading="lazy" className="h-[300px] w-full object-cover md:absolute md:inset-0 md:-z-10 md:h-full md:object-[50%_60%]" />
      <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-[#1c1a14] from-[18%] via-[#1c1a14]/80 via-[45%] to-transparent md:block" />
      <div className="container mx-auto px-4 py-10 md:py-24">
        <div className="max-w-[560px]">
          <p className="text-base font-medium">Featured Media Partner</p>
          <img src={KEVIN_LOGO_LIGHT} alt="Oakridge Visuals" className="mt-4 h-12 w-auto md:h-14" />
          <h2 className="mt-7 text-[42px] leading-[1.02] md:text-[62px]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 500 }}>
            You built something beautiful. Let people see it.
          </h2>
          <p className="mt-5 text-lg">
            Kevin Craig films and photographs some of the finest homes around Nashville. Now ListWorx contractors and realtors can book him for their own work.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={KEVIN_PATH} className="inline-flex min-h-[50px] items-center gap-2 rounded-md bg-[#f3eee6] px-6 py-3 font-semibold text-[#22201a] hover:bg-white">
              See Kevin&apos;s work <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/apply" className="inline-flex min-h-[50px] items-center rounded-md border border-[#f3eee6]/70 px-6 py-3 font-semibold hover:bg-white/10">
              Join ListWorx free
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
