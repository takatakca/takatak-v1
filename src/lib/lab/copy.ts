import type { DashboardLocale } from "@/lib/dashboard/ui-language";

export const labText = {
  "fr": {
    "description": "Votre espace de travail IA : discutez avec les moteurs, préparez vos textes et vos analyses, sans quitter TAKATAK.",
    "open": "Ouvrir dans un onglet",
    "fallback": "Si la fenêtre reste vide, votre navigateur ou le serveur du Lab bloque l’affichage intégré : utilisez « Ouvrir dans un onglet »."
  },
  "en": {
    "description": "Your AI workspace: chat with the engines and prepare your copy and analyses without leaving TAKATAK.",
    "open": "Open in a tab",
    "fallback": "If the window stays blank, your browser or the Lab server blocks embedding: use “Open in a tab”."
  },
  "es": {
    "description": "Tu espacio de trabajo con IA para conversar con los modelos, redactar textos y preparar análisis sin salir de TAKATAK.",
    "open": "Abrir en otra pestaña",
    "fallback": "Si el panel queda en blanco, selecciona «Abrir en otra pestaña» para acceder al Lab."
  }
} satisfies Record<DashboardLocale, { description: string; open: string; fallback: string }>;
