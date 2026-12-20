import type { CommentItem, CreatorProfile, Project, ReportItem } from "./types";

export const SEED_CREATORS: Record<string, CreatorProfile> = {
  stralyko: {
    slug: "stralyko",
    name: "STRALYKO",
    bio: "Duo père-fils passionné de création numérique. Ensemble, nous imaginons des jeux vidéo, des univers fantastiques et des expériences originales grâce à l'intelligence artificielle.",
  },
};

// Mode démo locale uniquement (jamais réinjecté lorsque Supabase est configuré).
// Tous les compteurs démarrent honnêtement à 0 et les commentaires démarrent vides.
export const SEED_PROJECTS: Project[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    slug: "projet-ferraille",
    title: "Projet Ferraille v0.7.10",
    category: "jeux-video",
    pitch:
      "Un monde ouvert en 3D entre désert, ville et fête foraine complète avec un petit train sur rails et 4 gares jouables.",
    description:
      "Créé en duo père-fils avec l'aide de l'IA : explore un grand territoire en voiture ou à pied, récupère de la ferraille, découvre la fête foraine illuminée (Grande Roue, Bateau Pirate, chapiteau de cirque, mini-jeux à tickets) et monte à bord du petit train qui fait toute la boucle sur 4 gares.",
    ai_tools: ["Grok", "Three.js", "WebGL", "HTML5"],
    creator_name: "STRALYKO",
    creator_slug: "stralyko",
    identity: {
      concept: "Imaginé par un duo père-fils",
      production: "Générée avec l'IA (pilotage humain)",
      graphics: "Générés avec l'IA (Three.js / WebGL)",
      art_direction: "Humaine",
      testing: "Humains (en famille à la manette)",
      pricing: "Gratuit",
    },
    cover_url: "/demos/ferraille-train.png",
    cover_variant: "ferraille",
    audio_url: null,
    project_url: "",
    featured: true,
    status: "approved",
    votes_originality: 0,
    votes_execution: 0,
    votes_favorite: 0,
    votes_potential: 0,
    votes_technical: 0,
    want_more_count: 0,
    created_at: "2026-12-19T18:00:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    slug: "creation-musicale-ia",
    title: "Création musicale IA (3 min)",
    category: "musiques",
    pitch:
      "Un morceau original de 3 minutes généré par IA, directement écoutable en un clic pour recueillir vos avis.",
    description:
      "Premier morceau publié sur L'Atelier IA ! Lance la lecture directement depuis la carte ou cette fiche pour écouter l'ambiance complète, puis partage en commentaire ce que t'évoquent le rythme et la mélodie.",
    ai_tools: ["IA Audio", "Mastering IA"],
    creator_name: "STRALYKO",
    creator_slug: "stralyko",
    identity: {
      concept: "Direction & intention humaines",
      production: "Générée avec l'IA",
      graphics: "Visuel généré par code",
      art_direction: "Humaine",
      testing: "Écoute & sélection humaines",
      pricing: "Gratuit",
    },
    cover_url: null,
    cover_variant: "music-stralyko",
    audio_url: "/demos/morceau-stralyko.mp3",
    project_url: "",
    featured: true,
    status: "approved",
    votes_originality: 0,
    votes_execution: 0,
    votes_favorite: 0,
    votes_potential: 0,
    votes_technical: 0,
    want_more_count: 0,
    created_at: "2026-12-19T22:40:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    slug: "lumo-les-ames-egarees",
    title: "Lumo — Les Âmes égarées",
    category: "jeux-video",
    pitch:
      "Un jeu d'aventure tout doux façon pâte à modeler, imaginé en duo père-fils : héros, pouvoirs et créatures fantastiques.",
    description:
      "Né d'une imagination débordante et concrétisé grâce à l'IA : chaque personnage, attaque et décor suit une direction artistique « jouet en argile » colorée et bienveillante, jouable à la manette en famille.",
    ai_tools: ["Grok", "Génération 2D/3D IA", "WebGL"],
    creator_name: "STRALYKO",
    creator_slug: "stralyko",
    identity: {
      concept: "Imaginé en duo père-fils (STRALYKO)",
      production: "Générée avec l'IA",
      graphics: "Générés avec l'IA (style pâte à modeler)",
      art_direction: "Humaine",
      testing: "Humains (en famille à la manette)",
      pricing: "Gratuit",
    },
    cover_url: null,
    cover_variant: "lumo",
    audio_url: null,
    project_url: "",
    featured: true,
    status: "approved",
    votes_originality: 0,
    votes_execution: 0,
    votes_favorite: 0,
    votes_potential: 0,
    votes_technical: 0,
    want_more_count: 0,
    created_at: "2026-12-14T14:30:00Z",
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    slug: "boum-ville-3d",
    title: "BOUM VILLE 3D",
    category: "jeux-video",
    pitch:
      "Un bac à sable 3D nerveux où l'on construit, explore et déclenche des réactions en chaîne explosives en toute liberté.",
    description:
      "Un terrain de jeu 3D pensé pour le plaisir immédiat à la manette : physique fun, destructions spectaculaires et sessions rapides entre amis ou en famille.",
    ai_tools: ["Grok", "Three.js", "Physique 3D"],
    creator_name: "STRALYKO",
    creator_slug: "stralyko",
    identity: {
      concept: "Humain (STRALYKO)",
      production: "Générée avec l'IA",
      graphics: "Générés avec l'IA (3D WebGL)",
      art_direction: "Humaine",
      testing: "Humains",
      pricing: "Gratuit",
    },
    cover_url: null,
    cover_variant: "boumville",
    audio_url: null,
    project_url: "",
    featured: false,
    status: "approved",
    votes_originality: 0,
    votes_execution: 0,
    votes_favorite: 0,
    votes_potential: 0,
    votes_technical: 0,
    want_more_count: 0,
    created_at: "2026-12-02T16:15:00Z",
  },
];

export const SEED_COMMENTS: CommentItem[] = [];

export const SEED_REPORTS: ReportItem[] = [];
