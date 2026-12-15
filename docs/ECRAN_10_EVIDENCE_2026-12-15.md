# Écran 10 evidence register

15 December 2026 UTC · [Release assessment and prioritized actions](ECRAN_10_FINALIZATION_2026-12-15.md)

## Pull requests

GitHub searches returned 61 open proposals in V1, five in the backend and one in the legacy repository. All 67 SHAs matched remote pull refs. CI links show the workflow on each submitted head. Rerun required checks on the integrated revision.

I ran `git merge-tree --write-tree --name-only <main-sha> <head-sha>` against the applicable main in the assessment, even for stacked proposals. Of 39 conflicts, 26 involve only the worklog, six more involve documentation and seven reach code, tests or package manifests. The other 28 merged cleanly in this simulation. Earlier GitHub metadata reported 36 conflicts on its recorded bases.

Retain both dated entries for a worklog conflict, combine the history and run `npm run qa:handoff` in V1. Review other conflicts file by file. A clean result still requires content review, integration tests and a release decision. Keep drafts in review. Reconcile competing proposals before integrating one version.

| Repository and PR | Subject | Head | Draft | CI | Conflicts against main |
|---|---|---|---|---|---|
| [V1 #629](https://github.com/takatakca/takatak-v1/pull/629) | preserve unsubscribe and require per-topic confirmation | [`69495e15ce`](https://github.com/takatakca/takatak-v1/commit/69495e15ce8922c8904943963b438c722bc699b1) | Yes | [Passed · 49377565486](https://github.com/takatakca/takatak-v1/actions/runs/49377565486) | Clean |
| [V1 #628](https://github.com/takatakca/takatak-v1/pull/628) | dialog, mobile keyboard and performance hardening | [`1043aafd40`](https://github.com/takatakca/takatak-v1/commit/1043aafd406a83763388d21f4574079be76582db) | Yes | [Passed · 49382449137](https://github.com/takatakca/takatak-v1/actions/runs/49382449137) | Clean |
| [V1 #627](https://github.com/takatakca/takatak-v1/pull/627) | record live recovery evidence and Coolify 502 blocker | [`4be526f4e3`](https://github.com/takatakca/takatak-v1/commit/4be526f4e3bf5d7c496ae1ba72b561d2fd49693a) | Yes | [Passed · 49352993588](https://github.com/takatakca/takatak-v1/actions/runs/49352993588) | Clean |
| [V1 #625](https://github.com/takatakca/takatak-v1/pull/625) | isolate Google reviews by explicit brand mapping | [`04501f0e4c`](https://github.com/takatakca/takatak-v1/commit/04501f0e4c57734b5df8dd893aa40ed04694c401) | Yes | [Passed · 49469308000](https://github.com/takatakca/takatak-v1/actions/runs/49469308000) | Clean |
| [V1 #624](https://github.com/takatakca/takatak-v1/pull/624) | CRM workspace and brand isolation | [`196ccd4f1b`](https://github.com/takatakca/takatak-v1/commit/196ccd4f1b231cd50871aafc221fec3be1ac37a1) | Yes | [Failed · 49292873552](https://github.com/takatakca/takatak-v1/actions/runs/49292873552) | `WORKLOG.md` |
| [V1 #622](https://github.com/takatakca/takatak-v1/pull/622) | record 2026-12-14 production 503 recovery and blockers | [`c4f5a4a8fa`](https://github.com/takatakca/takatak-v1/commit/c4f5a4a8faf7eb132bed1cb7fb9dc423109b3fa0) | Yes | [Passed · 49290890225](https://github.com/takatakca/takatak-v1/actions/runs/49290890225) | `WORKLOG.md` |
| [V1 #619](https://github.com/takatakca/takatak-v1/pull/619) | add private audit snapshot CSV downloads | [`8ab15de469`](https://github.com/takatakca/takatak-v1/commit/8ab15de469b250bd05ab8256e4a355184bfd3498) | Yes | [Passed · 49289635447](https://github.com/takatakca/takatak-v1/actions/runs/49289635447) | `WORKLOG.md` |
| [V1 #617](https://github.com/takatakca/takatak-v1/pull/617) | show unavailable reads and reject stale workspace/brand context | [`2163957d65`](https://github.com/takatakca/takatak-v1/commit/2163957d65b3d9324ddbea28569b3c5f209c9cfa) | Yes | [Passed · 49279861452](https://github.com/takatakca/takatak-v1/actions/runs/49279861452) | Clean |
| [V1 #616](https://github.com/takatakca/takatak-v1/pull/616) (stacked) | restrict public readiness probes to attested HTTPS targets | [`0475107939`](https://github.com/takatakca/takatak-v1/commit/04751079391fed0675146f426e8cc7241655a8e8) | Yes | [Passed · 49279064728](https://github.com/takatakca/takatak-v1/actions/runs/49279064728) | `WORKLOG.md` |
| [V1 #615](https://github.com/takatakca/takatak-v1/pull/615) | show unavailable and unresolved brand states honestly | [`31a0817c38`](https://github.com/takatakca/takatak-v1/commit/31a0817c381d77acc634ebd3a79c466c7ab0c2da) | Yes | [Passed · 49279153244](https://github.com/takatakca/takatak-v1/actions/runs/49279153244) | Clean |
| [V1 #614](https://github.com/takatakca/takatak-v1/pull/614) | MIMT verified public key set | [`e97158ea07`](https://github.com/takatakca/takatak-v1/commit/e97158ea07d3eced8b0484c10be7582c3a4a2c8b) | No | [Failed · 49266703361](https://github.com/takatakca/takatak-v1/actions/runs/49266703361) | Clean |
| [V1 #610](https://github.com/takatakca/takatak-v1/pull/610) | real Spanish homepage and honest sitemap dates | [`2501cff1de`](https://github.com/takatakca/takatak-v1/commit/2501cff1de8b94da44b914d1770827ff4b53fdd9) | Yes | [Passed · 49376721326](https://github.com/takatakca/takatak-v1/actions/runs/49376721326) | Clean |
| [V1 #609](https://github.com/takatakca/takatak-v1/pull/609) | restrict development loopback origins to HTTP(S) | [`117c4fd962`](https://github.com/takatakca/takatak-v1/commit/117c4fd962b1e41b60895cedabe7680a9ce4b3da) | Yes | [Passed · 49236359288](https://github.com/takatakca/takatak-v1/actions/runs/49236359288) | `WORKLOG.md` |
| [V1 #608](https://github.com/takatakca/takatak-v1/pull/608) | keep monthly report page reads side-effect free | [`487d2d25d4`](https://github.com/takatakca/takatak-v1/commit/487d2d25d420ea5cfb7f0bc4deaa72cfc0b48e0f) | Yes | [Passed · 49247735068](https://github.com/takatakca/takatak-v1/actions/runs/49247735068) | Clean |
| [V1 #607](https://github.com/takatakca/takatak-v1/pull/607) | preserve conversion provenance and date integrity | [`7d60f0e942`](https://github.com/takatakca/takatak-v1/commit/7d60f0e942b6d3e61b2c360b7873a06a32627b42) | Yes | [Passed · 49226364483](https://github.com/takatakca/takatak-v1/actions/runs/49226364483) | `WORKLOG.md` |
| [V1 #606](https://github.com/takatakca/takatak-v1/pull/606) | bilingual French/English native experience | [`372cd8bd3e`](https://github.com/takatakca/takatak-v1/commit/372cd8bd3e3166e242db96652983be3ce5b2291f) | Yes | [Passed · 49221678190](https://github.com/takatakca/takatak-v1/actions/runs/49221678190) | `WORKLOG.md` |
| [V1 #605](https://github.com/takatakca/takatak-v1/pull/605) | align inbox claims with verified channel coverage | [`ba75b9e32c`](https://github.com/takatakca/takatak-v1/commit/ba75b9e32c301b729ef599e1be4c576408ebd344) | Yes | [Passed · 49214400503](https://github.com/takatakca/takatak-v1/actions/runs/49214400503) | `WORKLOG.md` |
| [V1 #604](https://github.com/takatakca/takatak-v1/pull/604) | Evidence for analytics conversions | [`9bfddf1fdf`](https://github.com/takatakca/takatak-v1/commit/9bfddf1fdfa6abd6e70ca9809033b10e71e60521) | Yes | [Failed · 49213765470](https://github.com/takatakca/takatak-v1/actions/runs/49213765470) | `WORKLOG.md` |
| [V1 #603](https://github.com/takatakca/takatak-v1/pull/603) | separate container liveness from dependency readiness on current main | [`94fd9708d7`](https://github.com/takatakca/takatak-v1/commit/94fd9708d7a874cf43d8dc637e2b945a38b19a48) | Yes | [Passed · 49205460674](https://github.com/takatakca/takatak-v1/actions/runs/49205460674) | Clean |
| [V1 #602](https://github.com/takatakca/takatak-v1/pull/602) | clear stale model catalogue after failed refresh | [`ba841cb6e2`](https://github.com/takatakca/takatak-v1/commit/ba841cb6e208d4155998d5976366571992431314) | Yes | [Passed · 49204372540](https://github.com/takatakca/takatak-v1/actions/runs/49204372540) | `WORKLOG.md` |
| [V1 #601](https://github.com/takatakca/takatak-v1/pull/601) | sonder publiquement le Lab en lecture seule | [`9bc9edc398`](https://github.com/takatakca/takatak-v1/commit/9bc9edc398bd550471a3f34c462c07c271e46b0b) | No | [Passed · 49201643948](https://github.com/takatakca/takatak-v1/actions/runs/49201643948) | `WORKLOG.md` |
| [V1 #600](https://github.com/takatakca/takatak-v1/pull/600) | protéger les relais TAK-TAK et Perplexity pendant la finalisation du Lab | [`72f66e46d3`](https://github.com/takatakca/takatak-v1/commit/72f66e46d343f86b398340de64220a70a084c4f6) | No | [Passed · 49132680427](https://github.com/takatakca/takatak-v1/actions/runs/49132680427) | `WORKLOG.md` |
| [V1 #596](https://github.com/takatakca/takatak-v1/pull/596) | Inventory pilot, dashboard and Upmind linking | [`af6b7d997d`](https://github.com/takatakca/takatak-v1/commit/af6b7d997de6fec47693460d5fd0380190cffac2) | No | Unverified | `WORKLOG.md`, `docs/AGENT_HANDOFF.md`, `docs/PROJECT_STATUS.md` |
| [V1 #595](https://github.com/takatakca/takatak-v1/pull/595) | reconcile customer resolver with main 9ab5e0cc | [`85d4b44df4`](https://github.com/takatakca/takatak-v1/commit/85d4b44df4cefbc4b778681f537336c825fd03a3) | Yes | [Passed · 49057091873](https://github.com/takatakca/takatak-v1/actions/runs/49057091873) | `scripts/resolve-customer-intelligence-baseline.mjs`, `scripts/verify-customer-intelligence-baseline-resolver.mjs` |
| [V1 #594](https://github.com/takatakca/takatak-v1/pull/594) | revalidate restored history on main 9ab5e0cc | [`2c1539c47d`](https://github.com/takatakca/takatak-v1/commit/2c1539c47d43d7190b0d9f24027704c212fa7fca) | Yes | [Passed · 49069910586](https://github.com/takatakca/takatak-v1/actions/runs/49069910586) | Clean |
| [V1 #593](https://github.com/takatakca/takatak-v1/pull/593) | reconcile #578 guard with main 9ab5e0cc | [`5097d328dd`](https://github.com/takatakca/takatak-v1/commit/5097d328dd11bd41e76fe63622ad5a9aebd62e77) | Yes | [Passed · 49304019695](https://github.com/takatakca/takatak-v1/actions/runs/49304019695) | Clean |
| [V1 #592](https://github.com/takatakca/takatak-v1/pull/592) | reconcile #583 with main 9ab5e0cc | [`70a6e737f3`](https://github.com/takatakca/takatak-v1/commit/70a6e737f3113b9f470b2b2404774de165611f7d) | Yes | [Passed · 49052609439](https://github.com/takatakca/takatak-v1/actions/runs/49052609439) | Clean |
| [V1 #591](https://github.com/takatakca/takatak-v1/pull/591) | reconcile #580 with main 9ab5e0cc | [`fa1493cd7f`](https://github.com/takatakca/takatak-v1/commit/fa1493cd7fdf1ba4e9f881f34e8a8b510c0c0b79) | Yes | [Passed · 49050832223](https://github.com/takatakca/takatak-v1/actions/runs/49050832223) | `docs/social/SOCIAL_MANAGER_FINALIZATION_2026-12-09.md` |
| [V1 #590](https://github.com/takatakca/takatak-v1/pull/590) | Facebook Page progressive sync regression suite | [`e7caf52806`](https://github.com/takatakca/takatak-v1/commit/e7caf52806ed8243a0c58c45ab2d55d394b23d28) | No | [Passed · 49050870321](https://github.com/takatakca/takatak-v1/actions/runs/49050870321) | `WORKLOG.md` |
| [V1 #588](https://github.com/takatakca/takatak-v1/pull/588) | reconcile #578 guard with main 34218e6c | [`a62a4ebfa6`](https://github.com/takatakca/takatak-v1/commit/a62a4ebfa6212495ffecbbba771ba0e860066cd5) | Yes | [Passed · 49048179217](https://github.com/takatakca/takatak-v1/actions/runs/49048179217) | Clean |
| [V1 #587](https://github.com/takatakca/takatak-v1/pull/587) | reconcile #583 receipt persistence on current main | [`9a97938990`](https://github.com/takatakca/takatak-v1/commit/9a97938990762050fe7d5a2228b83237299d7724) | Yes | [Passed · 49050916008](https://github.com/takatakca/takatak-v1/actions/runs/49050916008) | Clean |
| [V1 #586](https://github.com/takatakca/takatak-v1/pull/586) | reconcile #580 on main 34218e6c | [`396e8fa515`](https://github.com/takatakca/takatak-v1/commit/396e8fa51524b914e6726237752a63db7484335a) | Yes | [Passed · 49047975117](https://github.com/takatakca/takatak-v1/actions/runs/49047975117) | `docs/social/SOCIAL_MANAGER_FINALIZATION_2026-12-09.md` |
| [V1 #585](https://github.com/takatakca/takatak-v1/pull/585) | Corriger la syntaxe PostgreSQL du rôle de référence du contrôle de migration | [`e6b2193b0a`](https://github.com/takatakca/takatak-v1/commit/e6b2193b0a870a9678aafe92ac9dd3c5f8f3a89b) | Yes | [Passed · 49035399306](https://github.com/takatakca/takatak-v1/actions/runs/49035399306) | `scripts/resolve-customer-intelligence-baseline.mjs`, `scripts/verify-customer-intelligence-baseline-resolver.mjs` |
| [V1 #583](https://github.com/takatakca/takatak-v1/pull/583) | conserver le dernier relevé acquitté par TAKATAK sur le worker | [`59afe9ce22`](https://github.com/takatakca/takatak-v1/commit/59afe9ce22b522d4f0c81a30d6f09eb075c2d303) | Yes | [Passed · 49028879414](https://github.com/takatakca/takatak-v1/actions/runs/49028879414) | `WORKLOG.md` |
| [V1 #578](https://github.com/takatakca/takatak-v1/pull/578) | explicit owner opt-in and fresh main SHA before Coolify | [`04a6404ec1`](https://github.com/takatakca/takatak-v1/commit/04a6404ec1198f37377ef8868dec963c79fa1409) | Yes | [Passed · 48984889734](https://github.com/takatakca/takatak-v1/actions/runs/48984889734) | `WORKLOG.md` |
| [V1 #577](https://github.com/takatakca/takatak-v1/pull/577) | Media continuity note | [`11bab02c17`](https://github.com/takatakca/takatak-v1/commit/11bab02c170a7cd1cf35072e7e4d4f696929148d) | No | [Passed · 48983536433](https://github.com/takatakca/takatak-v1/actions/runs/48983536433) | `WORKLOG.md` |
| [V1 #576](https://github.com/takatakca/takatak-v1/pull/576) | preserve complete transport evidence with HTTP deadlines | [`f6322549e1`](https://github.com/takatakca/takatak-v1/commit/f6322549e1310a500d87bd2327e7ed8944122f35) | Yes | [Passed · 48950979068](https://github.com/takatakca/takatak-v1/actions/runs/48950979068) | Clean |
| [V1 #575](https://github.com/takatakca/takatak-v1/pull/575) | Vérifier les 14 migrations restaurées et rétablir le fichier original workspace_files | [`a28742b9c2`](https://github.com/takatakca/takatak-v1/commit/a28742b9c2c336673a82a256c1229fdf4346dd5c) | Yes | [Passed · 49035272377](https://github.com/takatakca/takatak-v1/actions/runs/49035272377) | Clean |
| [V1 #574](https://github.com/takatakca/takatak-v1/pull/574) | reconcile LIVE checkpoint against current main | [`b11c592b22`](https://github.com/takatakca/takatak-v1/commit/b11c592b22680ba4f4daf4f711f3fa79214f46e1) | Yes | [Passed · 48861218453](https://github.com/takatakca/takatak-v1/actions/runs/48861218453) | `docs/social/SOCIAL_MANAGER_FINALIZATION_2026-12-09.md` |
| [V1 #573](https://github.com/takatakca/takatak-v1/pull/573) | add isolated BMBD read-only merchant entitlement scope | [`3da8aabb42`](https://github.com/takatakca/takatak-v1/commit/3da8aabb42535b3156cb106b9f74d772b2a45d88) | No | [Passed · 48808260997](https://github.com/takatakca/takatak-v1/actions/runs/48808260997) | Clean |
| [V1 #572](https://github.com/takatakca/takatak-v1/pull/572) | container HEALTHCHECK liveness-only, readiness stays on /api/health/ready | [`52ff993c77`](https://github.com/takatakca/takatak-v1/commit/52ff993c772c0b371a4120cfb2e7e26cc4743230) | No | [Passed · 49058680089](https://github.com/takatakca/takatak-v1/actions/runs/49058680089) | Clean |
| [V1 #567](https://github.com/takatakca/takatak-v1/pull/567) | takatak.ca instability evidence note (read-only, 2026-12-10/11) | [`e91647331f`](https://github.com/takatakca/takatak-v1/commit/e91647331f3a2d63634c78f1a50fd30f361e9f21) | No | [Passed · 48919449637](https://github.com/takatakca/takatak-v1/actions/runs/48919449637) | `WORKLOG.md` |
| [V1 #566](https://github.com/takatakca/takatak-v1/pull/566) | preserve endpoint evidence across transport failures | [`831895caa3`](https://github.com/takatakca/takatak-v1/commit/831895caa3f619a7dc910881fac3b5848d006e65) | No | [Passed · 48683143560](https://github.com/takatakca/takatak-v1/actions/runs/48683143560) | `WORKLOG.md` |
| [V1 #564](https://github.com/takatakca/takatak-v1/pull/564) | takatak.ca live finalization reconciliation (2026-12-10) | [`effa2250aa`](https://github.com/takatakca/takatak-v1/commit/effa2250aa3863db30d7434972503ee380731c7c) | Yes | [Passed · 48832956223](https://github.com/takatakca/takatak-v1/actions/runs/48832956223) | Clean |
| [V1 #563](https://github.com/takatakca/takatak-v1/pull/563) | Accessibilité de l’accueil, de la connexion et de l’inscription | [`0779b79914`](https://github.com/takatakca/takatak-v1/commit/0779b79914ad15dec7385f0c8c1c251eb0fe6d56) | No | [Passed · 49056568266](https://github.com/takatakca/takatak-v1/actions/runs/49056568266) | `src/components/website/funnel/Stories.tsx` |
| [V1 #562](https://github.com/takatakca/takatak-v1/pull/562) | documenter les 5 exceptions volontaires (eslint-disable motivés) | [`3f73b60cb2`](https://github.com/takatakca/takatak-v1/commit/3f73b60cb2c7fbd849196e0f0fa2e29ec545c37a) | Yes | [Passed · 48586255601](https://github.com/takatakca/takatak-v1/actions/runs/48586255601) | `WORKLOG.md` |
| [V1 #561](https://github.com/takatakca/takatak-v1/pull/561) | variables inutilisées, deps useMemo, export default nommé (8 avertissements) | [`3e09bc8428`](https://github.com/takatakca/takatak-v1/commit/3e09bc84281be5cd14f3bdb88a53a33f18526774) | Yes | [Passed · 48579471086](https://github.com/takatakca/takatak-v1/actions/runs/48579471086) | `WORKLOG.md` |
| [V1 #560](https://github.com/takatakca/takatak-v1/pull/560) | typer les pages et routes Food Hub isolées (16 avertissements any) | [`5b72fe069e`](https://github.com/takatakca/takatak-v1/commit/5b72fe069ed5b852777991de46defc548139da28) | Yes | [Passed · 48576131591](https://github.com/takatakca/takatak-v1/actions/runs/48576131591) | `WORKLOG.md` |
| [V1 #559](https://github.com/takatakca/takatak-v1/pull/559) | remove four unused imports/types | [`0b0371c514`](https://github.com/takatakca/takatak-v1/commit/0b0371c514eea90a5fe62707962d0dbe07c2b558) | Yes | [Passed · 48560868909](https://github.com/takatakca/takatak-v1/actions/runs/48560868909) | `WORKLOG.md` |
| [V1 #558](https://github.com/takatakca/takatak-v1/pull/558) | verified 2026-12-10 state and 11-PR merge-readiness table | [`6f434c9120`](https://github.com/takatakca/takatak-v1/commit/6f434c9120cb94ba3f632f315a8696161481f455) | Yes | [Passed · 48588888812](https://github.com/takatakca/takatak-v1/actions/runs/48588888812) | `WORKLOG.md`, `docs/PROJECT_STATUS.md` |
| [V1 #555](https://github.com/takatakca/takatak-v1/pull/555) | record Social Manager LIVE finalization checkpoint | [`c7b20ce8b3`](https://github.com/takatakca/takatak-v1/commit/c7b20ce8b3b0db29cc84b3268bbc3eee0f25ca50) | No | [Passed · 48370128507](https://github.com/takatakca/takatak-v1/actions/runs/48370128507) | `WORKLOG.md`, `docs/social/SOCIAL_MANAGER_FINALIZATION_2026-12-09.md` |
| [V1 #554](https://github.com/takatakca/takatak-v1/pull/554) | Intelligence experiments on a later base | [`0151e6776a`](https://github.com/takatakca/takatak-v1/commit/0151e6776ad2189fad3e477086bb9c4accab1c39) | Yes | [Passed · 48891624137](https://github.com/takatakca/takatak-v1/actions/runs/48891624137) | `WORKLOG.md` |
| [V1 #553](https://github.com/takatakca/takatak-v1/pull/553) | validation guard picks any successful run of the exact SHA, superseded CI stops green | [`90d8d1f1cb`](https://github.com/takatakca/takatak-v1/commit/90d8d1f1cb082fd39affef10236e09e848d52e01) | No | [Passed · 48891620365](https://github.com/takatakca/takatak-v1/actions/runs/48891620365) | `WORKLOG.md` |
| [V1 #552](https://github.com/takatakca/takatak-v1/pull/552) | Dec 9 current-main production blocker checkpoint | [`d0a21c6516`](https://github.com/takatakca/takatak-v1/commit/d0a21c6516a57afc511ba89e51382aa95935e1a6) | No | [Passed · 48246339728](https://github.com/takatakca/takatak-v1/actions/runs/48246339728) | `WORKLOG.md` |
| [V1 #551](https://github.com/takatakca/takatak-v1/pull/551) | add tenant-scoped WorkspacePlugin registry | [`a1d394644e`](https://github.com/takatakca/takatak-v1/commit/a1d394644e95dc14a3eb8ebeb51ec81428606696) | Yes | [Passed · 48932318761](https://github.com/takatakca/takatak-v1/actions/runs/48932318761) | Clean |
| [V1 #550](https://github.com/takatakca/takatak-v1/pull/550) | record GPT-6.2 finalization checkpoint and competitor parity | [`9dbb832463`](https://github.com/takatakca/takatak-v1/commit/9dbb83246389262b6c0aeead5489f25bf721fd67) | No | [Passed · 48170155757](https://github.com/takatakca/takatak-v1/actions/runs/48170155757) | `WORKLOG.md` |
| [V1 #544](https://github.com/takatakca/takatak-v1/pull/544) | add email-verified privacy rights API and Spanish intake | [`0436c7a69d`](https://github.com/takatakca/takatak-v1/commit/0436c7a69d24a96163ab8cb1abf1b273221ed7e1) | Yes | [Passed · 48550415777](https://github.com/takatakca/takatak-v1/actions/runs/48550415777) | Clean |
| [V1 #541](https://github.com/takatakca/takatak-v1/pull/541) | reserve TAKATAK-APP scope and test isolation | [`af07d2ba53`](https://github.com/takatakca/takatak-v1/commit/af07d2ba534c0865e37045746ebddab8f974692d) | Yes | [Passed · 48553105246](https://github.com/takatakca/takatak-v1/actions/runs/48553105246) | `WORKLOG.md`, `package.json` |
| [V1 #535](https://github.com/takatakca/takatak-v1/pull/535) (stacked) | P2a experiment lifecycle via P0 policy (stacked on #534, default OFF) | [`0d96a7fc36`](https://github.com/takatakca/takatak-v1/commit/0d96a7fc3636a597b7ff185da306e3dfd21d1bae) | Yes | [Passed · 47712441110](https://github.com/takatakca/takatak-v1/actions/runs/47712441110) | `WORKLOG.md`, `scripts/growth-experiments-db-tests.ts` |
| [V1 #534](https://github.com/takatakca/takatak-v1/pull/534) (stacked) | P1b experiments manager — drafts only, default OFF (stacked on #533) | [`e0a9fb2d96`](https://github.com/takatakca/takatak-v1/commit/e0a9fb2d969648ea96f67a85ac6a5db761caa689) | Yes | [Passed · 47705117602](https://github.com/takatakca/takatak-v1/actions/runs/47705117602) | `WORKLOG.md`, `scripts/growth-experiments-db-tests.ts` |
| [V1 #519](https://github.com/takatakca/takatak-v1/pull/519) | secure brand-scoped private file library | [`57fd1edbbe`](https://github.com/takatakca/takatak-v1/commit/57fd1edbbe6ce527494094d3e4d9316cd8e7f4ca) | No | [Passed · 48550849284](https://github.com/takatakca/takatak-v1/actions/runs/48550849284) | `WORKLOG.md`, `package.json` |
| [API #39](https://github.com/takatakca/takatakbackend/pull/39) | paginate active session inventory safely | [`9a9469e550`](https://github.com/takatakca/takatakbackend/commit/9a9469e550db953a720f17a75198f44b486452df) | Yes | [Passed · 49246671734](https://github.com/takatakca/takatakbackend/actions/runs/49246671734) | Clean |
| [API #38](https://github.com/takatakca/takatakbackend/pull/38) | reject invalid legacy session records in read-only preflight | [`e4039af0af`](https://github.com/takatakca/takatakbackend/commit/e4039af0afb261cbb9a7991296de60b0da10f97a) | Yes | [Passed · 49252688096](https://github.com/takatakca/takatakbackend/actions/runs/49252688096) | Clean |
| [API #37](https://github.com/takatakca/takatakbackend/pull/37) | cover fail-closed rotation verification with synthetic fixtures | [`9dd0f62cbb`](https://github.com/takatakca/takatakbackend/commit/9dd0f62cbb62b7dfd1c2d5f975a611cce2576224) | Yes | [Passed · 49252121255](https://github.com/takatakca/takatakbackend/actions/runs/49252121255) | Clean |
| [API #36](https://github.com/takatakca/takatakbackend/pull/36) | reconcile signing-key inventory and current LIVE blockers | [`ebc2c10237`](https://github.com/takatakca/takatakbackend/commit/ebc2c102377a1c0d41d7987bb0c07a771cf6d5e6) | Yes | [Passed · 49265128503](https://github.com/takatakca/takatakbackend/actions/runs/49265128503) | Clean |
| [API #33](https://github.com/takatakca/takatakbackend/pull/33) | Nodemailer 10 upgrade and transport validation | [`612cfe63d5`](https://github.com/takatakca/takatakbackend/commit/612cfe63d5ddeef9d00bd93d06d96cfe28a440c6) | Yes | [Passed · 48812967963](https://github.com/takatakca/takatakbackend/actions/runs/48812967963) | Clean |
| [Legacy #9](https://github.com/takatakca/takatak/pull/9) | strengthen legacy redirect-map regression coverage | [`d8e5db2b44`](https://github.com/takatakca/takatak/commit/d8e5db2b444c21d786b72333d957f2baa734728c) | Yes | [Passed · 49297853730](https://github.com/takatakca/takatak/actions/runs/49297853730) | Clean |

## V1 command register

187 distinct root package scripts returned exit 0 across the local runs. These include source checks, inventories and builds. The count measures commands. It gives no coverage percentage. The register uses the last result per script after correcting fixtures or providing their required environment. Independent PR fixes, package verification, browser scenarios and backend tests are recorded separately in the assessment.

Each entry is an argument to `npm run`. Read the script before running it. Use Node 22, the matching lockfile, disposable database targets and the pinned QMAPS source from `.github/workflows/review-cockpit.yml`. The external catalog check used public, unauthenticated GET requests.

| Commands | Last exit |
|---|---|
| `build` · `check:modules` · `check:sources` · `lint` | 0 |
| `qa:1lv-legacy-seed` · `qa:1lv-legacy-upgrade` · `qa:1lv-master-api` · `qa:access` | 0 |
| `qa:admin-fr` · `qa:ads` · `qa:ahmv-control-plane` · `qa:ahmv-operational-readiness` | 0 |
| `qa:ahmv-public-teams` · `qa:ahmv-schedule-feed` · `qa:ahmv-team-feed` · `qa:ahmv-team-games` | 0 |
| `qa:ai-control-center` · `qa:ai-file-organizer` · `qa:ai-file-organizer-db` · `qa:ai-file-organizer-filing-db` | 0 |
| `qa:ai-handoff` · `qa:ai-provider-keys` · `qa:ai-provider-keys-db` · `qa:ai-studio-generation` | 0 |
| `qa:analytics-experiments` · `qa:attachment-scan` · `qa:auth-language` · `qa:billing` | 0 |
| `qa:billing-exemption` · `qa:billing-feed-db` · `qa:brand-selector` · `qa:catalog-prices` | 0 |
| `qa:checkout-self-serve` · `qa:client-invoices` · `qa:client-invoices-db` · `qa:client-invoicing` | 0 |
| `qa:client-invoicing-db` · `qa:concierge` · `qa:connector-probes` · `qa:content-contributions` | 0 |
| `qa:cubafood-contract` · `qa:dashboard-labels` · `qa:domain-renewals` · `qa:emploidirect-bridge` | 0 |
| `qa:food-hub` · `qa:go-live` · `qa:growth-backend` · `qa:growth-experiments-db` | 0 |
| `qa:growth-suite` · `qa:guardian` · `qa:handoff` · `qa:header-scroll` | 0 |
| `qa:hockey-canary` · `qa:hockey-event-engine` · `qa:hockey-family-backend` · `qa:hockey-family-child-lifecycle` | 0 |
| `qa:hockey-family-game-logistics` · `qa:hockey-family-guardian-access` · `qa:hockey-family-invites` · `qa:hockey-family-isolation` | 0 |
| `qa:hockey-family-rsvp` · `qa:hockey-google-calendar` · `qa:hockey-membership` · `qa:hockey-parent-preferences` | 0 |
| `qa:hockey-readiness` · `qa:hockey-smart-departure` · `qa:hockey-sms-worker` · `qa:hockey-source-filter` | 0 |
| `qa:hockey-supporter-credit` · `qa:hockey-write-origin` · `qa:instagram-live` · `qa:inventory` | 0 |
| `qa:inventory-db` · `qa:inventory-labels` · `qa:knowledgeai-issuer` · `qa:knowledgeai-workspace-issuer` | 0 |
| `qa:lead-actions` · `qa:lead-order-billing-db` · `qa:legacy-renewal-preview` · `qa:managed-transfer-intake` | 0 |
| `qa:member-brand-access` · `qa:mimt-handoff` · `qa:mimt-webhook` · `qa:mobile-api` | 0 |
| `qa:native-agents` · `qa:newsletter` · `qa:newsletter-db` · `qa:oauth-access-logs` | 0 |
| `qa:on2go-master-api` · `qa:order-funnel` · `qa:package-payment` · `qa:production-release` | 0 |
| `qa:production-scheduler-db` · `qa:promotions` · `qa:promotions-db` · `qa:push` | 0 |
| `qa:pwa` · `qa:qmaps-bridge` · `qa:qmaps-sync` · `qa:r2f-intake` | 0 |
| `qa:r2f-opportunity-contract` · `qa:r2nette-sync` · `qa:readiness` · `qa:rentauto-service-access` | 0 |
| `qa:rentauto-sync` · `qa:report-builder` · `qa:report-export` · `qa:revers-experience` | 0 |
| `qa:review-agent-tools` · `qa:review-approval` · `qa:review-cockpit` · `qa:review-draft-actions` | 0 |
| `qa:review-draft-edit` · `qa:review-generation` · `qa:review-generation-actions` · `qa:review-google-publication` | 0 |
| `qa:review-import-model` · `qa:review-import-service` · `qa:review-native-publication` · `qa:review-publisher` | 0 |
| `qa:review-qmaps-api` · `qa:review-qmaps-contract` · `qa:review-qmaps-visibility` · `qa:review-workspace-navigation` | 0 |
| `qa:rls:advisor` · `qa:rls:static` · `qa:routes` · `qa:sc4nner-inventory` | 0 |
| `qa:sc4nner-provisioning` · `qa:secrets` · `qa:security-checks-db` · `qa:seo-free-tools` | 0 |
| `qa:seo-history` · `qa:social-access-policy` · `qa:social-avatars` · `qa:social-billing-banner` | 0 |
| `qa:social-blog` · `qa:social-brand-allowance` · `qa:social-entitlement-gates` · `qa:social-entitlements` | 0 |
| `qa:social-google-ads` · `qa:social-instagram` · `qa:social-lifecycle` · `qa:social-looker-studio` | 0 |
| `qa:social-meta-ads` · `qa:social-publishing` · `qa:social-publishing-db` · `qa:social-smartlinks` | 0 |
| `qa:social-step4-correction` · `qa:social-step5-canonical` · `qa:social-step5-capability` · `qa:social-step5-discovery-timeout` | 0 |
| `qa:social-step5-identity` · `qa:social-step5-pages` · `qa:social-step6-reauth` · `qa:social-step6-routing` | 0 |
| `qa:social-step6-sync` · `qa:social-step7-analytics` · `qa:social-step8-content` · `qa:social-step9-competitors` | 0 |
| `qa:social-stripe-addons` · `qa:social-stripe-webhook` · `qa:social-threads-linked-db` · `qa:social-tiktok` | 0 |
| `qa:social-twitch` · `qa:social-web` · `qa:social-x` · `qa:social-x-cost` | 0 |
| `qa:social-youtube` · `qa:staging-release` · `qa:takbot` · `qa:takbot-run-db` | 0 |
| `qa:takbot-trial-db` · `qa:tenant-isolation` · `qa:upmind-config` · `qa:upmind-prices` | 0 |
| `qa:upmind-webhook` · `qa:voip-dashboard` · `qa:website-categories` · `qa:website-lead-inbox-db` | 0 |
| `qa:website-leads` · `qa:website-security` · `qa:website-seo` · `qa:website-theme` | 0 |
| `test:auth` · `test:identity` · `typecheck` | 0 |

### Limits and prerequisites

* The aggregate `qa` and `qa:auth` aliases were covered through their components. Four Supabase service checks remain on the integration revision. They are `qa:ephemeral-seed`, `qa:postgrest-reload`, `qa:rls` and `qa:ephemeral-app-flow`. The SQL stand-ins do not implement Auth or PostgREST. The separate `qa:rentauto-cutover-inventory` requires authorized source and target access.
* Root database tests exercised migrations, policies and SQL constraints. A schema-only setup initially missed database behavior. Apply migrations on an empty isolated target. For 1LV, deploy the baseline with the bridge migration withheld, insert the synthetic legacy fixture, apply the bridge, then verify the upgrade as in CI.
* Provider and lifecycle simulations used artificial data. Keep account, billing, communications, production worker and owner bootstrap commands out of blanket test loops. A successful static readiness inventory evaluates configuration presence only.

## Legacy alias and public navigation

This post-release GET sweep checked the first 307 and final status. Expected destinations came from the repository’s legacy alias workflow and five checkout variants. Slash encoding is normalized to the transport value. Chains were restricted to the alias and the canonical origin. Shared destinations were fetched once per sweep. All final URLs were on `https://takatak.ca`.

| Request at takatak-delta.vercel.app | First Location on takatak.ca | Final status |
|---|---|---|
| `/` | `/` | 200 |
| `/HOSTING` | `/` | 200 |
| `/LOGIN/` | `/` | 200 |
| `/PRIVACY%26POLICY/` | `/` | 200 |
| `/UNIVERSITY/COURSE-A/INTRO/PART-1` | `/` | 200 |
| `/checkout` | `/checkout/` | 200 |
| `/checkout/` | `/checkout/` | 200 |
| `/dashboard` | `/dashboard/` | 200 |
| `/dashboard/` | `/dashboard/` | 200 |
| `/domain` | `/domain/` | 200 |
| `/domain/` | `/domain/` | 200 |
| `/hosting` | `/hosting/` | 200 |
| `/hosting/` | `/hosting/` | 200 |
| `/invoices` | `/dashboard/invoices/` | 200 |
| `/invoices/` | `/dashboard/invoices/` | 200 |
| `/legacy-live-probe-unknown` | `/` | 200 |
| `/legacy-live-probe-unknown/` | `/` | 200 |
| `/login` | `/login/` | 200 |
| `/login/` | `/login/` | 200 |
| `/login/?next=%2Fcheckout` | `/login/?next=%2Fcheckout` | 200 |
| `/login/?redirect=/checkout/` | `/login/?redirect=%2Fcheckout%2F` | 200 |
| `/otp` | `/login/` | 200 |
| `/otp/` | `/login/` | 200 |
| `/otp/?redirect=%2Fcheckout%2F` | `/login/?redirect=%2Fcheckout%2F` | 200 |
| `/privacy%26policy` | `/privacy/` | 200 |
| `/privacy%26policy/` | `/privacy/` | 200 |
| `/privacy&policy` | `/privacy/` | 200 |
| `/privacy&policy/` | `/privacy/` | 200 |
| `/privacymanager` | `/privacy-manager/` | 200 |
| `/privacymanager/` | `/privacy-manager/` | 200 |
| `/signup` | `/signup/` | 200 |
| `/signup/` | `/signup/` | 200 |
| `/signup/?next=%2Fcheckout` | `/signup/?next=%2Fcheckout` | 200 |
| `/signup/?redirect=/checkout/` | `/signup/?redirect=%2Fcheckout%2F` | 200 |
| `/transfert` | `/` | 200 |
| `/transfert/` | `/` | 200 |
| `/university` | `/` | 200 |
| `/university/` | `/` | 200 |
| `/university/course-a` | `/` | 200 |
| `/university/course-a/` | `/` | 200 |
| `/university/course-a/intro/part-1` | `/` | 200 |
| `/university/course-b` | `/` | 200 |
| `/university/course-b/` | `/` | 200 |
| `/university/course-c` | `/` | 200 |
| `/university/course-c/` | `/` | 200 |

### Public link checks

The post-release pass combined 54 unique homepage navigation targets with nine other routes. The first hop yielded 58 HTTP 200 and five HTTP 307 responses. Protected dashboard URLs redirected to login with their original path. The signup alias redirected to registration. These statuses leave authenticated behavior untested.

| Public GET path | HTTP | Location |
|---|---|---|
| `/` | 200 | — |
| `/?lang=en` | 200 | — |
| `/?lang=es` | 200 | — |
| `/?lang=fr` | 200 | — |
| `/about` | 200 | — |
| `/checkout` | 200 | — |
| `/clover` | 200 | — |
| `/contact` | 200 | — |
| `/dashboard` | 307 | `/login?next=%2Fdashboard` |
| `/dashboard/connectors` | 307 | `/login?next=%2Fdashboard%2Fconnectors` |
| `/dashboard/projects` | 307 | `/login?next=%2Fdashboard%2Fprojects` |
| `/dashboard/settings` | 307 | `/login?next=%2Fdashboard%2Fsettings` |
| `/deals` | 200 | — |
| `/domain` | 200 | — |
| `/foodhub` | 200 | — |
| `/freelancers` | 200 | — |
| `/hosting` | 200 | — |
| `/login` | 200 | — |
| `/login?redirect=%2Fcheckout%2F` | 200 | — |
| `/marketplace` | 200 | — |
| `/marketplace/category/ai_tool_setup` | 200 | — |
| `/marketplace/category/content_writing` | 200 | — |
| `/marketplace/category/data_entry` | 200 | — |
| `/marketplace/category/logo_design` | 200 | — |
| `/marketplace/category/online_advertising` | 200 | — |
| `/marketplace/category/website_design` | 200 | — |
| `/marketplace/post-project` | 200 | — |
| `/marketplace/search?sort=recommended&group=ai-services` | 200 | — |
| `/marketplace/search?sort=recommended&group=business` | 200 | — |
| `/marketplace/search?sort=recommended&group=data-admin` | 200 | — |
| `/marketplace/search?sort=recommended&group=digital-marketing` | 200 | — |
| `/marketplace/search?sort=recommended&group=graphics-design` | 200 | — |
| `/marketplace/search?sort=recommended&group=local-visibility` | 200 | — |
| `/marketplace/search?sort=recommended&group=programming-tech` | 200 | — |
| `/marketplace/search?sort=recommended&group=trending` | 200 | — |
| `/marketplace/search?sort=recommended&group=video-animation` | 200 | — |
| `/marketplace/search?sort=recommended&group=writing-translation` | 200 | — |
| `/monitoring` | 200 | — |
| `/otp` | 200 | — |
| `/pricing` | 200 | — |
| `/privacy` | 200 | — |
| `/privacy-manager` | 200 | — |
| `/register` | 200 | — |
| `/robots.txt` | 200 | — |
| `/seo` | 200 | — |
| `/services/ai-studio` | 200 | — |
| `/services/billing` | 200 | — |
| `/services/local-listings` | 200 | — |
| `/services/marketing` | 200 | — |
| `/services/reviews` | 200 | — |
| `/services/social-media` | 200 | — |
| `/services/voip` | 200 | — |
| `/services/websites` | 200 | — |
| `/signup` | 307 | `/register` |
| `/sitemap.xml` | 200 | — |
| `/takbot` | 200 | — |
| `/takbot?mode=chat` | 200 | — |
| `/takbot?mode=image` | 200 | — |
| `/takbot?mode=research` | 200 | — |
| `/takbot?mode=video` | 200 | — |
| `/takbot?mode=voice` | 200 | — |
| `/takbot?mode=write` | 200 | — |
| `/terms` | 200 | — |

## Early availability samples

The three concurrent GETs were attempted at roughly one-minute intervals before main reached the site. The client timeout was 15 seconds. These observations cover one vantage point and a short incident window. All successful readiness responses in this window identified the prior web release.

| UTC start | Apex ready | www ready | Apex homepage |
|---|---|---|---|
| 05:15:09 | 503 | 503 | 503 |
| 05:16:09 | 503 | 503 | 503 |
| 05:17:10 | 503 | 503 | 503 |
| 05:18:10 | 200 | 200 | Timeout |
| 05:19:20 | Timeout | Timeout | Timeout |
| 05:20:30 | Timeout | Timeout | Timeout |
| 05:21:40 | Timeout | Timeout | Timeout |
| 05:22:50 | 200 | 200 | 200 |
| 05:23:47 | 503 | 503 | 503 |
| 05:24:42 | 200 | 200 | 200 |
| 05:25:41 | 200 | 200 | 200 |
| 05:26:37 | 200 | 200 | 200 |
| 05:27:33 | 200 | 200 | 200 |
| 05:28:30 | 200 | 200 | 200 |
| 05:29:26 | 200 | 200 | 200 |

Signed by Codex on 15 December 2026 UTC.
