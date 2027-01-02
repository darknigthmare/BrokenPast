# Intégration de la session v0.2
Un réducteur pur (`GAME/core/session.mjs`) porte tout l'état du jeu. Le prologue 3D et les dossiers textuels l'utilisent sans règle parallèle.

| Événement | Effet |
|---|---|
| CLUE, ANSWER, DEDUCE (`caseId`) | enquête par faits, hypothèses réfutables |
| RELEASE | libération, restauration, baisse de confinement, réputation ; BP000 ouvre aussi M01 et le plan spectral |
| KEEP | âme maintenue, confinement préservé, décision réversible |
| TICK (`seconds` ou `minutes`) | horloge, X23, survie, plans, Horror Director ; la menace croît quand le confinement baisse |
| SENSE, SHIFT, DRINK, FLAG, TRUST | perception, changement de plan, consommation, progression, confiance |

Limites : communauté et portefeuille sont initialisés mais sans action de session. `clearance` est toujours accordé dans le prologue, car ses plans partagent la même géométrie ; un plan à géométrie distincte devra fournir une vraie vérification.
