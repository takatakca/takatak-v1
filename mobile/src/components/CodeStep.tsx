// Second step of sign-in and sign-up: the 6-digit code received by email. Auto-fills from the keyboard suggestion.
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Button, ErrorNote, success } from './ui';
import { colors, fonts, radius, type } from '../lib/theme';
import { useLanguage } from '../lib/language';

export function CodeStep({ email, onVerify, onResend, onBack }: { email: string; onVerify: (code: string) => Promise<void>; onResend: () => Promise<void>; onBack: () => void }) {
  const { t } = useLanguage();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  const verify = async (value = code) => {
    if (value.length < 6) return;
    setBusy(true); setError(null);
    try { await onVerify(value); success(); } catch (e: any) { setError(e?.message ?? t('Code refusé.', 'Code was not accepted.')); } finally { setBusy(false); }
  };

  return (
    <View>
      <Text style={type.title}>{t('Vérifiez vos courriels', 'Check your email')}</Text>
      <Text style={[type.body, { marginTop: 8 }]}>{t('Nous avons envoyé un code à 6 chiffres à ', 'We sent a 6-digit code to ')}<Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{email}</Text>.</Text>
      <TextInput
        value={code}
        onChangeText={v => { const digits = v.replace(/\D/g, '').slice(0, 6); setCode(digits); if (digits.length === 6) verify(digits); }}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        accessibilityLabel={t('Code à 6 chiffres', '6-digit code')}
        placeholder="••••••"
        placeholderTextColor={colors.faint}
        style={{ marginTop: 24, height: 64, borderWidth: 1.5, borderColor: colors.lineStrong, borderRadius: radius.md, backgroundColor: colors.surface, textAlign: 'center', fontSize: 30, letterSpacing: 12, fontFamily: fonts.semibold, color: colors.ink }}
      />
      {error ? <ErrorNote message={error} /> : null}
      <Button title={t('Confirmer', 'Confirm')} onPress={() => verify()} loading={busy} disabled={code.length < 6} style={{ marginTop: 18 }} />
      <Button title={resent ? t('Code renvoyé', 'Code sent again') : t('Renvoyer le code', 'Resend code')} variant="ghost" disabled={resent} onPress={async () => { try { await onResend(); setResent(true); } catch (e: any) { setError(e?.message); } }} style={{ marginTop: 6 }} />
      <Button title={t('Changer d’adresse', 'Change email address')} variant="ghost" onPress={onBack} />
      <Text style={[type.small, { textAlign: 'center', marginTop: 8 }]}>{t('Le code expire après quelques minutes. Pensez à vérifier vos indésirables.', 'The code expires after a few minutes. Check your spam folder if needed.')}</Text>
    </View>
  );
}
