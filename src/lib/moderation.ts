// Modération automatique des commentaires (charte tout public)

export const COMMENT_CHARTER =
  "Charte tout public. Les commentaires grossiers, sexuels, haineux, homophobes, racistes ou violents sont interdits. Un filtre bloque automatiquement les propos détectés.";

export const CHARTER_BLOCK_MESSAGE =
  "Commentaire bloqué. Merci de respecter la charte tout public.";

// Termes écrits sans accents, en minuscules. Chaque entrée est un motif regex
// testé en mot entier (bornes de mot), ce qui évite les faux positifs
// (conception, ordinateur, bitume, coucou, passer, assassin, violet...).
const BLOCKED_TERMS: string[] = [
  // Grossièretés / insultes FR
  "connard(e|s|es)?", "conasse(s)?", "connasse(s)?", "encule(e|s|es)?", "enculer", "putain(s)?", "pute(s)?",
  "salope(s)?", "salaud(s)?", "merde(s|ux|use)?", "bordel", "fils de pute", "fdp", "niqu(e|er|ez|es)",
  "nique ta mere", "ntm", "batard(e|s|es)?", "pd(s)?", "pede(s)?", "tapette(s)?", "gouine(s)?",
  "triso(s)?", "trisomique(s)?", "debile(s)?", "cretin(e|s|es)?", "ta gueule", "ferme ta gueule", "tg",
  "branleur(s|se)?", "branler", "branlette", "couille(s)?", "bite(s)?", "chatte(s)?", "nichon(s)?",
  "abruti(e|s|es)?", "enfoire(e|s|es)?",
  // Vulgarités / anatomie crue FR
  "zizi(s)?", "zob(s)?", "zoub(s)?", "teub(s)?", "kekette(s)?", "penis", "vagin(s)?", "clito(s)?", "clitoris", "cul(s)?", "trouduc(s)?", "trou du cul", "fion(s)?", "anus", "sein(s)?", "teton(s)?", "sperme", "baise(s|r|e|es|ee|ees|z)?", "suce(s|r|z|use|uses)?", "suceur(s)?", "masturb[a-z]*", "orgasme(s)?", "chier", "chiotte(s)?", "caca(s)?", "pipi(s)?", "petasse(s)?", "pouffiasse(s)?", "poufiasse(s)?", "garce(s)?", "con(s|ne|nes)?", "bouffon(s|ne|nes)?", "ordure(s)?", "raclure(s)?", "fumier(s)?", "baltringue(s)?", "va te faire( foutre| enculer| voir)?", "allez vous faire( foutre| enculer| voir)?", "foutre",
  // Grossièretés EN
  "fuck(ing|er|ers|ed|s)?", "motherfucker(s)?", "shit(ty|s)?", "bitch(es)?", "asshole(s)?", "cunt(s)?",
  "dick(s|head)?", "pussy", "whore(s)?", "slut(s)?",
  // Sexuel / NSFW
  "porno(s|graphique|graphie)?", "porn", "sexe(s)?", "sexuel(le|s|les)?", "xxx", "hentai", "nude(s)?",
  "onlyfans", "fellation(s)?", "sodomie", "sodomiser", "viol(s|er|e|ee)?", "violeur(s)?",
  "pedophile(s)?", "pedophilie", "inceste",
  // Expressions ciblées, sans bloquer les identités ni les discussions sur les discriminations.
  "(sale|sales) (gay|gai|homo|lesbienne|arabe|noire?|juive?|juif|blanche?|blanc|asiatique|africain|africaine|maghrebin|maghrebine|chinois|chinoise|rom)s?",
  "(je deteste|je hais|dehors|a mort|mort a|mort aux|tuez|faut tuer) (les )?(gays|homos|homosexuels|homosexuelles|lesbiennes|arabes|noirs|juifs|blancs|asiatiques|africains|maghrebins|chinois|roms)",
  "nazi(s)?", "hitler", "bougnoule(s)?", "negro(s)?", "negre(s)?", "youpin(s)?",
  "sale (arabe|noir|juif|blanc|bougnoule)(e|s|es)?",
  // Violence extrême / incitation au suicide
  "va (te )?mourir", "suicide toi", "suicidez vous", "tue toi", "tuez vous", "je vais te tuer",
  "je vais vous tuer", "terroriste(s)?", "attentat(s)?",
];

const BLOCKED_REGEX = new RegExp(
  "(?<![a-z0-9])(?:" + BLOCKED_TERMS.join("|") + ")(?![a-z0-9])",
  "i"
);

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "@": "a", "$": "s", "5": "s", "7": "t" };

function baseNormalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[0134@$57]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z0-9]+/g, " ") // ponctuation, tirets, apostrophes -> espace
    .trim();
}

export function checkContentCharter(text: string): { ok: boolean; reason?: string } {
  if (!text || !text.trim()) return { ok: true };
  const base = baseNormalize(text);
  const variants = new Set<string>([
    base,
    base.replace(/([a-z])\1{2,}/g, "$1$1"), // puuuutain -> puutain
    base.replace(/([a-z])\1{2,}/g, "$1"), // puuuutain -> putain
    // lettres séparées : "p u t e" -> "pute"
    base.replace(/\b([a-z]) (?=[a-z]\b)/g, "$1"),
  ]);
  for (const v of variants) {
    if (BLOCKED_REGEX.test(v)) return { ok: false, reason: CHARTER_BLOCK_MESSAGE };
  }
  return { ok: true };
}

export function friendlyCommentError(message: string | undefined | null): string {
  if (!message) return "Impossible d'envoyer le commentaire pour le moment.";
  if (/charte/i.test(message)) return CHARTER_BLOCK_MESSAGE;
  if (/bloqu.* par la mod/i.test(message)) return message;
  return "Impossible d'envoyer le commentaire : " + message;
}
