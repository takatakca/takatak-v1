import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ShieldCheck } from "lucide-react";

import { LocalText } from "@/components/auth/local-text";
import { LegacyTransferRequestForm } from "@/components/website/transfer/LegacyTransferRequestForm";
import { PremiumMediaBand } from "@/components/website/refonte/PremiumSections";

export const metadata: Metadata = {
  title: "Transfert de domaine ou de site Web",
  description: "Ancien client ou nouveau client : demandez le transfert de votre domaine ou de votre site Web vers TAKATAK.",
  alternates: { canonical: "/transfert" },
};

export default function TransferRequestPage() {
  return (
    <main className="min-h-[70vh] bg-[#060D1F] px-4 py-12 text-[#F5F8FC] sm:px-6 lg:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-[#0B1B3D] px-4 py-2 text-sm text-[#29C3FF]">
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          GROUPE TAKATAK · <LocalText fr="Migration des services" en="Service migration" />
        </div>
        <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">
          <LocalText fr="Notre serveur a déménagé. Votre transfert commence ici." en="Our server has moved. Your transfer starts here." />
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-[#B8C4D3] sm:text-lg">
          <LocalText
            fr="Vous utilisiez notre ancienne plateforme? Remplissez ce formulaire pour demander le transfert de votre site Web, de votre domaine ou des deux vers TAKATAK.CA. Votre site actuel et vos courriels restent inchangés tant que la migration n’est pas approuvée."
            en="Were you on our former platform? Fill in this form to ask for your website, your domain or both to move to TAKATAK.CA. Your current site and email stay unchanged until the migration is approved."
          />
        </p>
        <div className="mt-10"><PremiumMediaBand photo="/photos/hero-cafe.webp" alt="Une femme sourit à son téléphone dans un café" videoKey="domains" focus="55% 40%" chip="Domaine ou site Web — vérification avant tout transfert" /></div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_270px]">
          <LegacyTransferRequestForm />
          <aside className="h-fit rounded-2xl border border-white/15 bg-[#0B1B3D] p-5">
            <ShieldCheck className="h-7 w-7 text-[#29C3FF]" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold"><LocalText fr="Sans interruption surprise" en="No surprise downtime" /></h2>
            <p className="mt-3 text-sm leading-7 text-[#B8C4D3]">
              <LocalText
                fr="Une demande n’est pas un transfert automatique. Notre équipe vérifie d’abord l’identité du titulaire, les services concernés, les modalités et les frais applicables. Aucun paiement n’est prélevé par ce formulaire."
                en="A request is not an automatic transfer. Our team first checks the owner’s identity, the services involved, the terms and the fees. This form takes no payment."
              />
            </p>
            <p className="mt-4 text-sm leading-7 text-[#B8C4D3]">
              <LocalText
                fr="Ne fournissez jamais de mot de passe, de code EPP, de clé API ou de données bancaires dans ce formulaire. Nous organiserons un canal sécurisé si nécessaire."
                en="Never give a password, EPP code, API key or banking details in this form. We will set up a secure channel if needed."
              />
            </p>
            <Link href="/login" className="mt-6 inline-flex text-sm font-semibold text-[#29C3FF] underline underline-offset-4">
              <LocalText fr="Déjà client? Accéder à TAKATAK" en="Already a client? Sign in to TAKATAK" />
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
