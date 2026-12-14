// Account: who is signed in, active business, biometric lock, help and legal links, sign-out, data deletion.
import { useEffect, useState } from 'react';
import { Alert, Linking, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants from 'expo-constants';
import { Button, Card, Eyebrow, Row, Screen } from '../../components/ui';
import { LINKS } from '../../lib/config';
import { initials } from '../../lib/format';
import { useSession } from '../../lib/session';
import { colors, fonts, radius, type } from '../../lib/theme';
import { useLanguage } from '../../lib/language';

const ROLE: Record<string, string> = { owner: 'Propriétaire', admin: 'Administrateur', manager: 'Gestionnaire', member: 'Membre', viewer: 'Lecture seule', client: 'Client' };

export default function Account() {
  const { me, lockEnabled, setLockEnabled, signOut } = useSession();
  const { language, setLanguage, t } = useLanguage();
  const [bio, setBio] = useState<{ ok: boolean; face: boolean }>({ ok: false, face: false });

  useEffect(() => {
    (async () => {
      const [hardware, enrolled, kinds] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync(), LocalAuthentication.supportedAuthenticationTypesAsync(),
      ]).catch(() => [false, false, []] as const);
      const face = (kinds as number[]).includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
      setBio({ ok: Boolean(hardware && enrolled), face });
    })();
  }, []);

  const name = [me?.user.firstName, me?.user.lastName].filter(Boolean).join(' ') || me?.user.displayName || me?.user.email || t('Mon compte', 'My account');
  const role = (value: string) => ({ owner: t('Propriétaire', 'Owner'), admin: t('Administrateur', 'Administrator'), manager: t('Gestionnaire', 'Manager'), member: t('Membre', 'Member'), viewer: t('Lecture seule', 'View only'), client: t('Client', 'Client') }[value] ?? value);
  const biometricLabel = bio.face ? t('Verrouiller avec Face ID', 'Lock with Face ID') : t('Verrouiller avec l’empreinte', 'Lock with fingerprint');

  return (
    <Screen>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.displayBold, fontSize: 19, color: colors.white }}>{initials(name)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.heading} numberOfLines={1}>{name}</Text>
          <Text style={type.small} numberOfLines={1}>{me?.user.email}</Text>
        </View>
      </Card>

      <Eyebrow style={{ marginTop: 24 }}>{t('Entreprise', 'Business')}</Eyebrow>
      <Card style={{ paddingVertical: 4 }}>
        <Row icon="briefcase" title={me?.workspace?.name ?? t('Aucune entreprise choisie', 'No business selected')} subtitle={me?.workspace ? role(me.workspace.role) : t('Choisissez l’entreprise à afficher', 'Choose the business to view')}
          onPress={me && me.workspaces.length > 1 ? () => router.push('/workspaces') : undefined} last />
      </Card>

      <Eyebrow style={{ marginTop: 24 }}>{t('Sécurité', 'Security')}</Eyebrow>
      <Card style={{ paddingVertical: 4 }}>
        <Row icon="fingerprint" title={biometricLabel} subtitle={bio.ok ? t('Après une minute hors de l’app', 'After one minute away from the app') : t('Non configuré sur cet appareil', 'Not set up on this device')} last
          right={<Switch value={lockEnabled} disabled={!bio.ok} onValueChange={async on => {
            if (on) { const r = await LocalAuthentication.authenticateAsync({ promptMessage: t('Activer le verrouillage', 'Enable app lock') }); if (!r.success) return; }
            setLockEnabled(on);
          }} trackColor={{ true: colors.primary, false: colors.raised }} thumbColor={colors.white} />} />
      </Card>

      <Eyebrow style={{ marginTop: 24 }}>{t('Aide et informations', 'Help and information')}</Eyebrow>
      <Card style={{ paddingVertical: 4 }}>
        <Row icon="support" title={t('Soutien TAKATAK', 'TAKATAK support')} subtitle={t('Écrire à l’équipe', 'Contact the team')} onPress={() => Linking.openURL(LINKS.support)} />
        <Row icon="globe" title={t('Tableau de bord Web', 'Web dashboard')} subtitle="takatak.ca" onPress={() => Linking.openURL(LINKS.dashboard)} />
        <Row icon="shield" title={t('Confidentialité', 'Privacy')} onPress={() => Linking.openURL(LINKS.privacy)} />
        <Row icon="file" title={t('Conditions d’utilisation', 'Terms of use')} onPress={() => Linking.openURL(LINKS.terms)} last />
      </Card>

      <Eyebrow style={{ marginTop: 24 }}>{t('Langue', 'Language')}</Eyebrow>
      <Card style={{ flexDirection: 'row', gap: 10 }}>
        {(['fr', 'en'] as const).map(value => (
          <Button key={value} title={value === 'fr' ? 'Français' : 'English'} small variant={language === value ? 'primary' : 'secondary'} onPress={() => { void setLanguage(value); }} style={{ flex: 1 }} />
        ))}
      </Card>

      <Card style={{ paddingVertical: 4, marginTop: 24 }}>
        <Row icon="logout" title={t('Se déconnecter', 'Sign out')} tint={colors.accent} onPress={() => Alert.alert(t('Se déconnecter', 'Sign out'), t('Vous devrez entrer un nouveau code pour revenir.', 'You will need a new sign-in code to return.'), [{ text: t('Annuler', 'Cancel'), style: 'cancel' }, { text: t('Se déconnecter', 'Sign out'), style: 'destructive', onPress: signOut }])} />
        <Row icon="trash" title={t('Supprimer mon compte et mes données', 'Delete my account and data')} tint={colors.red} onPress={() => Linking.openURL(LINKS.deleteData)} last />
      </Card>

      <Text style={[type.small, { textAlign: 'center', marginTop: 24, fontSize: 12, color: colors.faint }]}>Groupe TAKATAK · {t('version', 'version')} {Constants.expoConfig?.version ?? ''}</Text>
    </Screen>
  );
}
