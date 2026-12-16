// TAKATAK review audit — pure survey categories and visitor report (FR).
// No network, no database: validation, the form and the email share this copy.

export interface ReviewAuditCategory {
  id: string;
  label: string;
  /** How TAKATAK can work this kind of review, in plain French. */
  assessment: string;
  workable: boolean;
}

export const REVIEW_AUDIT_CATEGORIES: readonly ReviewAuditCategory[] = [
  {
    id: "fake_no_visit",
    label: "Faux avis : la personne n'est jamais venue / n'a jamais acheté",
    assessment:
      "À travailler : un avis sans expérience réelle contrevient aux règles de Google. On documente l'absence de visite ou d'achat, puis on demande le retrait.",
    workable: true,
  },
  {
    id: "wrong_business",
    label: "Mauvaise entreprise : l'avis parle d'un autre commerce",
    assessment:
      "À travailler : un avis qui vise un autre établissement peut être signalé comme hors sujet pour votre fiche.",
    workable: true,
  },
  {
    id: "competitor_employee",
    label: "Conflit d'intérêts : concurrent, ancien employé ou proche",
    assessment:
      "À travailler si le lien peut être documenté : Google interdit les avis en conflit d'intérêts non divulgué.",
    workable: true,
  },
  {
    id: "spam_off_topic",
    label: "Spam ou hors sujet : publicité, liens, contenu sans rapport",
    assessment:
      "À travailler : le spam et le contenu hors sujet sont des motifs de retrait reconnus par Google.",
    workable: true,
  },
  {
    id: "hate_harassment_personal",
    label: "Haine, harcèlement, menaces ou renseignements personnels",
    assessment:
      "À travailler en priorité : ce contenu contrevient directement aux règles de Google et se signale avec les passages précis.",
    workable: true,
  },
  {
    id: "extortion",
    label: "Chantage : menace d'avis négatif contre un avantage",
    assessment:
      "À travailler si vous avez les échanges : l'extorsion d'avis est interdite. Gardez les messages, ils servent de preuve.",
    workable: true,
  },
  {
    id: "legitimate_experience",
    label: "Expérience réelle : le client est venu et il est insatisfait",
    assessment:
      "Probablement légitime : Google retire rarement un avis d'expérience réelle, même injuste à vos yeux. La bonne réponse est une réponse publique soignée, le règlement du problème quand c'est possible, et plus de vrais avis de clients satisfaits pour rétablir la moyenne.",
    workable: false,
  },
  {
    id: "unknown",
    label: "Je ne sais pas / à déterminer",
    assessment:
      "À vérifier : on classe chaque avis à partir de vos liens avant de vous dire lesquels valent la peine d'être travaillés.",
    workable: true,
  },
];

export const REVIEW_AUDIT_CATEGORY_IDS: readonly string[] =
  REVIEW_AUDIT_CATEGORIES.map((category) => category.id);

export interface ReviewAuditReportInput {
  business: string;
  contactName: string | null;
  reference: string;
  googleProfileUrl: string | null;
  reviewLinks: string[];
  rating: number | null;
  negativeReviewCount: number | null;
  categories: string[];
  details: string | null;
  origin: string;
}

/** The actual survey report emailed to the visitor (French, TAKATAK branding). */
export function buildReviewAuditReport(input: ReviewAuditReportInput): {
  subject: string;
  text: string;
} {
  const selected = REVIEW_AUDIT_CATEGORIES.filter((category) =>
    input.categories.includes(category.id),
  );
  const workable = selected.filter((category) => category.workable);
  const lines: string[] = [
    `Bonjour${input.contactName ? ` ${input.contactName}` : ""},`,
    "",
    `Voici le rapport d'audit de vos avis Google pour ${input.business} (référence ${input.reference}).`,
    "",
    "CE QUE VOUS NOUS AVEZ TRANSMIS",
  ];
  if (input.rating !== null) lines.push(`- Note actuelle déclarée : ${input.rating}/5`);
  if (input.negativeReviewCount !== null)
    lines.push(`- Avis négatifs à examiner : ${input.negativeReviewCount}`);
  if (input.googleProfileUrl) lines.push(`- Fiche Google : ${input.googleProfileUrl}`);
  for (const link of input.reviewLinks) lines.push(`- Avis : ${link}`);
  if (input.details) lines.push("", "Vos précisions :", input.details);

  lines.push("", "CE QUI PEUT ÊTRE TRAVAILLÉ, CATÉGORIE PAR CATÉGORIE");
  if (!selected.length) {
    lines.push(
      "Vous n'avez coché aucune catégorie : on classe d'abord chaque avis à partir de vos liens, puis on vous revient avec la liste de ceux qui valent la peine d'être travaillés.",
    );
  }
  for (const category of selected) {
    lines.push(`- ${category.label}`, `  ${category.assessment}`);
  }

  lines.push(
    "",
    "LECTURE D'ENSEMBLE",
    workable.length
      ? `${workable.length} catégorie(s) sur ${selected.length} cochée(s) correspondent à des motifs que Google reconnaît pour retirer un avis. C'est là qu'on concentre le travail : preuve par avis, signalement documenté, suivi jusqu'à la décision de Google.`
      : "D'après vos réponses, ces avis ressemblent à des expériences réelles : le levier n'est pas le retrait, c'est la réponse publique et la génération de vrais avis.",
    "",
    "SANS GARANTIE, ET VOUS PAYEZ SEULEMENT APRÈS LE RETRAIT",
    "Google décide seul du retrait d'un avis. TAKATAK ne garantit donc jamais un retrait : on vous dit avant de commencer lesquels sont travaillables et pourquoi. Pour les avis qu'on prend en charge, vous payez seulement après le retrait confirmé sur votre fiche. Si Google refuse, vous ne payez pas pour cet avis.",
    "",
    "ENSUITE : DE VRAIS AVIS, EN CONTINU",
    "Une fois le ménage fait, on met en place la génération d'avis propre à TAKATAK : demande automatique aux vrais clients après leur visite (lien et code QR), réponses suivies dans votre espace d'avis, et alerte dès qu'un avis négatif arrive pour répondre vite. Jamais de faux avis, jamais d'avis achetés ou récompensés : seulement vos vrais clients, au bon moment.",
    "",
    "PROCHAINE ÉTAPE",
    "Répondez simplement à ce courriel pour qu'on parte de vos liens, ou créez votre compte TAKATAK quand vous serez prêt. Votre demande est déjà dans notre suivi avec la référence ci-dessus; aucun compte n'était requis pour cet audit.",
    `${input.origin}/reviews`,
    "",
    "— L'équipe TAKATAK",
    "TAKATAK · takatak.ca",
  );
  return {
    subject: `[TAKATAK] Rapport d'audit de vos avis Google — ${input.business} · ${input.reference}`,
    text: lines.join("\n"),
  };
}
