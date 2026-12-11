"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { loadInterviewState, saveInterviewState } from "@/lib/storage"

export function WelcomeBackModal() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const state = loadInterviewState("")
    setOpen(!!state && state.step === "in-progress")
  }, [])

  const onResume = () => setOpen(false)
  const onRestart = () => {
    saveInterviewState(null)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-2 flex items-center gap-2">
            <div className="flex size-7 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-white shadow-sm">
              <img src="/logo.jpg" alt="PrepAI" className="size-full object-cover" />
            </div>
            <span className="text-sm font-semibold tracking-tight">PrepAI.</span>
          </div>
          <DialogTitle>Welcome <span className="text-sky-500">back</span></DialogTitle>
          <DialogDescription>
            You have an interview in progress. Would you like to resume or start over?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={onRestart}>
            Start over
          </Button>
          <Button className="bg-[color:var(--primary)] text-[color:var(--primary-foreground)]" onClick={onResume}>
            Resume
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
