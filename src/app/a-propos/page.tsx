import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronRight,
  HelpCircle,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
} from "lucide-react";
import { SITE_URL, serializeJsonLd } from "@/lib/site";
import { CATEGORIES } from "@/lib/types";

export const metadata: Metadata = {
  title: "Publier sa création & FAQ — L'Atelier IA",
  description:
    "Découvre le concept de L'Atelier IA, la transparence 100 % IA assumée, comment publier gratuitement ta création et toutes les réponses à tes questions.",
  alternates: {
    canonical: "/a-propos",
  },
  openGraph: {
    title: "Publier sa création & FAQ — L'Atelier IA",
    description:
      "L'idée est humaine. L'IA lui donne vie. Tout savoir pour publier gratuitement tes créations IA et recevoir de vrais retours humains.",
    url: `${SITE_URL}/a-propos`,
    type: "website",
  },
};

const STEPS = [
  {
    number: "01",
    icon: UserPlus,
    title: "Crée ton compte gratuitement",
    text: "Inscris-toi en quelques secondes avec ton e-mail et ton nom de créateur pour gérer tes fiches à tout moment.",
  },
  {
    number: "02",
    icon: PlusCircle,
    title: "Propose ta création en toute transparence",
    text: "Ajoute un titre, un pitch, tes visuels (image, vidéo ou audio), les outils IA utilisés et ta carte d'identité de transparence.",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "Validation humaine tout public",
    text: "Chaque nouvelle création — ainsi que chaque modification — est relue avant mise en ligne pour garantir un espace bienveillant et adapté à tous.",
  },
  {
    number: "04",
    icon: Trophy,
    title: "Reçois des votes et de vrais retours",
    text: "Les visiteurs votent sur 5 critères + « Je veux voir la suite », commentent ton projet et font évoluer le classement en direct.",
  },
];

const FAQ_ITEMS = [
  {
    question: "Est-ce gratuit de publier sur L'Atelier IA ?",
    answer:
      "Oui, la création de compte et la publication de créations sur L'Atelier IA sont entièrement gratuites. Tu peux partager des projets gratuits comme des créations payantes (par exemple un jeu sur itch.io ou un livre).",
  },
  {
    question: "Est-ce que je garde mes droits sur mes créations ?",
    answer:
      "Oui, totalement. L'Atelier IA est une vitrine de découverte : tu restes responsable et propriétaire de ton projet, de tes liens externes et des médias que tu choisis de présenter.",
  },
  {
    question: "Pourquoi une carte d'identité de transparence ?",
    answer:
      "Ici, personne n'a besoin de cacher l'usage de l'intelligence artificielle. La carte d'identité précise clairement la part humaine (idée, direction artistique, tests) et la part réalisée avec l'IA (code, graphismes, audio, outils utilisés).",
  },
  {
    question: "Quelle est la charte de modération du site ?",
    answer:
      "L'Atelier IA est un espace strictement tout public : aucune grossièreté, aucun contenu sexuel, violent, haineux ou illégal n'est accepté. Les créations sont validées manuellement avant publication et les commentaires hors charte sont bloqués automatiquement.",
  },
  {
    question: "Puis-je modifier ou supprimer ma création après publication ?",
    answer:
      "Oui. Depuis ta fiche ou ton espace, tu peux modifier ou supprimer tes propres créations à tout moment. Pour préserver la charte tout public, toute modification repasse automatiquement par une rapide revalidation avant retour en ligne.",
  },
  {
    question: "Comment fonctionnent les votes et le classement automatique ?",
    answer:
      "Chaque visiteur peut voter librement (cocher ou décocher) sur 5 critères — Originalité, Réalisation, Coup de cœur, Potentiel, Technique — ainsi que sur le bouton « Je veux voir la suite ». Le classement additionne l'ensemble de ces votes et attribue les médailles #1, #2 et #3 en temps réel.",
  },
  {
    question: "Quels outils IA et types de projets sont acceptés ?",
    answer:
      "Tous les outils IA sont les bienvenus (ChatGPT, Claude, Gemini, Grok, Midjourney, Suno, Runway, générateurs 3D, etc.) dans nos 8 catégories : Jeux vidéo, Livres, Images, Musiques, Applications, Vidéos, Créations 3D et Jeux de société.",
  },
];

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Accueil",
            item: `${SITE_URL}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Publier sa création & FAQ",
            item: `${SITE_URL}/a-propos`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#070812] text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070812]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Retour à L&apos;Atelier IA</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:brightness-110"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Proposer ma création</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 py-8 sm:px-6 sm:py-12">
        {/* Breadcrumb */}
        <nav
          aria-label="Fil d'Ariane"
          className="flex items-center gap-1.5 text-xs text-slate-400"
        >
          <Link href="/" className="transition hover:text-white">
            Accueil
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="font-semibold text-slate-200">
            Publier &amp; FAQ
          </span>
        </nav>

        {/* Concept Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-violet-500/25 bg-gradient-to-br from-violet-950/50 via-slate-900/90 to-cyan-950/40 p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <BadgeCheck className="h-3.5 w-3.5" />
            <span>100 % IA assumé · 100 % tout public</span>
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            L&apos;idée est humaine.{" "}
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              L&apos;IA lui donne vie.
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            L&apos;Atelier IA est une vitrine francophone dédiée aux créateurs qui
            imaginent des jeux vidéo, des livres, des musiques, des applications,
            des vidéos, des modèles 3D ou des jeux de société avec l&apos;aide de
            l&apos;intelligence artificielle. Ici, on assume les outils utilisés et
            on met l&apos;accent sur l&apos;essentiel : l&apos;idée, la créativité et
            de vrais retours humains.
          </p>
        </section>

        {/* Transparence */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              La carte d&apos;identité de transparence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Chaque création publiée affiche clairement qui a imaginé le concept,
              quels outils IA ont contribué à la programmation, aux graphismes ou
              au son, comment les tests ont été menés et si le projet est gratuit
              ou payant.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-white">
              De vrais retours pour progresser
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Plutôt qu&apos;une note anonyme, la communauté évalue chaque création
              sur 5 critères précis (Originalité, Réalisation, Coup de cœur,
              Potentiel, Technique), clique sur « Je veux voir la suite » et laisse
              des commentaires constructifs.
            </p>
          </div>
        </section>

        {/* Comment publier */}
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-bold text-white">
            Comment publier sa création en 4 étapes
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-white/10 bg-slate-900/75 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold tracking-widest text-violet-400">
                      ÉTAPE {step.number}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    {step.text}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-violet-400" />
            <h2 className="font-display text-2xl font-bold text-white">
              Questions fréquentes (FAQ)
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-white/10 bg-slate-900/70 p-5 open:border-violet-400/35"
              >
                <summary className="cursor-pointer list-none font-display text-base font-bold text-white transition group-hover:text-violet-300">
                  {item.question}
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Liens catégories */}
        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <h2 className="font-display text-lg font-bold text-white">
            Les 8 catégories de L&apos;Atelier IA
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/categorie/${cat.id}`}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-slate-900/70 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:border-violet-400/40 hover:text-white"
              >
                <span
                  style={{ backgroundColor: cat.color }}
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                />
                <span>{cat.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
