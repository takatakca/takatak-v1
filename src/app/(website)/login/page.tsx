import { Suspense } from "react";
import { TriangleAlert } from "lucide-react";
import { Link } from "@/lib/website/nav";
import { LocalText } from "@/components/auth/local-text";
import { EmailGoogleAuthForm } from "@/components/auth/email-google-auth-form";
import { isSupabaseConfigured } from "@/lib/auth/env";
import { authPageNavigation, type AuthPageQuery } from "@/lib/security/safe-redirect";

export const metadata = {
  title: "Connexion · Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<AuthPageQuery & { error?: string | string[] }> }) {
  const configured = isSupabaseConfigured();
  const query = await searchParams;
  const { error } = query;
  const { nextPath, registerHref } = authPageNavigation(query);
  const invalidInvitation = error === "invitation_token_missing" || error === "invalid_invitation_link";

  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-2xl font-bold text-foreground"><LocalText fr="Bon retour" en="Welcome back" /></h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <LocalText
            fr="Connectez-vous avec un code envoyé à votre courriel, ou continuez avec Google. Aucun mot de passe."
            en="Sign in with a code sent to your email, or continue with Google. No password needed."
          />
        </p>
        {invalidInvitation && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            <LocalText
              fr="Le lien d’invitation est incomplet ou invalide. Demandez un nouveau lien à la personne qui vous a invité."
              en="The invitation link is incomplete or invalid. Ask the person who invited you for a new link."
            />
          </p>
        )}
        <div className="mt-6">
          {configured ? (
            <Suspense>
              <EmailGoogleAuthForm mode="login" nextPath={nextPath} />
            </Suspense>
          ) : (
            <div className="space-y-3 text-center">
              <TriangleAlert className="mx-auto h-6 w-6 text-warning" />
              <p className="text-sm font-medium text-foreground">
                <LocalText fr="Connexion pas encore configurée" en="Auth not configured yet" />
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <LocalText
                  fr="Les variables Supabase manquent. Ajoutez-les puis redémarrez le serveur de développement."
                  en="Supabase environment variables are missing. Add them locally, then restart the development server."
                />
              </p>
            </div>
          )}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <LocalText fr="Nouveau chez TAKATAK ?" en="New to TAKATAK?" />{" "}
          <Link to={registerHref} className="text-primary">
            <LocalText fr="Créer un compte" en="Create an account" />
          </Link>
        </p>
      </div>
    </div>
  );
}
