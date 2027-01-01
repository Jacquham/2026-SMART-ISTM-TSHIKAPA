# Référence officielle — Programmes LMD / Sciences de la santé

## Source ministérielle

- Institution : Ministère de l'Enseignement supérieur, universitaire, Recherche scientifique et Innovations (ESURSI), RDC.
- Document : **Réforme Licence-Master-Doctorat en RDC — Maquettes des programmes de Licence et de Maîtrise, Domaine de Sciences de la Santé**.
- Fichier PDF officiel : https://minesursi.gouv.cd/images/Domaine%20des%20Sciences%20de%20la%20Sant%C3%A9.pdf
- Couverture du PDF : Commission Permanente des Études (CPE), décembre 2021.
- Étendue : 313 pages.

La page d'accueil du ministère présente ce fichier dans la rubrique « Maquettes de formation LMD actualisées ». Toutefois, l'Instruction académique n°028 pour 2026-2027 précise que les maquettes actuellement en vigueur restent applicables en 2026-2027 et que les maquettes révisées sont prévues pour 2027-2028. Il faut donc conserver la version et l'année d'application de chaque maquette au lieu de remplacer automatiquement les programmes existants.

## Règles pédagogiques à respecter dans SMART-ISTM-T'PA

1. Une UE est l'unité académique à laquelle sont rattachés ses EC.
2. La somme des crédits des EC doit correspondre au total de crédits de l'UE.
3. Les EC peuvent être assurés par un ou plusieurs enseignants, mais ne sont pas validés séparément comme des UE.
4. Un semestre comprend 30 crédits ; une année académique 60 crédits ; la Licence 180 crédits ; le Master 120 crédits.
5. Le crédit représente 25 heures de charge totale de travail étudiant, dont environ deux tiers en présentiel (CMI, TD, TP) et un tiers en travaux personnels (TPE). Les heures de TPE ne sont pas affichées dans la maquette opérationnelle.
6. Les volumes CMI/TD/TP enregistrés dans SMART représentent les heures présentielles de la maquette. Ne pas déduire les crédits à partir des seules heures présentielles. Les crédits et certaines heures peuvent être décimaux (par exemple 1,5 crédit) : le modèle doit les conserver sans arrondi.
7. Les TPE sont enregistrés séparément lorsqu'ils sont explicitement indiqués ; une valeur absente dans la source doit rester non renseignée (NULL), et non être transformée en zéro.\n8. Les stages, situations d'intégration et projets tutorés doivent être conservés comme éléments pédagogiques distincts lorsqu'ils figurent dans la maquette.

## Conséquences techniques

- Conserver la distinction entre programme, UE et EC.
- Réutiliser la table `cours` comme EC et la table `affectations` pour les enseignants, sans créer un second circuit d'affectation.
- Préserver les cours historiques non rattachés à une UE.
- Ne pas importer automatiquement une filière ou un parcours qui n'a pas été retenu pour l'offre de formation de l'ISTM-Tshikapa.
- Ne pas inventer les codes, intitulés, crédits ou volumes horaires manquants.
- Conserver la source, la version et l'année d'application lors de toute intégration officielle.
- Conserver les valeurs décimales des crédits et des heures ; ne pas les arrondir.\n- Enregistrer les TPE comme champ distinct et conserver NULL si la source ne les précise pas.\n- Faire vérifier les écarts entre les totaux UE et EC ; signaler les écarts sans altérer silencieusement la maquette.

## Points de vigilance

- Le PDF ministériel stabilisé du 05/03/2022 présente une incohérence interne dans le bloc intitulé « Parcours : Anesthésie et Réanimation » : des enseignements d'ophtalmologie apparaissent dans les premiers semestres, alors que des enseignements d'anesthésie-réanimation apparaissent dans les semestres ultérieurs. Le parcours TAR ne doit pas être importé automatiquement avant vérification auprès de la CPE ou obtention d'une version corrigée.
- Le PDF reste une source officielle de référence, mais sa date de stabilisation ne suffit pas à déterminer seule sa période d'application. Vérifier sa concordance avec les instructions ministérielles applicables. Aucun programme ne doit être publié comme validé sur la seule base d'un import non contrôlé.
