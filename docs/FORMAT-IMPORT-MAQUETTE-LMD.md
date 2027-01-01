# Format JSON d'import d'une maquette LMD

Le module Programmes LMD accepte des fichiers JSON importés par le SGAC dans un programme en brouillon.

## Structure attendue

- Métadonnées facultatives : `intitule_officiel`, `parcours_officiel`, `reference_maquette`, `version_maquette`, `source_maquette_url`, `annee_application_debut`, `annee_application_fin`.
- `ues` : tableau obligatoire d'unités d'enseignement.
- Chaque UE : `semestre`, `code`, `intitule`, `credits`, heures facultatives `heures_cm`, `heures_td`, `heures_tp`, `heures_tpe`, `obligatoire`, `description`, et tableau facultatif `ecs`.
- Chaque EC : `code`, `intitule`, `credits`, heures `heures_cm`, `heures_td`, `heures_tp`, et `heures_tpe` facultatif.

Les heures de présence correspondent aux colonnes CMI, TD et TP de la maquette. TPE reste `null)/non renseigné lorsque le document source ne le donne pas. Les nombres décimaux sont autorisés pour les crédits et les heures.

## Exemple authentique — Sciences infirmières, Licence 1, semestre 1

Cet exemple reprend l'UE PSS1111 et ses quatre EC de la maquette ministérielle, page imprimée 18. Il sert à illustrer un lot d'import ; il ne représente pas à lui seul la maquette complète du programme.

```json
{
  "intitule_officiel": "Licence en Sciences infirmières",
  "parcours_officiel": "Soins généraux",
  "reference_maquette": "Maquettes des programmes de Licence et de Master — Domaine de Sciences de la Santé",
  "version_maquette": "Version stabilisée du 05/03/2022",
  "source_maquette_url": "https://www.minesursi.gouv.cd/images/Domaine%20des%20Sciences%20de%20la%20Sant%C3%A9.pdf",
  "annee_application_debut": 2021,
  "annee_application_fin": 2026,
  "ues": [
    {
      "semestre": 1,
      "code": "PSS1111",
      "intitule": "Prestation de soins et services",
      "credits": 10,
      "ecs": [
        {
          "code": "PSS1111-EC1",
          "intitule": "Techniques générales des soins",
          "credits": 6,
          "heures_cm": 50,
          "heures_td": 30,
          "heures_tp": 10
        },
        {
          "code": "PSS1111-EC2",
          "intitule": "Pathologie générale et terminologie",
          "credits": 2,
          "heures_cm": 15,
          "heures_td": 10,
          "heures_tp": 5
        },
        {
          "code": "PSS1111-EC3",
          "intitule": "Pharmacologie générale",
          "credits": 1,
          "heures_cm": 10,
          "heures_td": 0,
          "heures_tp": 5
        },
        {
          "code": "PSS1111-EC4",
          "intitule": "Relation d'aide 1",
          "credits": 1,
          "heures_cm": 5,
          "heures_td": 10,
          "heures_tp": 0
        }
      ]
    }
  ]
}
```

**Important :** les codes EC suffixés `-EC1` à `-EC4` dans cet exemple sont des identifiants techniques de lot pour distinguer les quatre EC, car la maquette ne leur attribue pas de code distinct. Ils ne doivent pas être présentés comme des codes ministériels officiels.

## Sécurité et intégrité de l'import

- L'import est réservé au SGAC et exige un programme en brouillon.
- L'import se fait par lots : on peut importer les UE de plusieurs semestres en plusieurs fichiers.
- Les codes UE déjà présents sont refusés par les contraintes d'unicité ; une erreur annule tout le lot.
- Pour chaque UE contenant des EC, la somme des crédits des EC doit correspondre aux crédits de l'UE.
- Les heures CMI/TD/TP de l'UE sont calculées à partir des EC si elles ne sont pas données au niveau UE.
- Le programme reste en brouillon après import ; sa validation vérifie 30 crédits par semestre et la cohérence des totaux UE/EC.
- L'import ne déclenche ni fusion GitHub, ni déploiement, ni exécution automatique des migrations Supabase.
