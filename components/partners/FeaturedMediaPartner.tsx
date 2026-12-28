import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import '@fontsource/cormorant-garamond/500.css';
import { KEVIN_LOGO_LIGHT, KEVIN_PATH, PHOTOS } from '@/lib/partners/kevin-craig';

/** Homepage spotlight for the featured media partner. Links to his ListWorx page, never to his own site. */
export default function FeaturedMediaPartner() {
  return (
    <section className="bg-[#1c1a14] text-[#f3eee6]">
      <div className="container mx-auto grid items-center gap-8 px-4 py-10 md:py-16 lg:grid-cols-[1fr_1.35fr] lg:gap-12">
        <img src={PHOTOS.front.src} alt={PHOTOS.front.alt} loading="lazy" width={1360} height={860} className="h-auto w-full rounded-md lg:order-2" />
        <div>
          <p className="text-base font-medium">Featured Media Partner</p>
          <img src={KEVIN_LOGO_LIGHT} alt="Oakridge Visuals" className="mt-4 h-12 w-auto md:h-14" />
          <h2 className="mt-7 text-[42px] leading-[1.02] md:text-[54px]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 500, textWrap: 'balance' as any }}>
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
