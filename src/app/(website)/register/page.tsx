import { TriangleAlert } from "lucide-react";
import { Link } from "@/lib/website/nav";
import { LocalText } from "@/components/auth/local-text";
import { EmailGoogleAuthForm } from "@/components/auth/email-google-auth-form";
import { Suspense } from "react";
import { SignupPromoPanel } from "@/components/website/promotions/SignupPromoPanel";
import { PlanCarryOver } from "@/components/website/funnel/PlanCarryOver";
import { isSupabaseConfigured } from "@/lib/auth/env";
import { sanitizeNextPath } from "@/lib/security/safe-redirect";

export const metadata = {
  title: "Créer un compte · Create account",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const configured = isSupabaseConfigured();
  const next = sanitizeNextPath((await searchParams).next);

  return (
    // On phones the form comes first, the 10 % panel under it (owner, 2026-11-30); side by side on large screens.
    <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-8 px-4 py-16 lg:grid-cols-[1fr_1.1fr]">
      <div className="order-2 lg:order-1">
        <SignupPromoPanel />
      </div>
      <div className="order-1 rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)] lg:order-2">
        <h1 className="text-2xl font-bold text-foreground"><LocalText fr="Commencez avec TAKATAK" en="Start with TAKATAK" /></h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <LocalText
            fr="Créez votre compte TAKATAK avec un code envoyé à votre courriel, ou continuez avec Google."
            en="Create your TAKATAK account with a code sent to your email, or continue with Google."
          />
        </p>
        <div className="mt-6">
          <PlanCarryOver />
          {configured ? (
            <Suspense>
              <EmailGoogleAuthForm mode="register" nextPath={next} />
            </Suspense>
          ) : (
            <div className="space-y-3 text-center">
              <TriangleAlert className="mx-auto h-6 w-6 text-warning" />
              <p className="text-sm font-medium text-foreground">
                <LocalText fr="La connexion n’est pas configurée" en="Authentication is not configured" />
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <LocalText
                  fr="Ajoutez l’URL publique et la clé anonyme Supabase, puis redémarrez le serveur de développement."
                  en="Add the Supabase public URL and anonymous key to your local environment, then restart the development server."
                />
              </p>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <LocalText fr="Vous avez déjà un compte ?" en="Already have an account?" />{" "}
          <Link to={next === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(next)}`} className="text-primary underline underline-offset-2">
            <LocalText fr="Se connecter" en="Sign in" />
          </Link>
        </p>
      </div>
    </div>
  );
}
