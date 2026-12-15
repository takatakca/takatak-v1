import { redirect } from "next/navigation";
import { authPageNavigation, type AuthPageQuery } from "@/lib/security/safe-redirect";

export default async function SignupRedirectPage({ searchParams }: { searchParams: Promise<AuthPageQuery> }) {
  const { registerHref } = authPageNavigation(await searchParams);
  redirect(registerHref);
}
