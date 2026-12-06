/** MIA's mark: a navy rounded square with "MIA" in white and an orange underline. Built from ListWorx brand colors, no stock icon. */
export default function MiaAvatar({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 flex-col items-center justify-center rounded-lg bg-[#0A2237] ring-1 ring-white/15"
      style={{ width: size, height: size }}
    >
      <span className="font-extrabold leading-none tracking-wide text-white" style={{ fontFamily: 'var(--font-display)', fontSize: size * 0.34 }}>
        MIA
      </span>
      <span className="mt-[2px] rounded-full bg-[#F06000]" style={{ width: size * 0.46, height: Math.max(2, size * 0.07) }} />
    </span>
  );
}

/** The MIA wordmark for the chat header. */
export function MiaWordmark({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <MiaAvatar size={44} />
      <div>
        <h1 className="text-3xl font-extrabold leading-none tracking-tight text-white" style={{ fontFamily: 'var(--font-display)' }}>
          MIA
        </h1>
        <span aria-hidden="true" className="mt-1 block h-1 w-10 rounded-full bg-[#F06000]" />
        <p className="mt-1 text-sm font-semibold text-[#F06000]">{subtitle}</p>
      </div>
    </div>
  );
}

/** Small MIA mark for navigation menus (takes the same className prop as the menu icons). */
export function MiaNavIcon({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex items-center justify-center ${className || ''}`}>
      <MiaAvatar size={20} />
    </span>
  );
}
