import type { Metadata } from "next"
import type React from "react"
import Script from "next/script"
import "./globals.css"

export const metadata: Metadata = {
  title: "A Birthday Surprise for Godwin Hephzibah · God’s Zeal",
  description: "A little birthday surprise from God's Zeal / Godszealtech for Godwin Hephzibah.",
  keywords: ["Godwin Hephzibah Tech", "Godszeal", "God's Zeal", "Godszealtech", "Gzhub", "MovieBox API", "MovieBox proxy"],
  authors: [{ name: "Godwin Hephzibah Tech" }],
  creator: "Godwin Hephzibah Tech",
  publisher: "Godwin Hephzibah Tech",
  openGraph: {
    title: "Godwin Hephzibah Tech · GZMovieBox API",
    description: "MovieBox API and dedicated media proxy by God's Zeal, Godszealtech, and Gzhub.",
    type: "website",
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<Script src="https://giftlaunch-hpbuchej.manus.space/gz-birthday-widget.js" data-gz-name="Godwin Hephzibah" data-gz-brand="God’s Zeal / Godszealtech" data-gz-gift-url="https://gift.gzhub.web.id" data-gz-portfolio-url="https://gzportfolio.vercel.app" data-gz-birthday-month="9" data-gz-birthday-day="25" /></body></html>
}
