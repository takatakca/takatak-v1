import { redirect } from "next/navigation";

// Public support lives on /contact (form + support email); signed-in clients
// use /dashboard/support. This route exists so external links to /support
// never land on a 404.
export default function SupportRedirectPage() {
  redirect("/contact");
}
