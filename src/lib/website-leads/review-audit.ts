// TAKATAK review audit — pure survey categories and visitor report (FR/EN/ES).
// No network, no database: validation, the form and the email share this copy.

import type { UiLanguage } from "../website/i18n";

export interface ReviewAuditCategory {
  id: string;
  label: string;
  /** How TAKATAK can work this kind of review. */
  assessment: string;
  workable: boolean;
}

export function reviewAuditCategories(language: UiLanguage): readonly ReviewAuditCategory[] {
  const tx = (copy: Record<UiLanguage, string>) => copy[language];
  return [
    {
      id: "fake_no_visit",
      label: tx({
        fr: "Faux avis : la personne n'est jamais venue / n'a jamais acheté",
        en: "Fake review from someone who never visited or bought anything",
        es: "Reseña falsa de alguien que nunca visitó el negocio ni compró nada",
      }),
      assessment: tx({
        fr: "À travailler : un avis sans expérience réelle contrevient aux règles de Google. On documente l'absence de visite ou d'achat, puis on demande le retrait.",
        en: "A review without a real experience violates Google’s rules. We document the lack of a visit or purchase and request removal.",
        es: "Las reseñas sin una experiencia real infringen las normas de Google. Documentamos que no hubo visita ni compra y solicitamos la eliminación.",
      }),
      workable: true,
    },
    {
      id: "wrong_business",
      label: tx({
        fr: "Mauvaise entreprise : l'avis parle d'un autre commerce",
        en: "Wrong business. The review is about another business.",
        es: "Empresa equivocada. La reseña se refiere a otro negocio.",
      }),
      assessment: tx({
        fr: "À travailler : un avis qui vise un autre établissement peut être signalé comme hors sujet pour votre fiche.",
        en: "We can flag a review about another business as irrelevant to your listing.",
        es: "Podemos denunciar la reseña por no corresponder a su establecimiento.",
      }),
      workable: true,
    },
    {
      id: "competitor_employee",
      label: tx({
        fr: "Conflit d'intérêts : concurrent, ancien employé ou proche",
        en: "Conflict of interest involving a competitor, former employee or relative",
        es: "Conflicto de intereses con un competidor, exempleado o familiar",
      }),
      assessment: tx({
        fr: "À travailler si le lien peut être documenté : Google interdit les avis en conflit d'intérêts non divulgué.",
        en: "If you can document the relationship, we can flag an undisclosed conflict of interest under Google’s rules.",
        es: "Si puede demostrar la relación, podemos denunciar el conflicto de intereses no declarado según las normas de Google.",
      }),
      workable: true,
    },
    {
      id: "spam_off_topic",
      label: tx({
        fr: "Spam ou hors sujet : publicité, liens, contenu sans rapport",
        en: "Spam, advertising, links or unrelated content",
        es: "Spam, publicidad, enlaces o contenido no relacionado",
      }),
      assessment: tx({
        fr: "À travailler : le spam et le contenu hors sujet sont des motifs de retrait reconnus par Google.",
        en: "Google recognizes spam and irrelevant content as grounds for removal.",
        es: "Google admite el spam y el contenido irrelevante como motivos de eliminación.",
      }),
      workable: true,
    },
    {
      id: "hate_harassment_personal",
      label: tx({
        fr: "Haine, harcèlement, menaces ou renseignements personnels",
        en: "Hate, harassment, threats or personal information",
        es: "Odio, acoso, amenazas o datos personales",
      }),
      assessment: tx({
        fr: "À travailler en priorité : ce contenu contrevient directement aux règles de Google et se signale avec les passages précis.",
        en: "Flag this first. Identify the exact passages that violate Google’s rules.",
        es: "Denuncie este contenido primero. Identifique los pasajes que infringen las normas de Google.",
      }),
      workable: true,
    },
    {
      id: "extortion",
      label: tx({
        fr: "Chantage : menace d'avis négatif contre un avantage",
        en: "Extortion. Someone threatened a negative review to obtain a benefit.",
        es: "Chantaje. Alguien amenazó con dejar una reseña negativa para obtener un beneficio.",
      }),
      assessment: tx({
        fr: "À travailler si vous avez les échanges : l'extorsion d'avis est interdite. Gardez les messages, ils servent de preuve.",
        en: "Google prohibits review extortion. Keep the messages as evidence.",
        es: "Google prohíbe la extorsión mediante reseñas. Conserve los mensajes como prueba.",
      }),
      workable: true,
    },
    {
      id: "legitimate_experience",
      label: tx({
        fr: "Expérience réelle : le client est venu et il est insatisfait",
        en: "Real experience from a dissatisfied customer",
        es: "Experiencia real de un cliente insatisfecho",
      }),
      assessment: tx({
        fr: "Probablement légitime : Google retire rarement un avis d'expérience réelle, même injuste à vos yeux. La bonne réponse est une réponse publique soignée, le règlement du problème quand c'est possible, et plus de vrais avis de clients satisfaits pour rétablir la moyenne.",
        en: "Likely legitimate. Google rarely removes reviews about real experiences. Respond thoughtfully in public, resolve the issue if possible and ask customers for genuine reviews.",
        es: "Probablemente legítima. Google rara vez elimina reseñas sobre experiencias reales. Responda con cuidado en público, resuelva el problema si es posible y solicite reseñas auténticas a sus clientes.",
      }),
      workable: false,
    },
    {
      id: "unknown",
      label: tx({ fr: "Je ne sais pas / à déterminer", en: "I’m not sure", es: "No lo sé" }),
      assessment: tx({
        fr: "À vérifier : on classe chaque avis à partir de vos liens avant de vous dire lesquels valent la peine d'être travaillés.",
        en: "We need to check your links and classify each review before recommending which ones to challenge.",
        es: "Revisaremos sus enlaces y clasificaremos cada reseña antes de recomendar cuáles conviene impugnar.",
      }),
      workable: true,
    },
  ];
}

export const REVIEW_AUDIT_CATEGORIES = reviewAuditCategories("fr");
export const REVIEW_AUDIT_CATEGORY_IDS: readonly string[] = REVIEW_AUDIT_CATEGORIES.map(
  (category) => category.id,
);

export interface ReviewAuditReportInput {
  language?: UiLanguage;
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

/** The actual survey report emailed to the visitor (French by default for existing callers). */
export function buildReviewAuditReport(input: ReviewAuditReportInput): {
  subject: string;
  text: string;
} {
  const language = input.language ?? "fr";
  const tx = (copy: Record<UiLanguage, string>) => copy[language];
  const selected = reviewAuditCategories(language).filter((category) =>
    input.categories.includes(category.id),
  );
  const workable = selected.filter((category) => category.workable);
  const lines: string[] = [
    `${tx({ fr: "Bonjour", en: "Hello", es: "Hola" })}${input.contactName ? ` ${input.contactName}` : ""},`,
    "",
    tx({
      fr: `Voici le rapport d'audit de vos avis Google pour ${input.business} (référence ${input.reference}).`,
      en: `Here is your Google review audit for ${input.business} (reference ${input.reference}).`,
      es: `Este es el informe de sus reseñas de Google para ${input.business} (referencia ${input.reference}).`,
    }),
    "",
    tx({ fr: "CE QUE VOUS NOUS AVEZ TRANSMIS", en: "WHAT YOU SHARED", es: "DATOS RECIBIDOS" }),
  ];
  if (input.rating !== null)
    lines.push(
      tx({
        fr: `- Note actuelle déclarée : ${input.rating}/5`,
        en: `- Reported rating: ${input.rating}/5`,
        es: `- Calificación indicada: ${input.rating}/5`,
      }),
    );
  if (input.negativeReviewCount !== null)
    lines.push(
      tx({
        fr: `- Avis négatifs à examiner : ${input.negativeReviewCount}`,
        en: `- Negative reviews to check: ${input.negativeReviewCount}`,
        es: `- Reseñas negativas para revisar: ${input.negativeReviewCount}`,
      }),
    );
  if (input.googleProfileUrl)
    lines.push(
      tx({
        fr: `- Fiche Google : ${input.googleProfileUrl}`,
        en: `- Google listing: ${input.googleProfileUrl}`,
        es: `- Ficha de Google: ${input.googleProfileUrl}`,
      }),
    );
  for (const link of input.reviewLinks)
    lines.push(tx({ fr: `- Avis : ${link}`, en: `- Review: ${link}`, es: `- Reseña: ${link}` }));
  if (input.details)
    lines.push("", tx({ fr: "Vos précisions :", en: "Your notes", es: "Sus comentarios" }), input.details);

  lines.push(
    "",
    tx({
      fr: "CE QUI PEUT ÊTRE TRAVAILLÉ, CATÉGORIE PAR CATÉGORIE",
      en: "WHAT WE CAN DO BY CATEGORY",
      es: "QUÉ PODEMOS HACER EN CADA CATEGORÍA",
    }),
  );
  if (!selected.length) {
    lines.push(
      tx({
        fr: "Vous n'avez coché aucune catégorie : on classe d'abord chaque avis à partir de vos liens, puis on vous revient avec la liste de ceux qui valent la peine d'être travaillés.",
        en: "You did not select any categories. We will check your links and identify the reviews worth challenging.",
        es: "No seleccionó ninguna categoría. Revisaremos sus enlaces para identificar las reseñas que conviene impugnar.",
      }),
    );
  }
  for (const category of selected) {
    lines.push(`- ${category.label}`, `  ${category.assessment}`);
  }

  lines.push(
    "",
    tx({ fr: "LECTURE D'ENSEMBLE", en: "SUMMARY", es: "RESUMEN" }),
    !selected.length
      ? tx({
          fr: "Les liens doivent être examinés avant de tirer une conclusion.",
          en: "We need to review the links before drawing a conclusion.",
          es: "Necesitamos revisar los enlaces antes de llegar a una conclusión.",
        })
      : workable.length
        ? tx({
            fr: `${workable.length} catégorie(s) sur ${selected.length} cochée(s) correspondent à des motifs que Google reconnaît pour retirer un avis. C'est là qu'on concentre le travail : preuve par avis, signalement documenté, suivi jusqu'à la décision de Google.`,
            en: `Categories to investigate: ${workable.length} of ${selected.length}. We gather evidence for each review, submit a documented report and follow up until Google decides.`,
            es: `Categorías para investigar: ${workable.length} de ${selected.length}. Reunimos pruebas para cada reseña, presentamos una denuncia documentada y hacemos el seguimiento hasta que Google decida.`,
          })
        : tx({
            fr: "D'après vos réponses, ces avis ressemblent à des expériences réelles : le levier n'est pas le retrait, c'est la réponse publique et la génération de vrais avis.",
            en: "These appear to be real experiences. Focus on public replies and genuine customer reviews.",
            es: "Parecen experiencias reales. Priorice las respuestas públicas y las reseñas auténticas de sus clientes.",
          }),
    "",
    tx({
      fr: "SANS GARANTIE, ET VOUS PAYEZ SEULEMENT APRÈS LE RETRAIT",
      en: "NO GUARANTEE. PAY ONLY AFTER REMOVAL.",
      es: "SIN GARANTÍA. PAGUE SOLO TRAS LA ELIMINACIÓN.",
    }),
    tx({
      fr: "Google décide seul du retrait d'un avis. TAKATAK ne garantit donc jamais un retrait : on vous dit avant de commencer lesquels sont travaillables et pourquoi. Pour les avis qu'on prend en charge, vous payez seulement après le retrait confirmé sur votre fiche. Si Google refuse, vous ne payez pas pour cet avis.",
      en: "Only Google decides whether to remove a review. TAKATAK never guarantees removal. We explain which reviews we can challenge and why. You pay only after confirmed removal from your listing. If Google refuses, you pay nothing for that review.",
      es: "Solo Google decide si elimina una reseña. TAKATAK no garantiza la eliminación. Explicamos qué reseñas podemos impugnar y por qué. Solo paga tras la eliminación confirmada de su ficha. Si Google se niega, no paga nada por esa reseña.",
    }),
    "",
    tx({
      fr: "ENSUITE : DE VRAIS AVIS, EN CONTINU",
      en: "KEEP COLLECTING GENUINE REVIEWS",
      es: "SIGA RECIBIENDO RESEÑAS AUTÉNTICAS",
    }),
    tx({
      fr: "Une fois le ménage fait, on met en place la génération d'avis propre à TAKATAK : demande automatique aux vrais clients après leur visite (lien et code QR), réponses suivies dans votre espace d'avis, et alerte dès qu'un avis négatif arrive pour répondre vite. Jamais de faux avis, jamais d'avis achetés ou récompensés : seulement vos vrais clients, au bon moment.",
      en: "TAKATAK helps you ask real customers for reviews after their visit via a link or QR code, track replies and get alerts about negative reviews. No fake, paid or incentivized reviews.",
      es: "TAKATAK le ayuda a pedir reseñas a clientes reales después de su visita mediante un enlace o código QR, seguir las respuestas y recibir alertas de reseñas negativas. Nunca usamos reseñas falsas, compradas ni incentivadas.",
    }),
    "",
    tx({ fr: "PROCHAINE ÉTAPE", en: "NEXT STEP", es: "SIGUIENTE PASO" }),
    tx({
      fr: "Répondez simplement à ce courriel pour qu'on parte de vos liens, ou créez votre compte TAKATAK quand vous serez prêt. Votre demande est déjà dans notre suivi avec la référence ci-dessus; aucun compte n'était requis pour cet audit.",
      en: "Reply to this email so we can review your links, or create your TAKATAK account when ready. Your request is on file under the reference above. No account was needed for this audit.",
      es: "Responda a este correo para que revisemos sus enlaces o cree su cuenta TAKATAK cuando lo desee. Su solicitud está registrada con la referencia anterior. No necesitó una cuenta para esta auditoría.",
    }),
    `${input.origin}/reviews`,
    "",
    tx({ fr: "— L'équipe TAKATAK", en: "— The TAKATAK team", es: "— El equipo de TAKATAK" }),
    "TAKATAK · takatak.ca",
  );
  return {
    subject: `[TAKATAK] ${tx({ fr: "Rapport d'audit de vos avis Google", en: "Google review audit report", es: "Informe de auditoría de reseñas de Google" })} — ${input.business} · ${input.reference}`,
    text: lines.join("\n"),
  };
}
