import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { Link } from "@/lib/website/nav";
import { LocalText } from "@/components/auth/local-text";
import { OtpForm } from "@/components/auth/otp-form";
import { authPageNavigation, type AuthPageQuery } from "@/lib/security/safe-redirect";

export const metadata = {
  title: "Entrez votre code · Enter your code",
  robots: { index: false, follow: false },
};

function OtpLoadingState() {
  return (
    <div className="flex min-h-48 items-center justify-center" role="status">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <LocalText fr="Chargement…" en="Loading…" />
      </div>
    </div>
  );
}

export default async function OtpPage({ searchParams }: { searchParams: Promise<AuthPageQuery> }) {
  const { nextPath, loginHref } = authPageNavigation(await searchParams);
  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <div className="rounded-2xl border border-border bg-card p-8 shadow-[var(--shadow-card)]">
        <h1 className="text-2xl font-bold text-foreground">
          <LocalText fr="Entrez votre code à usage unique" en="Please enter the one-time password" />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <LocalText
            fr="Entrez le code à 6 chiffres que nous vous avons envoyé. Il expire dans 5 minutes."
            en="Enter the 6-digit code we sent you. It expires in 5 minutes."
          />
        </p>
        <div className="mt-6">
          <Suspense fallback={<OtpLoadingState />}>
            <OtpForm nextPath={nextPath} loginHref={loginHref} />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link to={loginHref} className="text-primary">
            <LocalText fr="Retour à la connexion" en="Return to sign in" />
          </Link>
        </p>
      </div>
    </div>
  );
}
