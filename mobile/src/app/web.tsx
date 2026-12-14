// Websites, domains and hosting for this business, with what needs attention first (expiring domains,
// DNS or certificate problems). Changing DNS or renewing stays on the website for now.
import { Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Badge, Button, Card, Empty, ErrorNote, Eyebrow, Loading, Notice, Screen } from '../components/ui';
import { Icon } from '../components/Icon';
import { api } from '../lib/api';
import { SITE_ORIGIN } from '../lib/config';
import { daysUntil, formatDate, statusOf } from '../lib/format';
import { useLanguage } from '../lib/language';
import { useData } from '../lib/useData';
import { useSession } from '../lib/session';
import { colors, type } from '../lib/theme';
import type { Domain } from '../lib/types';

const attention = (d: Domain) => {
  const left = daysUntil(d.expiresAt);
  return (left !== null && left <= 30 && !d.autoRenew) || statusOf(d.dns).tone === 'red' || statusOf(d.ssl).tone === 'red';
};

export default function Web() {
  const { me } = useSession();
  const { language, t } = useLanguage();
  const { data, error, loading, refreshing, refresh } = useData(() => api.web(), [me?.workspace?.id]);
  if (loading) return <Loading />;
  const domains = [...(data?.domains ?? [])].sort((a, b) => Number(attention(b)) - Number(attention(a)));
  const openWeb = (path: string) => WebBrowser.openBrowserAsync(`${SITE_ORIGIN}${path}`, { toolbarColor: colors.canvas, controlsColor: colors.accent });
  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {error ? <ErrorNote message={error} onRetry={refresh} /> : null}
      {data && !data.available ? <Notice icon="info">{t('Vos sites ne sont pas disponibles pour le moment. Réessayez plus tard.', 'Your websites are not available right now. Please try again later.')}</Notice> : null}
      {data?.available ? (
        <>
          <Eyebrow>{t('Domaines', 'Domains')}</Eyebrow>
          {!domains.length ? <Empty icon="globe" title={t('Aucun domaine', 'No domains')} text={t('Vos noms de domaine TAKATAK apparaîtront ici.', 'Your TAKATAK domain names will appear here.')} /> : null}
          {domains.map(d => {
            const s = statusOf(d.status, language);
            const left = daysUntil(d.expiresAt);
            const warn = attention(d);
            return (
              <Card key={d.id} style={{ marginBottom: 12 }} accent={warn}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.heading} numberOfLines={1}>{d.name}</Text>
                    {d.brand ? <Text style={[type.small, { marginTop: 3 }]} numberOfLines={1}>{d.brand}</Text> : null}
                  </View>
                  <Badge label={s.label} tone={s.tone} />
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  <Badge label={`DNS: ${statusOf(d.dns, language).label}`} tone={statusOf(d.dns, language).tone} />
                  <Badge label={`${t('Sécurité HTTPS', 'HTTPS security')}: ${statusOf(d.ssl, language).label}`} tone={statusOf(d.ssl, language).tone} />
                </View>
                {d.expiresAt ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
                    <Icon name="clock" size={15} color={warn ? colors.red : colors.faint} />
                    <Text style={[type.small, warn && left !== null && left <= 30 ? { color: colors.red } : null]}>
                      {d.autoRenew ? t('Renouvellement automatique le ', 'Auto-renews on ') : t('Expire le ', 'Expires on ')}{formatDate(d.expiresAt, language)}{left !== null && left >= 0 && left <= 60 ? ` (${language === 'fr' ? `dans ${left} j` : `in ${left} days`})` : ''}
                    </Text>
                  </View>
                ) : null}
              </Card>
            );
          })}
          <Eyebrow style={{ marginTop: 10 }}>{t('Hébergement', 'Hosting')}</Eyebrow>
          {!data.hosting.length ? <Empty icon="server" title={t('Aucun hébergement', 'No hosting plans')} text={t('Vos forfaits d’hébergement apparaîtront ici.', 'Your hosting plans will appear here.')} /> : null}
          {data.hosting.map(h => {
            const s = statusOf(h.server || h.status, language);
            return (
              <Card key={h.id} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={type.heading} numberOfLines={1}>{h.plan}</Text>
                    <Text style={[type.small, { marginTop: 3 }]} numberOfLines={1}>{[h.domain, h.brand].filter(Boolean).join(' · ')}</Text>
                  </View>
                  <Badge label={s.label} tone={s.tone} />
                </View>
                {h.renewsAt ? <Text style={[type.small, { marginTop: 10 }]}>{t('Renouvellement le ', 'Renews on ')}{formatDate(h.renewsAt, language)}</Text> : null}
              </Card>
            );
          })}
        </>
      ) : null}
      <Button title={t('Gérer DNS et renouvellements sur takatak.ca', 'Manage DNS and renewals on takatak.ca')} variant="ghost" onPress={() => openWeb('/dashboard/web-hosting/domains')} style={{ marginTop: 6 }} />
    </Screen>
  );
}
