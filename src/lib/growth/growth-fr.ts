// French for the texts the Growth section builds from its data (journey
// stages, plan contents, modules, connector purposes, AI actions). A page shows
// growthFr(text, fr): French when the account reads French, the English text
// otherwise. Brand and product names (Google Ads, Stripe, Social Suite…) stay
// as they are. scripts/dashboard-client-labels-tests.ts checks that every
// shown data text has French.

import { adminFr } from "@/lib/admin/admin-fr";

export const GROWTH_FR: Record<string, string> = {
  // Journey stages (plans.ts)
  Domain: "Domaine",
  "Claim the business name online. DNS, SSL and email all start here.":
    "Réservez le nom de l’entreprise en ligne : DNS, SSL et courriel commencent ici.",
  "Hosting & Website": "Hébergement et site web",
  "Fast hosting, a website that converts, backups and security.":
    "Un hébergement rapide, un site qui convertit, des sauvegardes et la sécurité.",
  "Social Media": "Réseaux sociaux",
  "Every social account in one place, one click publishes everywhere.":
    "Tous vos comptes sociaux au même endroit : un clic publie partout.",
  Marketing: "Marketing",
  "Reviews, local listings, SEO, Google and Facebook ads, retargeting and geo-targeting.":
    "Avis, fiches locales, SEO, publicités Google et Facebook, reciblage et ciblage géographique.",
  "AI Studio & Agents": "Studio IA et agents",
  "AI creates, posts, replies and reports on autopilot, paid with credits.":
    "L’IA crée, publie, répond et fait rapport en pilote automatique, payée en crédits.",
  "Every plan above in one subscription, managed by TAKATAK with AI agents running the daily work.":
    "Tous les forfaits ci-dessus en un seul abonnement, géré par TAKATAK, avec des agents IA pour le travail quotidien.",

  // Plan contents (plans.ts)
  "500 credits / month included": "500 crédits par mois inclus",
  "AI first reply": "Première réponse par l’IA",
  "AI review replies": "Réponses aux avis par l’IA",
  "All AI agents": "Tous les agents IA",
  "All social accounts": "Tous les comptes sociaux",
  "Approval gates on every publish and spend": "Approbation avant chaque publication et chaque dépense",
  "Content calendar": "Calendrier de contenu",
  "DNS management": "Gestion DNS",
  "Daily backups": "Sauvegardes quotidiennes",
  "Free SSL": "SSL gratuit",
  "Domain renewal monitoring": "Suivi du renouvellement du domaine",
  "Geo-targeting": "Ciblage géographique",
  "Google + Meta + TAKATAK ADS in one view": "Google, Meta et TAKATAK ADS sur un seul écran",
  "Google Business Profile sync": "Synchronisation de la fiche Google",
  "Keyword rank tracking": "Suivi du classement des mots-clés",
  "Lead attribution": "Attribution des clients potentiels",
  "Listings + citations": "Fiches et mentions locales",
  "Managed hosting": "Hébergement géré",
  "One-click multi-platform posting": "Publication sur toutes les plateformes en un clic",
  "Private feedback funnel": "Parcours de commentaires privés",
  "Professional email": "Courriel professionnel",
  "Retargeting audiences": "Audiences de reciblage",
  "Review monitoring": "Suivi des avis",
  "Review requests by SMS, WhatsApp and email": "Demandes d’avis par texto, WhatsApp et courriel",
  "Social analytics": "Statistiques sociales",
  "Uptime + security monitoring": "Surveillance de la disponibilité et de la sécurité",
  "Website chat widget": "Fenêtre de clavardage sur le site",
  "Weekly site audit": "Audit hebdomadaire du site",
  "WhatsApp + Messenger + SMS inbox": "Boîte de réception WhatsApp, Messenger et texto",

  // Modules (modules.ts)
  "Monthly Report": "Rapport mensuel",
  "A printable client report of everything TAKATAK delivered this month.":
    "Un rapport imprimable de tout ce que TAKATAK a livré ce mois-ci.",
  Analytics: "Statistiques",
  "Traffic, conversions and ad results in one view.": "Trafic, conversions et résultats publicitaires sur un seul écran.",
  "Reputation & Reviews": "Réputation et avis",
  "Review requests, private feedback funnel, monitoring and AI replies.":
    "Demandes d’avis, parcours de commentaires privés, suivi et réponses par l’IA.",
  Conversations: "Conversations",
  "Website chat, WhatsApp, Messenger and SMS in one inbox.":
    "Clavardage du site, WhatsApp, Messenger et texto dans une seule boîte.",
  "Ads Manager": "Gestionnaire de publicités",
  "Google, Meta, TikTok, Microsoft and TAKATAK ADS side by side.":
    "Google, Meta, TikTok, Microsoft et TAKATAK ADS côte à côte.",
  "Retargeting & Geo": "Reciblage et géo",
  "Bring visitors back and target the right neighbourhoods.":
    "Faites revenir vos visiteurs et ciblez les bons quartiers.",
  SEO: "SEO",
  "Live site audit, keywords and backlinks.": "Audit du site en direct, mots-clés et liens entrants.",
  "AI Engine & Credits": "Moteur IA et crédits",
  Connectors: "Connecteurs",
  "Every API TAKATAK plugs into, with live setup status.":
    "Chaque service auquel TAKATAK se branche, avec son état de configuration en direct.",
  "Plans & Pricing": "Forfaits et prix",
  "The one-stop-shop catalog, from domain to AI autopilot.":
    "Tout le catalogue au même endroit, du domaine au pilote automatique IA.",

  // Connector purposes (connectors.ts)
  "Backlink index, referring domains and content gaps.": "Index des liens entrants, domaines référents et lacunes de contenu.",
  "Bing search campaigns, often cheaper local clicks.": "Campagnes de recherche Bing, des clics locaux souvent moins chers.",
  "Business ratings and review excerpts for monitoring.": "Notes de l’entreprise et extraits d’avis, pour le suivi.",
  "Campaigns, custom audiences, lookalikes and lead forms.":
    "Campagnes, audiences personnalisées, audiences similaires et formulaires de prospects.",
  "Cookie-free first-party traffic, conversions and retargeting audiences.":
    "Trafic, conversions et audiences de reciblage, sans témoins tiers.",
  "Core Web Vitals and Lighthouse performance scores.": "Signaux Web essentiels et scores de performance Lighthouse.",
  "DNS zones, CDN, SSL and firewall rules for client domains.":
    "Zones DNS, CDN, SSL et règles de pare-feu pour les domaines des clients.",
  "Domain registration, hosting provisioning and invoicing.":
    "Enregistrement de domaines, mise en service de l’hébergement et facturation.",
  "Google's own traffic numbers per website (link each GA4 property in Analytics).":
    "Les chiffres de trafic de Google pour chaque site (reliez chaque propriété GA4 dans Statistiques).",
  "Heatmaps and session recordings for UX insight.":
    "Cartes de chaleur et enregistrements de visites, pour comprendre l’expérience.",
  "Import Google reviews, reply to them and keep the listing in sync.":
    "Importez les avis Google, répondez-y et gardez la fiche à jour.",
  "Keyword research, domain analytics and competitor gaps.":
    "Recherche de mots-clés, analyse de domaines et écarts avec les concurrents.",
  "Lead capture, attribution and follow-up engine.": "Moteur de collecte, d’attribution et de suivi des clients potentiels.",
  "Listings, citations and local visibility engine.": "Moteur de fiches, de mentions et de visibilité locale.",
  "Live on-page audit: titles, meta, headings, indexing, robots and sitemap.":
    "Audit de page en direct : titres, métadonnées, intertitres, indexation, robots et plan du site.",
  "Local rank tracking, citation audits and local SEO reports.":
    "Suivi du classement local, audit des mentions et rapports de SEO local.",
  "Native social publishing, calendar, inbox and analytics for every brand.":
    "Publication sociale intégrée, calendrier, boîte de réception et statistiques pour chaque marque.",
  "One container for every pixel and conversion tag on client sites.":
    "Un seul conteneur pour chaque pixel et balise de conversion des sites clients.",
  "Optional legacy adapter kept for benchmarking. TAKATAK Social does not depend on it.":
    "Ancien connecteur facultatif, gardé pour comparaison. TAKATAK Social n’en dépend pas.",
  "Page conversations routed into one unified inbox.": "Les conversations de la page arrivent dans une seule boîte de réception.",
  "Page recommendations and ratings for each brand page.": "Recommandations et notes de la page de chaque marque.",
  "Pay-per-call SERP, keyword volume and rank-tracking data.":
    "Données de résultats de recherche, de volume de mots-clés et de classement, payées à l’appel.",
  "Pop-up chat bubble for client websites with a live staff inbox and lead hand-off.":
    "Bulle de clavardage pour les sites des clients, avec boîte de réception de l’équipe et transfert des prospects.",
  "Proprietary local ad network across TAKATAK publisher sites.":
    "Réseau publicitaire local TAKATAK, sur les sites partenaires de TAKATAK.",
  "Real Google search queries, clicks and positions per website (shown on Keywords).":
    "Vraies recherches Google, clics et positions pour chaque site (affichés dans Mots-clés).",
  "Search, Performance Max, Display and YouTube campaigns.": "Campagnes Search, Performance Max, Display et YouTube.",
  "Service reviews and review invitations for online businesses.":
    "Avis sur les services et invitations à laisser un avis, pour les entreprises en ligne.",
  "Short-video campaigns and TikTok pixel audiences.": "Campagnes de vidéos courtes et audiences du pixel TikTok.",
  "Subscriptions, AI credit purchases and invoices.": "Abonnements, achats de crédits IA et factures.",
  "Text-message review requests, reminders and two-way SMS.": "Demandes d’avis et rappels par texto, et échanges par texto.",
  "Tracked review requests, branded rating page, private feedback inbox and public review routing.":
    "Demandes d’avis suivies, page de notation à votre image, boîte de commentaires privés et orientation vers les avis publics.",
  "Two-way WhatsApp conversations, review requests and alerts.":
    "Conversations WhatsApp dans les deux sens, demandes d’avis et alertes.",
  "Reserved Meta Pixel/CAPI configuration; no conversion event sender is wired in this release.":
    "Configuration réservée au pixel Meta et à l’API Conversions. Cette version ne transmet aucun événement de conversion.",

  // Connector categories and the Connectors page
  "Domains & Hosting": "Domaines et hébergement",
  "Analytics & Tracking": "Statistiques et suivi",
  "Paid Ads": "Publicité payante",
  "Reviews & Reputation": "Avis et réputation",
  "Local Listings": "Fiches locales",
  "Messaging & Chat": "Messagerie et clavardage",
  "SEO Intelligence": "Veille SEO",
  Leads: "Clients potentiels",
  Payments: "Paiements",
  "Every outside platform TAKATAK plugs into: domains, social, analytics, ads, reviews, listings, messaging, SEO, leads and payments.":
    "Chaque plateforme externe à laquelle TAKATAK se branche : domaines, réseaux sociaux, statistiques, publicités, avis, fiches, messagerie, SEO, prospects et paiements.",
  "Built in": "Intégrés",
  "Credentials set": "Clés posées",
  "Untested until a real API call succeeds": "Non testés tant qu’un vrai appel n’a pas réussi",
  "Not connected": "Non branchés",
  Planned: "Prévus",
  "Status is based on server credentials only. No connector is ever labelled “connected” until a real, documented API call succeeds.":
    "L’état repose seulement sur les clés du serveur. Aucun connecteur n’est dit « branché » avant qu’un vrai appel documenté ait réussi.",
  " Missing environment variable names are shown to platform operators only.":
    " Les noms des variables manquantes ne sont montrés qu’à l’équipe de la plateforme.",

  // Plans & Pricing page
  "TAKATAK is the one-stop shop: each tool below replaces a separate subscription, and the bundle covers everything.":
    "TAKATAK regroupe tout : chaque outil ci-dessous remplace un abonnement séparé, et le forfait tout-en-un couvre l’ensemble.",
  "AI credits": "Crédits IA",
  "Pay as you go on top of any plan.": "À l’utilisation, en plus de n’importe quel forfait.",

  // Reputation & Reviews page
  "Listen to every customer, follow up thoughtfully, and manage your reputation through the TAKATAK ecosystem.":
    "Écoutez chaque client, faites un suivi attentionné et gérez votre réputation avec l’écosystème TAKATAK.",
  "Workspace records": "Données de l’espace",
  "Workspace data unavailable": "Données de l’espace indisponibles",
  "Workspace selection required": "Choix d’un espace requis",
  "The review database is not reachable right now. Tracked requests and feedback are unavailable; the direct-link builder below still works.":
    "La base des avis est injoignable pour le moment. Les demandes suivies et les commentaires sont indisponibles ; le lien direct ci-dessous fonctionne toujours.",
  "Select an authorized client workspace to manage review pages, tracked requests and feedback. The direct-link builder below works without one.":
    "Choisissez un espace client autorisé pour gérer les pages d’avis, les demandes suivies et les commentaires. Le lien direct ci-dessous fonctionne sans espace.",
  "Google Business connection data is temporarily unavailable. Retry before changing its connection.":
    "Les données de connexion Google Business sont temporairement indisponibles. Réessayez avant de modifier la connexion.",
  "Select an authorized client workspace to manage its Google Business connection.":
    "Choisissez un espace client autorisé pour gérer sa connexion Google Business.",
  "Quick link builder": "Lien d’avis rapide",
  "Build a direct Google review link to send yourself. Use tracked requests above when you need request activity.":
    "Créez un lien direct vers vos avis Google pour l’envoyer vous-même. Utilisez les demandes suivies ci-dessus pour voir l’activité des demandes.",

  // AI actions (ai-engine.ts)
  "Social caption + hashtags": "Texte de publication et mots-clics",
  "One post adapted to every platform": "Une publication adaptée à chaque plateforme",
  "Review reply draft": "Brouillon de réponse à un avis",
  "AI chat / WhatsApp reply": "Réponse IA au clavardage ou sur WhatsApp",
  "Ad copy set (5 headlines, 3 descriptions)": "Textes d’annonce (5 titres, 3 descriptions)",
  "SEO audit action plan": "Plan d’action de l’audit SEO",
  "SEO blog article (~1,000 words)": "Article de blogue SEO (environ 1 000 mots)",
  "Generated image": "Image générée",
  "Voice-over (per minute)": "Narration (par minute)",
  "Short video (up to 15s)": "Vidéo courte (jusqu’à 15 s)",
  "Monthly report executive summary": "Résumé du rapport mensuel",
};

/** "Français · English" → the part in the account's language; any other text as it is. */
export function bi(text: string, fr: boolean): string {
  const parts = text.split(" · ");
  return parts.length === 2 ? parts[fr ? 0 : 1].trim() : text;
}

/**
 * A Growth text in the account's language: a "Français · English" pair gives
 * its part, an English data text its French when the account reads French.
 */
export function growthFr(text: string, fr: boolean): string {
  if (text.split(" · ").length === 2) return bi(text, fr);
  if (!fr) return text;
  const engines = /^(\d+) AI engines, autopilot agents and credit pricing\.$/.exec(text);
  if (engines) return `${engines[1]} moteurs IA, agents en pilote automatique et prix des crédits.`;
  return GROWTH_FR[text] ?? adminFr(text, true);
}
