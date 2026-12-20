// Sign in or create an account with a code sent by email (same Supabase identity as takatak.ca).
import { useState } from 'react';
import { Linking, Text } from 'react-native';
import { Button, ErrorNote, Field, Screen } from '../components/ui';
import { CodeStep } from '../components/CodeStep';
import { api } from '../lib/api';
import { LINKS } from '../lib/config';
import { useSession } from '../lib/session';
import { colors, type } from '../lib/theme';
import { useLanguage } from '../lib/language';

export default function SignIn() {
  const { completeSignIn } = useSession();
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  const send = async () => {
    setBusy(true); setError(null);
    try {
      const isReview = await api.isReviewEmail(email.trim());
      setReview(isReview);
      if (!isReview) await api.requestCode(email.trim());
      setStep('code');
    } catch (e: any) { setError(e?.message ?? t('Envoi impossible.', 'Unable to send the code.')); } finally { setBusy(false); }
  };

  if (step === 'code') {
    return (
      <Screen>
        <CodeStep
          email={email.trim()}
          onVerify={async code => { await api.verifyCode(email.trim(), code); await completeSignIn(); }}
          onResend={async () => { if (!review) await api.requestCode(email.trim()); }}
          onBack={() => setStep('email')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Text style={type.display}>{t('Connexion', 'Sign in')}</Text>
      <Text style={[type.body, { marginTop: 8, marginBottom: 26, color: colors.muted }]}>{t('Entrez votre courriel. Nous vous envoyons un code à usage unique. Pas de mot de passe à retenir.', 'Enter your email. We will send you a one-time code. No password to remember.')}</Text>
      <Field label={t('Courriel', 'Email')} value={email} onChangeText={setEmail} placeholder={t('vous@entreprise.ca', 'you@business.ca')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" returnKeyType="send" onSubmitEditing={() => valid && send()} autoFocus />
      {error ? <ErrorNote message={error} /> : null}
      <Button title={t('Recevoir mon code', 'Send me a code')} icon="send" onPress={send} disabled={!valid} loading={busy} style={{ marginTop: 6 }} />
      <Text style={[type.small, { marginTop: 22, textAlign: 'center', fontSize: 12 }]}>
        {t('En continuant, vous acceptez les ', 'By continuing, you agree to TAKATAK’s ')}<Text style={{ color: colors.accent }} onPress={() => Linking.openURL(LINKS.terms)}>{t('conditions', 'Terms')}</Text>{t(' et la ', ' and ')}<Text style={{ color: colors.accent }} onPress={() => Linking.openURL(LINKS.privacy)}>{t('politique de confidentialité', 'Privacy Policy')}</Text>{t(' de TAKATAK.', '.')}
      </Text>
    </Screen>
  );
}
