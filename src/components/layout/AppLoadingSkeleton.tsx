import { Background } from './Background'

export function AppLoadingSkeleton() {
  return (
    <>
      <Background />
      <div className="mx-3 my-3 min-h-[calc(100vh-1.5rem)] lg:mx-6 lg:my-6" aria-busy aria-label="Loading Graphite">
        <div className="glass-panel flex min-h-[calc(100vh-1.5rem)] flex-col overflow-hidden lg:min-h-[calc(100vh-3rem)] lg:flex-row">
          <aside className="hidden w-56 shrink-0 border-r border-lavender/15 p-4 lg:block">
            <div className="mb-6 h-8 w-28 animate-pulse rounded-lg bg-lavender/15" />
            <div className="flex flex-col gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-9 animate-pulse rounded-xl bg-lavender/12" style={{ opacity: 1 - i * 0.08 }} />
              ))}
            </div>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:p-6">
            <div className="h-10 w-full max-w-md animate-pulse rounded-2xl bg-lavender/12" />
            <div className="h-24 animate-pulse rounded-2xl bg-lavender/10" />
            <div className="flex gap-2">
              <div className="h-9 w-24 animate-pulse rounded-full bg-lavender/12" />
              <div className="h-9 w-28 animate-pulse rounded-full bg-lavender/12" />
            </div>
            <div className="mt-2 flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-[88px] animate-pulse rounded-2xl border border-lavender/10 bg-white/60" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}