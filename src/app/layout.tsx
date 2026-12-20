import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const metadata: Metadata = {
  title: "L'Atelier IA — L'idée est humaine. L'IA lui donne vie.",
  description:
    "Vitrine 100 % transparente de jeux vidéo, livres, images, musiques, applications, vidéos, créations 3D et jeux de société conçus avec l'IA. Découvre les idées et donne un vrai retour humain aux créateurs.",
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  openGraph: {
    title: "L'Atelier IA — L'idée est humaine. L'IA lui donne vie.",
    description:
      "8 catégories de créations IA en toute transparence, notation multi-critères et vrais retours humains.",
    siteName: "L'Atelier IA",
    locale: "fr_FR",
    type: "website",
  },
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
      </head>
      <body className="min-h-screen antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
