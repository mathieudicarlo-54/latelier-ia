import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL, serializeJsonLd } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: "L'Atelier IA — L'idée est humaine. L'IA lui donne vie.",
  description:
    "Vitrine 100 % transparente de jeux vidéo, livres, images, musiques, applications, vidéos, créations 3D et jeux de société conçus avec l'IA. Découvre les idées et donne un vrai retour humain aux créateurs.",
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "L'Atelier IA — L'idée est humaine. L'IA lui donne vie.",
    description:
      "8 catégories de créations IA en toute transparence, notation multi-critères et vrais retours humains.",
    url: SITE_URL,
    siteName: "L'Atelier IA",
    locale: "fr_FR",
    type: "website",
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "L'Atelier IA",
  url: SITE_URL,
  inLanguage: "fr-FR",
  slogan: "L'idée est humaine. L'IA lui donne vie.",
  description:
    "Vitrine francophone 100 % transparente dédiée aux créations imaginées par des humains et réalisées avec l'intelligence artificielle : jeux vidéo, livres, images, musiques, applications, vidéos, créations 3D et jeux de société.",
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
        <Analytics />
      </body>
    </html>
  );
}
