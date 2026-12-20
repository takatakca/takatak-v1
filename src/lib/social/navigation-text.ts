import { NAV_ES } from "@/lib/dashboard/nav-es";
import type { DashboardLocale } from "@/lib/dashboard/ui-language";
import { dashboardWord } from "@/lib/dashboard/words-fr";

const spanish = {
  Analytics: NAV_ES.Analytics,
  Reporting: NAV_ES.Reports,
  Inbox: "Bandeja de entrada",
  Planning: "Planificación",
  SmartLinks: "SmartLinks",
  Ads: "Anuncios",
  Summary: NAV_ES.Overview,
  Reports: NAV_ES.Reports,
  "More connections": "Más conexiones",
  "Opening...": "Abriendo…",
  "Hashtag Tracker": "Seguimiento de hashtags",
  "Brand settings": "Configuración de la marca",
  "Back to TAKATAK": "Volver a TAKATAK",
  "Expand sidebar": "Expandir la barra lateral",
  "Collapse sidebar": "Contraer la barra lateral",
  "Close account menu": "Cerrar el menú de la cuenta",
  "Open account menu": "Abrir el menú de la cuenta",
  "Open Social Media menu": "Abrir el menú de redes sociales",
  "Close Social Media menu": "Cerrar el menú de redes sociales",
  "Back to TAKATAK Dashboard": "Volver al panel de TAKATAK",
  "Upgrade your plan": "Mejorar tu plan",
  New: "Nuevo",
  "This section will be activated when its real backend is implemented.": "Esta sección estará disponible cuando se active el servicio.",
  Brands: "Marcas",
  "Add brand": "Añadir una marca",
  "Empty brand": "Marca vacía",
  "Loading brands…": "Cargando marcas…",
  Selected: "Seleccionada",
  "No brands are available in this workspace.": "No hay marcas disponibles en este espacio de trabajo.",
  "The brand could not be changed.": "No se pudo cambiar de marca.",
  Connections: "Conexiones",
  "AI Configuration": "Configuración de IA",
  "User management": NAV_ES["User management"],
  "Plans and billing": "Planes y facturación",
  "My tasks": "Mis tareas",
  Language: "Idioma",
  "Account settings": NAV_ES["Account settings"],
  "Help center": "Centro de ayuda",
  Notifications: NAV_ES.Notifications,
  "Partner program": "Programa de socios",
  Logout: "Cerrar sesión",
  "Legal terms": "Condiciones legales",
  Dismiss: "Descartar",
};

export type SocialNavigationLabel = keyof typeof spanish;

// The Social sidebar and account menu have a few established French labels
// specific to this module. All remaining labels use the dashboard dictionary.
const french: Partial<Record<SocialNavigationLabel, string>> = {
  "More connections": "Autres connexions",
  "Opening...": "Ouverture…",
  "Hashtag Tracker": "Suivi de mots-clics",
  "Expand sidebar": "Agrandir la barre",
  "Collapse sidebar": "Réduire la barre",
  "Close account menu": "Fermer le menu du compte",
  "Account settings": "Paramètres du compte",
  "Empty brand": "Marque vide",
  "The brand could not be changed.": "Impossible de changer de marque.",
  Language: "Langue",
};

export function socialNavigationText(label: SocialNavigationLabel, locale: DashboardLocale): string {
  if (locale === "es") return spanish[label];
  if (locale === "fr") return french[label] ?? dashboardWord(label, locale);
  return label;
}
