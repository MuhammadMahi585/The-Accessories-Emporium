'use client'

export default function PremiumLoader({
  eyebrow = 'Preparing Your Experience',
  title = 'AE Online',
  message = 'Loading your storefront, account details, and latest activity.',
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--surface-2)] px-6 py-10">
      <div className="pointer-events-none absolute inset-0">
      </div>

      <div className="surface-card relative w-full max-w-3xl overflow-hidden rounded-lg px-8 py-12 text-center sm:px-12">

        <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full border border-[var(--ink)]/70" />
          <div className="absolute inset-[10px] rounded-full border border-neutral-300/80" />
          <div className="absolute inset-[22px] rounded-full border-4 border-[var(--brand)] border-t-transparent animate-spin" />
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[var(--ink)] text-lg font-extrabold text-white">
            AE
          </div>
        </div>

        <p className="mt-8 text-[0.72rem] font-semibold text-neutral-500">
          {eyebrow}
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-neutral-900 sm:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm text-neutral-600 sm:text-base">
          {message}
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[var(--line)] bg-white/70 px-4 py-4">
            <p className="text-xs text-neutral-500">Storefront</p>
            <p className="mt-2 text-sm font-semibold text-neutral-900">Preparing visuals</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white/70 px-4 py-4">
            <p className="text-xs text-neutral-500">Account</p>
            <p className="mt-2 text-sm font-semibold text-neutral-900">Checking session</p>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-white/70 px-4 py-4">
            <p className="text-xs text-neutral-500">Experience</p>
            <p className="mt-2 text-sm font-semibold text-neutral-900">Applying theme</p>
          </div>
        </div>
      </div>
    </div>
  )
}
