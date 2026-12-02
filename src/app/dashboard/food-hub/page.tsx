import CommandCenter from './command-center';
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Centre de commande — TAKATAK Food Hub · Command Center — TAKATAK Food Hub") };
}

// One screen for the whole business: orders from every app, sales, Clover, store status, alerts.
export default function FoodHubCommandCenterPage() {
  return <CommandCenter />;
}
