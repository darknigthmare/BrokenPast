# Concevoir un dossier
Source jouable : `GAME/core/cases.mjs`. Contrôle automatique : `validateCase` dans `GAME/core/investigation.mjs`, exécuté par les tests.

## Structure
**Indices → faits → hypothèses → décision.** Le joueur collecte des indices, mais progresse par faits. Un fait peut venir de plusieurs indices, donc aucun objet n'est indispensable.

| Élément | Règle contrôlée |
|---|---|
| Fait | au moins deux indices le prouvent ; au moins une question l'utilise |
| Question | s'ouvre quand ses faits sont connus ; trois hypothèses au minimum |
| Mauvaise hypothèse | porte une réfutation tirée des preuves, jamais « faux, réessayez » |
| Conclusion | dernière question ; c'est ce qu'on *dit ou fait* pour l'esprit, pas le nom d'un coupable |
| Décision | texte de conséquence pour libérer et, s'il est permis, pour maintenir |
| Redondance | retirer n'importe quel indice laisse le dossier soluble |

## Écriture
1. **Partir de l'erreur de l'esprit.** Que croit-il encore ? Mara : « il en reste un ». La classe : « la cloche n'a pas sonné ».
2. **La vérité libère parce qu'elle répond à cette croyance**, pas parce qu'elle révèle un drame.
3. Un indice dit une chose concrète, datée ou touchable. L'émotion vient du détail (« les onze autres ont fondu la même nuit »), pas de l'adjectif.
4. L'hypothèse tentante doit être celle d'un joueur attentif mais pressé.
5. X23 mesure et s'étonne. Il ne conclut pas.
6. Libérer et maintenir doivent pouvoir se défendre à voix haute.

## Dossiers rédigés
| ID | Croyance de l'esprit | Conclusion | Ce que le dossier enseigne |
|---|---|---|---|
| BP000 La dernière garde | un patient est resté | il est arrivé, vous seule êtes restée | preuves croisées, hypothèse réfutable |
| BP001 Dernière sonnerie | on part à la cloche | faire sonner 16:30 | agir plutôt que dire ; plusieurs âmes, un seul lien |
| BP002 Chambre 309 | la visite est demain | lui rendre son nom et sa promesse | l'identité avant l'explication |
| BP004 Quelqu'un à l'étage | — (elle sait) | cesser de répondre à l'imitateur | une règle de bestiaire sert de preuve ; l'ancrage protège déjà |

BP004 est le premier dossier où maintenir a un argument concret : tant qu'Inès tient le verrou, l'imitateur ne descend pas. C'est le premier indice loyal que **toute** âme ancrée retient quelque chose.

## Passer d'un synopsis à un dossier
Les entrées BP003 et BP005 à BP200 sont des synopsis. Pour en promouvoir un : écrire la croyance, trois faits, quatre indices croisés, deux questions, les deux conséquences ; l'ajouter à `cases.mjs` ; lancer `npm test`. Ajouter un dossier ajoute une âme au monde et déplace donc les pourcentages : les sauvegardes existantes devront être migrées (voir `migrate1` dans `save.mjs`).
