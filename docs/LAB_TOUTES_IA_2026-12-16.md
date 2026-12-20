# Lab TAKATAK — toutes les IA connectées — 2026-12-16 (Taktak)

Ordre Matt 2026-12-16 08:53 EST : pas juste Grok/ChatGPT/Anthropic, toutes les IA disponibles, voir l'ensemble, inscrire ça-ça-ça à faire et le faire. Aucune clé exposée (noms seulement), aucun paiement, aucun courriel.

## Cause trouvée
- Lab = Open WebUI 0.13.5, lab.takatak.ca, service Coolify open-webui ws057n5i2qjt2kv1thxnajfc.
- Il n'avait que 10 connexions, OpenRouter désactivé, aucun préfixe fournisseur, modèle Gemini périmé (gemini-2.5-flash refusé « no longer available »), modèle Groq absent (llama-3.3-70b-versatile 404), et Anthropic sans header anthropic-workspace-id (400 « not scoped to a workspace ») alors que ANTHROPIC_WORKSPACE_ID existe dans takatak-v1.
- Config persistante en base : les env seuls ne suffisaient pas. Corrigé : ENABLE_PERSISTENT_CONFIG=false + RESET_CONFIG_ON_START=true, redémarrage Coolify, /health 200 {"status":true}, racine 200, /api/config 200, signup fermé. /api/models 401 sans session (normal) : confirmation visuelle admin = Matt connecté au Lab.

## Connectés au Lab maintenant : 17 connexions, 16 actives + 1 inscrite désactivée
Préfixes fournisseur dans le sélecteur. Clés reprises de takatak-v1 Coolify (noms) : OPENAI_API_KEY, XAI_API_KEY, ANTHROPIC_API_KEY + ANTHROPIC_WORKSPACE_ID (header), GEMINI_API_KEY, MISTRAL_API_KEY, GROQ_API_KEY, TOGETHER_API_KEY, CEREBRAS_API_KEY, COHERE_API_KEY, OPENROUTER_API_KEY, DEEPSEEK_API_KEY, MOONSHOT_API_KEY, ZAI_API_KEY, SAMBANOVA_API_KEY, DEEPINFRA_API_KEY, OLLAMA_API_KEY, PERPLEXITY_API_KEY.
Nouveaux au Lab : DeepSeek, Moonshot/Kimi, ZAI/GLM, SambaNova, DeepInfra, Ollama Cloud, Perplexity (désactivé, voir blocage), OpenRouter réactivé.

## Tests réels 2026-12-16 (chat « Reply OK », max 8-16 tokens)
RÉPONDENT : Anthropic claude-haiku-5-5 200 OK (avec header workspace), Gemini models/gemini-3.5-flash-lite 200 OK, Mistral mistral-large-latest 200, Together moonshotai/Kimi-K3 200, Cerebras gpt-oss-120b 200, Cohere command-a-03-2025 200 OK, SambaNova gpt-oss-120b 200.
CLÉ VALIDE (/models 200) MAIS CRÉDIT 0 — recharge = geste argent Matt par fournisseur : OpenAI 429 insufficient_quota « no credits remaining », xAI Grok 402 crédits/spending limit, OpenRouter 402 insufficient credits, DeepSeek 402 insufficient balance, Moonshot 429 compte suspendu solde, ZAI 429 insufficient balance, DeepInfra 402 positive balance required, Ollama 402 add usage credits.
GROQ : clé valide /models 200 (11 modèles), ancien modèle absent ; modèles corrigés openai/gpt-oss-120b, qwen/qwen3.8-27b, openai/gpt-oss-20b (chat non retesté après correction).
PERPLEXITY : inscrit désactivé — chat/completions 403 « Sonar is now the Agent API, use /v1/responses », incompatible Open WebUI actuel ; reste dans TAK-TAK via Agent API.

## Média / voix / autres IA (clés présentes takatak-v1, pas des connexions texte Lab)
STABILITY_API_KEY présent, balance 200 = 25 crédits. ELEVENLABS_API_KEY présent, subscription 200 tier payg, 0/10000 caractères. DEEPGRAM_API_KEY présent, projects 200. RUNWAYML_API_SECRET présent, organization 200. HEYGEN_API_KEY présent, endpoint quota retiré 410 (à migrer /v3/users/me). ASSEMBLYAI_API_KEY, LUMA_API_KEY, IDEOGRAM_API_KEY, BFL_API_KEY, MUREKA_API_KEY, TWELVELABS_API_KEY, REVID_API_KEY présents (non testés génération, aucun coût engagé).
Sans clé/code : Fireworks (aucune clé), Alibaba Qwen (clé jamais reçue, entrée sécurisée 2026-12-04), Midjourney/Suno (pas d'API publique utilisable).

## À faire inscrit (ça-ça-ça)
1. Matt : recharges par item si voulu — OpenAI, xAI, OpenRouter, DeepSeek, Moonshot, ZAI, DeepInfra, Ollama. Sans recharge, ils sont connectés mais répondent erreur crédit, jamais cachés.
2. Matt connecté Lab admin : confirmer visuellement les 16 préfixes + tester anthropic.claude-sonnet-5-5 (modèle par défaut posé).
3. Perplexity : adaptateur Agent API /v1/responses ou montée Open WebUI.
4. HeyGen : migrer l'appel quota /v3/users/me dans takatak-v1.
5. Qwen/Fireworks : clé par entrée sécurisée si Matt les veut.
6. Dashboard TAKATAK Lab : afficher ce statut fournisseur par fournisseur (répond / crédit 0 / incompatible), jamais « connecté » sans test.

— Taktak
