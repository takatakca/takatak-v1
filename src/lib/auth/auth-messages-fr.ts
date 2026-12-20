// French for the messages the sign-in forms show (from the email check, the
// sign-in API and the forms themselves). Applied where the message is
// displayed, so the sign-in logic and the API stay unchanged. A message not in
// this table is shown as it is.

const FRENCH: Record<string, string> = {
  "Email is required.": "Entrez votre courriel.",
  "Email address is too long.": "Cette adresse courriel est trop longue.",
  "Enter a valid email address.": "Entrez une adresse courriel valide.",
  "Invalid OTP recheck!": "Code invalide. Vérifiez-le et réessayez.",
  "That code has expired. Request a new one.": "Ce code a expiré. Demandez-en un nouveau.",
  "That code has expired. Request a new code.": "Ce code a expiré. Demandez-en un nouveau.",
  "The code is invalid or has expired.": "Le code est invalide ou expiré.",
  "That SMS code has expired. Request a new code.": "Ce code par texto a expiré. Demandez-en un nouveau.",
  "The SMS code is invalid or has expired.": "Le code par texto est invalide ou expiré.",
  "Your email was verified, but TAKATAK could not finalize your profile.": "Votre courriel est vérifié, mais TAKATAK n’a pas pu terminer votre profil.",
  "Your mobile was verified, but TAKATAK could not finalize your profile.": "Votre mobile est vérifié, mais TAKATAK n’a pas pu terminer votre profil.",
  "Too many attempts. Request a new code.": "Trop de tentatives. Demandez un nouveau code.",
  "This account has been disabled.": "Ce compte a été désactivé.",
  "The authentication service is not configured.": "Le service de connexion n’est pas configuré.",
  "Unable to start a session. Please try again.": "Impossible d’ouvrir la session. Réessayez.",
  "The verification service is temporarily unavailable.": "Le service de vérification est temporairement indisponible.",
  "Verification is already in progress. Please wait and try again.": "Une vérification est déjà en cours. Patientez, puis réessayez.",
  "OTP not requested": "Aucun code n’a été demandé.",
  "Email not found": "Courriel introuvable.",
  "Please enter all 6 digits": "Entrez les 6 chiffres.",
  "No contact info found. Please return to the login page.": "Aucune coordonnée trouvée. Retournez à la page de connexion.",
  "TAKATAK authentication is not configured.": "La connexion TAKATAK n’est pas configurée.",
  "Email or phone number is not found": "Courriel ou numéro de téléphone introuvable.",
  "Unable to resend the TAKATAK SMS code. Please try again.": "Impossible de renvoyer le code TAKATAK par texto. Réessayez.",
  "A network error occurred. Check your connection and try again.": "Erreur réseau. Vérifiez votre connexion et réessayez.",
  "The verification service returned an empty response.": "Le service de vérification n’a rien répondu. Réessayez.",
  "We sent a sign-in code to your email.": "Nous avons envoyé un code de connexion à votre courriel.",
  "Email sign-in is temporarily unavailable.": "La connexion par courriel est temporairement indisponible.",
  "The code could not be sent. Please try again.": "Le code n’a pas pu être envoyé. Réessayez.",
  "Too many code requests. Please wait a minute and try again.": "Trop de demandes de code. Attendez une minute, puis réessayez.",
  "The sign-in service could not be reached. Please try again in a moment.": "Le service de connexion est injoignable. Réessayez dans un instant.",
  "The request origin could not be verified.": "L’origine de la demande n’a pas pu être vérifiée.",
  "The TAKATAK identity could not be authorized.": "L’identité TAKATAK n’a pas pu être autorisée.",
  "The TAKATAK profile could not be synchronized.": "Le profil TAKATAK n’a pas pu être synchronisé.",
  "The TAKATAK profile service is temporarily unavailable.": "Le service des profils TAKATAK est temporairement indisponible.",
  "Phone or email is required": "Entrez un courriel ou un numéro de téléphone.",
  "Invalid request body.": "Demande invalide. Réessayez.",
  "Invalid request format.": "Demande invalide. Réessayez.",
  "The request is too large.": "La demande est trop volumineuse.",
};

/** The French version of a sign-in message, keeping any support reference. */
export function authMessageFr(message: string): string {
  const match = /^([\s\S]*?)(?: \(Reference: ([^)]+)\))?$/.exec(message);
  const base = (match?.[1] ?? message).trim();
  const reference = match?.[2];
  const french = FRENCH[base] ?? base;
  return reference ? `${french} (Référence : ${reference})` : french;
}
