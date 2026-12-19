import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "L'Atelier IA — Créé par l'IA, jugé par l'humain.",
  description:
    "Vitrine 100 % transparente de jeux, livres, images, musiques et applis créés avec l'IA. Découvre les idées, écoute les démos, vote et donne un vrai retour humain aux créateurs.",
  metadataBase: new URL("https://latelieria.app"),
  openGraph: {
    title: "L'Atelier IA — Créé par l'IA, jugé par l'humain.",
    description:
      "Jeux, Livres, Images, Musique et Applis créés avec l'IA. Ici on met l'idée en avant et on donne des retours humains aux créateurs.",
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
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
