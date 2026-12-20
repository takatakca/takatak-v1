"use client";

import { Link } from "@/lib/website/nav";
import { MARKETPLACE_CATEGORIES } from "@/lib/website/marketplace-categories";
import { categoryName } from "@/lib/website/marketplace-i18n";
import { useLanguage } from "@/lib/website/use-language";
import { SwipeRail } from "./SwipeRail";
import {
  Palette, Globe2, Smartphone, Layers, FileText, ListChecks,
  ClipboardList, Headphones, Share2, Megaphone, Search, Workflow,
  Bot, PenLine, Utensils, Image as ImageIcon, Store,
} from "lucide-react";

const ICONS: Record<string, typeof Palette> = {
  logo_design: Palette,
  website_design: Globe2,
  mobile_app_design: Smartphone,
  branding: Layers,
  business_card_design: FileText,
  page_layout: ListChecks,
  data_entry: ClipboardList,
  virtual_assistance: Headphones,
  social_media_content: Share2,
  online_advertising: Megaphone,
  seo_local_visibility: Search,
  automation_setup: Workflow,
  ai_tool_setup: Bot,
  content_writing: PenLine,
  menu_design: Utensils,
  flyer_design: ImageIcon,
  ecommerce_setup: Store,
};

export function MarketplaceCategoryGrid() {
  const { lang } = useLanguage();
  return (
    <SwipeRail label={{ fr: "Catégories, cartes côte à côte", en: "Categories, cards side by side" }} cardClassName="w-[58%] sm:w-[34%] lg:w-[23.5%]">
      {MARKETPLACE_CATEGORIES.map((c) => {
        const Icon = ICONS[c.slug] ?? Store;
        return (
          <Link
            key={c.slug}
            to="/marketplace/category/$slug"
            params={{ slug: c.slug }}
            className="group w-full rounded-xl border border-border bg-card p-4 hover:border-primary/50 hover:shadow-[var(--shadow-card)] transition-all"
          >
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-secondary group-hover:bg-primary/10 transition-colors">
              <Icon size={18} className="text-primary" aria-hidden />
            </div>
            <div className="mt-3 font-medium text-sm text-foreground">{categoryName(c.slug, c.name, lang)}</div>
            <div className="mt-1 text-xs text-muted-foreground">{lang === "fr" ? "Voir les forfaits →" : "Browse packages →"}</div>
          </Link>
        );
      })}
    </SwipeRail>
  );
}