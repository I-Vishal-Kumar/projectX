import {
  Inter,
  Poppins,
  Gloria_Hallelujah,
  JetBrains_Mono,
} from "next/font/google"
import type { Metadata } from "next"

import "@workspace/ui/globals.css"
import { Providers } from "@/components/providers"

export const metadata: Metadata = {
  title: "Project X - Collaborative Code Review & Developer Ranking",
  description: "Get instant peer reviews, earn points, climb leaderboards, and showcase your skills to employers.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
}

// Primary body font - Inter (clean, modern, highly readable)
const fontSans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

// Heading font - Poppins (friendly, modern, great for UI)
const fontHeading = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-heading",
  display: "swap",
})

// Fun handwritten font - Gloria Hallelujah (for badges, highlights, fun elements)
const fontHandwritten = Gloria_Hallelujah({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-handwritten",
  display: "swap",
})

// Code font - JetBrains Mono (excellent for code readability)
const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${fontSans.variable} ${fontHeading.variable} ${fontHandwritten.variable} ${fontMono.variable} font-sans antialiased overflow-x-hidden`}
      >
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
