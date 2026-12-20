"use client";

import { Link } from "@/lib/website/nav";
import { brand } from "@/lib/website/brand";
import { TakatakLogo } from "@/components/brand/takatak-logo";
import { hasOwnedBrands } from "@/lib/website/owned-brands";
import { useLanguage } from "@/lib/website/use-language";

type Bi = { en: string; fr: string; es?: string };
type FooterLink = { to: string; label: Bi; params?: Record<string, string>; hash?: string };

const cols: { title: Bi; links: FooterLink[] }[] = [
  {
    title: { en: "Categories", fr: "Catégories", es: "Categorías" },
    links: [
      { to: "/marketplace/category/$slug", params: { slug: "logo_design" }, label: { en: "Graphics & Design", fr: "Graphisme et design", es: "Gráficos y diseño" } },
      { to: "/marketplace/category/$slug", params: { slug: "website_design" }, label: { en: "Programming & Tech", fr: "Programmation et tech", es: "Programación y tecnología" } },
      { to: "/marketplace/category/$slug", params: { slug: "online_advertising" }, label: { en: "Digital Marketing", fr: "Marketing numérique", es: "Marketing digital" } },
      { to: "/marketplace/category/$slug", params: { slug: "content_writing" }, label: { en: "Writing & Translation", fr: "Rédaction et traduction", es: "Redacción y traducción" } },
      { to: "/marketplace/category/$slug", params: { slug: "ai_tool_setup" }, label: { en: "AI Services", fr: "Services d'IA", es: "Servicios de IA" } },
      { to: "/marketplace/category/$slug", params: { slug: "data_entry" }, label: { en: "Data", fr: "Données", es: "Datos" } },
    ],
  },
  {
    title: { en: "For Clients", fr: "Pour les clients", es: "Para clientes" },
    links: [
      { to: "/marketplace", hash: "comment-ca-fonctionne", label: { en: "How TAKATAK works", fr: "Comment fonctionne TAKATAK", es: "Cómo funciona TAKATAK" } },
      { to: "/marketplace/post-project", label: { en: "Post a project", fr: "Décrire un projet", es: "Publicar un proyecto" } },
      { to: "/dashboard", label: { en: "Manage projects", fr: "Gérer mes projets", es: "Gestionar proyectos" } },
      { to: "/contact", label: { en: "Support", fr: "Soutien", es: "Soporte" } },
    ],
  },
  {
    title: { en: "For Groupe TAKATAK Freelancers", fr: "Pour les pigistes de Groupe TAKATAK", es: "Para los freelancers de Groupe TAKATAK" },
    links: [
      // There is no freelancer area yet (the old /dashboard/freelancer/* links were 404s): applications go to the team.
      { to: "/freelancers", label: { en: "Become a freelancer", fr: "Devenir pigiste", es: "Hacerse freelancer" } },
    ],
  },
  {
    title: { en: "Business Solutions", fr: "Solutions d'affaires", es: "Soluciones empresariales" },
    links: [
      // The TAKATAK core, in the owner's order (src/lib/website/core-categories.ts).
      { to: "/services/websites", label: { en: "Websites", fr: "Sites web", es: "Sitios web" } },
      { to: "/domain", label: { en: "Domains", fr: "Domaines", es: "Dominios" } },
      { to: "/hosting", label: { en: "Hosting", fr: "Hébergement", es: "Alojamiento" } },
      { to: "/monitoring", label: { en: "Website Monitoring", fr: "Surveillance de sites web", es: "Supervisión de sitios web" } },
      { to: "/services/marketing", label: { en: "Marketing & ads", fr: "Marketing et publicité", es: "Marketing y publicidad" } },
      { to: "/services/social-media", label: { en: "Social media", fr: "Réseaux sociaux", es: "Redes sociales" } },
      { to: "/services/local-listings", label: { en: "Local listings", fr: "Fiches locales", es: "Fichas locales" } },
      { to: "/seo", label: { en: "SEO TAKATAK", fr: "SEO TAKATAK", es: "SEO TAKATAK" } },
      { to: "/foodhub", label: { en: "Food Hub", fr: "Food Hub", es: "Food Hub" } },
      { to: "/clover", label: { en: "Clover suite", fr: "Suite Clover", es: "Suite Clover" } },
      { to: "/services/reviews", label: { en: "Reviews & reputation", fr: "Avis et réputation", es: "Reseñas y reputación" } },
      { to: "/services/ai-studio", label: { en: "AI Studio", fr: "AI Studio", es: "AI Studio" } },
      { to: "/takbot", label: { en: "TAKATAK AI", fr: "TAKATAK IA", es: "TAKATAK IA" } },
      { to: "/services/billing", label: { en: "Billing & invoicing", fr: "Facturation", es: "Facturación" } },
      { to: "/services/voip", label: { en: "Business phone · MIMT", fr: "Téléphonie d'affaires · MIMT", es: "Telefonía empresarial · MIMT" } },
    ],
  },
  {
    title: { en: "Company", fr: "Entreprise", es: "Empresa" },
    links: [
      { to: "/about", label: { en: "About TAKATAK", fr: "À propos de TAKATAK", es: "Acerca de TAKATAK" } },
      { to: "/contact", label: { en: "Contact", fr: "Nous joindre", es: "Contacto" } },
      // Shown once src/lib/website/owned-brands.ts lists a confirmed brand.
      ...(hasOwnedBrands ? [{ to: "/ecosystem", label: { en: "Our brands", fr: "Nos marques", es: "Nuestras marcas" } }] : []),
      { to: "/deals", label: { en: "Today's Deals", fr: "Offres du jour", es: "Ofertas del día" } },
      { to: "/login", label: { en: "Sign in", fr: "Connexion", es: "Iniciar sesión" } },
      { to: "/register", label: { en: "Get started", fr: "Commencer", es: "Empezar" } },
      { to: "/privacy-manager", label: { en: "Privacy manager", fr: "Gestion de la confidentialité", es: "Gestión de la privacidad" } },
      { to: "/terms", label: { en: "Terms of Service", fr: "Conditions d'utilisation", es: "Condiciones de uso" } },
      { to: "/privacy", label: { en: "Privacy Policy", fr: "Politique de confidentialité", es: "Política de privacidad" } },
    ],
  },
];

const POSITIONING: Bi = { en: brand.positioning, fr: "Des services en ligne gérés pour les entreprises en croissance.", es: "Servicios en línea gestionados para empresas en crecimiento." };

export function SiteFooter() {
  const { tx } = useLanguage();
  return (
    <footer className="brand-dark border-t border-border mt-24 relative">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px"
        style={{ background: "linear-gradient(90deg, transparent, var(--brand-accent-cyan), var(--brand-accent-violet), transparent)" }}
      />
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-10">
          <div className="col-span-2 md:col-span-1">
            <p className="flex items-center gap-1.5">
              <TakatakLogo />
            </p>
            <p className="mt-3 text-sm text-muted-foreground max-w-xs">{tx(POSITIONING)}</p>
            <p className="mt-6 text-xs text-muted-foreground">{brand.supportEmail}</p>
          </div>
          {cols.map((col) => (
            <div key={col.title.en}>
              <h2 className="text-sm font-semibold mb-4">{tx(col.title)}</h2>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {col.links.map((link) => {
                  const linkProps = { to: link.to, ...(link.params ? { params: link.params as never } : {}), ...(link.hash ? { hash: link.hash } : {}) };
                  return (
                    <li key={`${col.title.en}-${link.label.en}`}>
                      {link.to.startsWith("mailto:") ? (
                        <a href={link.to} className="hover:text-foreground transition-colors">
                          {tx(link.label)}
                        </a>
                      ) : (
                        <Link {...linkProps} className="hover:text-foreground transition-colors">
                          {tx(link.label)}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-border mt-12 pt-8 flex flex-col sm:flex-row gap-3 justify-between text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {brand.legalName}. {brand.domain}
          </p>
          <p>{tx(POSITIONING)}</p>
          <nav aria-label={tx({ en: "Homepage language", fr: "Langue de la page d'accueil", es: "Idioma de la página de inicio" })} className="flex gap-4">
            {/* Full document navigation also refreshes the root HTML language and server metadata. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/?lang=fr" hrefLang="fr-CA" lang="fr" className="hover:text-foreground">Français</a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/?lang=en" hrefLang="en-CA" lang="en" className="hover:text-foreground">English</a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/?lang=es" lang="es" className="hover:text-foreground">Español</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
