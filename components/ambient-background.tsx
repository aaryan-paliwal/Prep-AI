"use client"

export function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle Grid */}
      <div className="absolute inset-0 opacity-[0.65] [background-image:linear-gradient(to_right,rgba(15,23,42,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.045)_1px,transparent_1px)] [background-size:64px_64px] dark:opacity-[0.4] dark:[background-image:linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)]" />

      {/* Noise texture */}
      <div className="noise absolute inset-0 opacity-40 dark:opacity-60" />

      {/* Violet top-left aurora */}
      <div className="absolute -left-24 -top-24 size-[520px] rounded-full bg-violet-500/20 blur-[120px] dark:bg-violet-700/20" />

      {/* Skyteal top-right aurora */}
      <div className="absolute -right-24 top-[10%] size-[480px] rounded-full bg-sky-400/20 blur-[120px] dark:bg-sky-500/15" />

      {/* Fuchsia bottom-center glow */}
      <div className="absolute -bottom-32 left-[22%] size-[500px] rounded-full bg-fuchsia-400/15 blur-[130px] dark:bg-fuchsia-600/15" />

      {/* Skyteal bottom-right orb */}
      <div className="absolute bottom-[10%] right-[8%] size-72 rounded-full bg-sky-500/15 blur-[100px] dark:bg-sky-400/10" />
    </div>
  )
}
