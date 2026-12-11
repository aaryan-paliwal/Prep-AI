import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { AmbientBackground } from "@/components/ambient-background"

export const metadata: Metadata = {
  title: "Prep AI",
  description: "AI-powered resume analysis, mock interviews, and real-time answer evaluation.",
  icons: {
    icon: [{ url: "/logo-circle.png?v=3", type: "image/png" }],
    shortcut: [{ url: "/logo-circle.png?v=3", type: "image/png" }],
    apple: [{ url: "/logo-circle.png?v=3", type: "image/png" }],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
      <body className="font-sans bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <Suspense fallback={<div>Loading...</div>}>
            <AmbientBackground />
            <div className="relative z-10 min-h-screen">{children}</div>
            <Analytics />
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  )
}
