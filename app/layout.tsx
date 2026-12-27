import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { appId, appName, listing, storeLink } from "@/lib/appStore";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./academy.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://soccer-board-landing.vercel.app"),
  title: "Soccer Board — AI Tactical Whiteboard for Coaches",
  description:
    "A tactical board for soccer coaches with an AI coach that runs on your iPhone. Build lineups, draw plays, and try the free board in your browser.",
  // Safari on iPhone offers the app at the top of every page.
  itunes: { appId },
  keywords: [
    "soccer tactics",
    "football coaching",
    "tactical board",
    "formations",
    "coach app",
    "AI coach",
    "soccer whiteboard",
    "football tactics",
    "team management",
    "iOS soccer app",
    "free tactical board",
    "3D tactical board",
    "animated soccer plays",
  ],
  authors: [{ name: "Nextechia" }],
  creator: "Nextechia",
  publisher: "Nextechia",
  openGraph: {
    title: "Soccer Board — AI Tactical Whiteboard for Coaches",
    description:
      "A tactical board for soccer coaches with an AI coach that runs on your iPhone. Try the free board in your browser.",
    url: "https://soccer-board-landing.vercel.app",
    siteName: "Soccer Board",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "A cross about to be headed in on the 3D pitch of Soccer Board, at night",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Soccer Board — AI Tactical Whiteboard for Coaches",
    description:
      "A tactical board for soccer coaches with an AI coach that runs on your iPhone. Try the free board in your browser.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://soccer-board-landing.vercel.app",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: appName,
  description:
    "Tactical whiteboard for soccer coaches with an on-device AI coach. Build lineups, draw plays, save setups.",
  operatingSystem: `iOS ${listing.minimumOS} or later`,
  applicationCategory: "SportsApplication",
  installUrl: storeLink(),
  author: {
    "@type": "Organization",
    name: "Nextechia",
  },
  inLanguage: ["en", "es", "fr", "zh", "ar"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <meta name="theme-color" content="#0A0A0A" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="bg-surface text-white antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
