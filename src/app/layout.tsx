import AudienceTracker from "@/components/AudienceTracker";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL, serializeJsonLd } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: "SONGEVIA — L'idée est humaine. L'IA lui donne vie.",
  description:
    "Vous l'avez imaginé. L'IA vous a aidé à le créer. SONGEVIA vous permet de le partager. Vitrine 100 % transparente de jeux vidéo, livres, images, musiques, applications, vidéos, créations 3D et jeux de société.",
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: "/brand/songevia-favicon.svg", type: "image/svg+xml" },
      { url: "/brand/songevia-favicon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/brand/songevia-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/brand/songevia-app-icon-square.png", sizes: "1024x1024", type: "image/png" },
    ],
  },
  openGraph: {
    title: "SONGEVIA — L'idée est humaine. L'IA lui donne vie.",
    description:
      "Vous l'avez imaginé. L'IA vous a aidé à le créer. SONGEVIA vous permet de le partager.",
    url: SITE_URL,
    siteName: "SONGEVIA",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/brand/songevia-og.png",
        width: 1200,
        height: 630,
        alt: "SONGEVIA — L'idée est humaine. L'IA lui donne vie.",
      },
    ],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "SONGEVIA",
  url: SITE_URL,
  inLanguage: "fr-FR",
  slogan: "L'idée est humaine. L'IA lui donne vie.",
  description:
    "Vous l'avez imaginé. L'IA vous a aidé à le créer. SONGEVIA vous permet de le partager. Vitrine francophone 100 % transparente dédiée aux créations réalisées avec l'intelligence artificielle.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd) }}
        />
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <AudienceTracker />
        <Analytics />
      </body>
    </html>
  );
}
