// All TAKATAK tools. The everyday screens are native; the specialist tools open the secure TAKATAK dashboard in an
// in-app browser until each one is rebuilt natively (owner decision 2026-11-21: native core first, the rest in rounds).
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Card, Eyebrow, Notice, Row, Screen } from '../../components/ui';
import type { IconName } from '../../components/Icon';
import { SITE_ORIGIN } from '../../lib/config';
import { useSession } from '../../lib/session';
import { colors, type } from '../../lib/theme';
import { useLanguage } from '../../lib/language';

type Tool = { title: string; subtitle: string; icon: IconName; href?: string; native?: '/invoices' | '/leads' | '/web' | '/team'; need?: 'invoices' | 'dashboard' | 'team' };
const getGroups = (t: (french: string, english: string) => string): { title: string; tools: Tool[] }[] => [
  { title: t('Croissance', 'Growth'), tools: [
    { title: t('Réseaux sociaux', 'Social media'), subtitle: t('Publications, approbations, statistiques', 'Posts, approvals and analytics'), icon: 'users', href: '/dashboard/social' },
    { title: t('Publicité TAKATAK ADS', 'TAKATAK ADS'), subtitle: t('Campagnes et résultats', 'Campaigns and results'), icon: 'megaphone', href: '/dashboard/advertising' },
    { title: t('Avis et réputation', 'Reviews and reputation'), subtitle: t('Lire et répondre aux avis', 'Read and respond to reviews'), icon: 'star', href: '/dashboard/growth/reviews' },
    { title: t('Demandes reçues', 'Enquiries'), subtitle: t('Prospects du site et des formulaires', 'Leads from your website and forms'), icon: 'inbox', native: '/leads', need: 'dashboard' },
    { title: t('Référencement local', 'Local listings'), subtitle: t('Fiches et citations', 'Business profiles and citations'), icon: 'pin', href: '/dashboard/local-listings' },
    { title: 'SEO', subtitle: t('Mots-clés, liens, occasions', 'Keywords, links and opportunities'), icon: 'search', href: '/dashboard/seo' },
    { title: 'AI Studio', subtitle: t('Textes et visuels par IA', 'AI-generated copy and visuals'), icon: 'sparkle', href: '/dashboard/ai-studio' },
  ] },
  { title: 'Web', tools: [
    { title: t('Sites et domaines', 'Websites and domains'), subtitle: t('Domaines, sécurité HTTPS, renouvellements', 'Domains, HTTPS security and renewals'), icon: 'globe', native: '/web', need: 'dashboard' },
    { title: t('Mes sites Web', 'My websites'), subtitle: t('Surveillance et sauvegardes', 'Monitoring and backups'), icon: 'link', href: '/dashboard/web-hosting/websites' },
    { title: t('Hébergement', 'Hosting'), subtitle: t('Comptes, courriels, sécurité', 'Accounts, email and security'), icon: 'server', href: '/dashboard/hosting' },
  ] },
  { title: t('Commerce', 'Commerce'), tools: [
    { title: 'Food Hub', subtitle: t('Commandes, menus, versements', 'Orders, menus and payouts'), icon: 'food', href: '/dashboard/food-hub' },
    { title: t('Téléphone d’affaires', 'Business phone'), subtitle: t('Lignes et appels', 'Lines and calls'), icon: 'phone', href: '/dashboard/voip' },
  ] },
  { title: t('Administration', 'Administration'), tools: [
    { title: t('Factures', 'Invoices'), subtitle: t('Vos factures TAKATAK', 'Your TAKATAK invoices'), icon: 'receipt', native: '/invoices', need: 'invoices' },
    { title: t('Rapports', 'Reports'), subtitle: t('Rapports mensuels et sur mesure', 'Monthly and custom reports'), icon: 'chart', href: '/dashboard/reports' },
    { title: t('Fichiers', 'Files'), subtitle: t('Documents partagés avec l’équipe', 'Documents shared with your team'), icon: 'folder', href: '/dashboard/files' },
    { title: t('Équipe et permissions', 'Team and permissions'), subtitle: t('Membres, rôles, invitations', 'Members, roles and invitations'), icon: 'users', native: '/team', need: 'team' },
    { title: t('Forfaits et paiement', 'Plans and billing'), subtitle: t('Abonnements et moyens de paiement', 'Subscriptions and payment methods'), icon: 'briefcase', href: '/dashboard/billing' },
    { title: t('Soutien', 'Support'), subtitle: t('Écrire à l’équipe TAKATAK', 'Contact the TAKATAK team'), icon: 'support', href: '/dashboard/support' },
  ] },
];

export default function Tools() {
  const { me } = useSession();
  const { t } = useLanguage();
  const groups = getGroups(t);
  const open = (t: Tool) => {
    if (t.native) { router.push(t.native); return; }
    WebBrowser.openBrowserAsync(`${SITE_ORIGIN}${t.href}`, { toolbarColor: colors.canvas, controlsColor: colors.accent });
  };
  return (
    <Screen>
      <Text style={[type.body, { color: colors.muted, marginBottom: 16 }]}>{t('Tous vos services TAKATAK. Les outils spécialisés s’ouvrent dans votre tableau de bord sécurisé, sans quitter l’app.', 'All your TAKATAK services. Specialist tools open in your secure dashboard without leaving the app.')}</Text>
      {groups.map(g => {
        const tools = g.tools.filter(t => !t.need || Boolean(me?.can[t.need]));
        return (
          <View key={g.title} style={{ marginBottom: 22 }}>
            <Eyebrow>{g.title}</Eyebrow>
            <Card style={{ paddingVertical: 4 }}>
              {tools.map((t, i) => <Row key={t.title} icon={t.icon} title={t.title} subtitle={t.subtitle} onPress={() => open(t)} last={i === tools.length - 1} />)}
            </Card>
          </View>
        );
      })}
      <Notice icon="info">{t('La première ouverture d’un outil Web peut vous demander de vous connecter sur takatak.ca avec le même courriel.', 'The first time you open a web tool, you may be asked to sign in to takatak.ca with the same email.')}</Notice>
    </Screen>
  );
}
