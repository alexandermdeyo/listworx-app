'use client';

/** Jumps to the booking form with this package already chosen. */
export default function BookLink({ pkg, children, className = '' }: { pkg: string; children: React.ReactNode; className?: string }) {
  return (
    <a href="#book" onClick={() => window.dispatchEvent(new CustomEvent('kc-package', { detail: pkg }))} className={className} aria-label={`${typeof children === 'string' ? children : 'Book'}: ${pkg}`}>
      {children}
    </a>
  );
}
