"use client"
import { CandidateTable } from "@/components/dashboard/candidate-table"
import { useInView } from "@/hooks/use-in-view"
import { ScrollProgress } from "@/components/ui/scroll-progress"
import { BrandHeader } from "@/components/brand-header"

export default function DashboardPage() {
  // both refs are strongly typed now
  const heroRef = useInView<HTMLElement>()
  const listRef = useInView<HTMLElement>()

  return (
    <main className="min-h-dvh pt-16">
      <ScrollProgress />
      <BrandHeader />

      <section ref={heroRef} className="section px-4 py-10 md:py-16">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-semibold text-balance">
            Interviewer <span className="text-sky-500">Dashboard</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            Review and compare candidate performance.
          </p>
        </div>
      </section>

      <section ref={listRef} className="section px-4 pb-16">
        <div className="max-w-6xl mx-auto">
          <CandidateTable />
        </div>
      </section>
    </main>
  )
}
