"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { Check, Info, TriangleAlert, X, Loader2 } from "lucide-react"

/** Coloured disc behind each toast icon, so the outcome reads before the text does. */
const Disc = ({ className, children }: { className: string; children: React.ReactNode }) => (
  <span className={`grid size-8 place-items-center rounded-full ${className}`}>{children}</span>
)

/**
 * App notifications: a card dropping in at the top, like a phone notification,
 * instead of a faint strip in the corner.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      position="top-center"
      offset={20}
      mobileOffset={12}
      gap={10}
      duration={4500}
      icons={{
        success: (
          <Disc className="bg-brand text-brand-foreground">
            <Check className="size-4" strokeWidth={3} />
          </Disc>
        ),
        info: (
          <Disc className="bg-cyan-accent/20 text-navy-deep">
            <Info className="size-4" />
          </Disc>
        ),
        warning: (
          <Disc className="bg-amber-100 text-amber-700">
            <TriangleAlert className="size-4" />
          </Disc>
        ),
        error: (
          <Disc className="bg-destructive/15 text-destructive">
            <X className="size-4" strokeWidth={3} />
          </Disc>
        ),
        loading: (
          <Disc className="bg-secondary text-navy-deep">
            <Loader2 className="size-4 animate-spin" />
          </Disc>
        ),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-2xl border border-border bg-white/95 px-4 py-3.5 shadow-[0_18px_40px_-12px_rgba(5,11,26,0.35)] backdrop-blur-xl sm:w-[380px]",
          icon: "shrink-0 !m-0 !size-8",
          content: "min-w-0 flex-1",
          title: "text-[14.5px] font-semibold leading-snug text-navy-deep",
          description: "mt-0.5 text-[13px] leading-snug text-fg-muted",
          actionButton:
            "shrink-0 rounded-lg bg-navy-deep px-3 py-1.5 text-[12.5px] font-semibold text-white",
          success: "border-l-4 border-l-brand",
          error: "border-l-4 border-l-destructive",
          warning: "border-l-4 border-l-amber-400",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
