import { StudioGeneratorScreen } from "@/components/ai-studio/studio-generator-screen";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function CampaignBuilderPage() {
  const say = await accountSay();
  return (
    <StudioGeneratorScreen
      title={say("Planificateur de campagnes · Campaign builder")}
      subtitle={say("Un plan de campagne de 4 semaines : objectif, public, message clé et calendrier de publications. Le plan est gardé comme brouillon ; rien n’est programmé ni publié · A 4-week campaign plan: objective, audience, key message and a post calendar. Saved as a draft; nothing is scheduled or published.")}
      purpose={say("Plans de campagne, calendriers de contenu et idées de publications pour votre entreprise · Campaign plans, content calendars and post ideas for your business.")}
      kinds={["campaign_plan"]}
      formTitle={say("Bâtir un plan de campagne · Build a campaign plan")}
      goalLabel={say("Objectif de la campagne · Campaign goal")}
      goalPlaceholder={say("ex. : plus de clients le midi en décembre · e.g. more lunch customers in December")}
      contextPlaceholder={say("Type d’entreprise, offre, dates, public visé… · Business type, offer, dates, target audience…")}
    />
  );
}
