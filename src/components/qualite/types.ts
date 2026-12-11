export type StatutCampagne = 'ouverte' | 'cloturee';
export type StatutPlan = 'a_faire' | 'en_cours' | 'realise' | 'abandonne';
export type CibleCampagne = 'enseignement' | 'service';

export type Campagne = {
  id: string;
  reference: string;
  titre: string;
  cible: CibleCampagne;
  criteres: string[];
  date_debut: string;
  date_fin: string;
  statut: StatutCampagne;
};

export const COLONNES_CAMPAGNE = 'id, reference, titre, cible, criteres, date_debut, date_fin, statut';

export type Fiche = {
  id: string;
  objet: string;
  evaluateur: string;
  notes: number[];
  commentaire: string | null;
  date_saisie: string;
};

export const COLONNES_FICHE = 'id, objet, evaluateur, notes, commentaire, date_saisie';

export type ResultatObjet = {
  objet: string;
  nb: number;
  moyenne: number | null;
  moyennes: (number | null)[];
};

export type ResultatsCampagne = {
  nb: number;
  moyenne_globale: number | null;
  moyennes: (number | null)[];
  objets: ResultatObjet[];
};

export type Indicateur = {
  id: string;
  code: string;
  nom: string;
  unite: string;
  sens: 'hausse' | 'baisse';
  cible: number;
  actif: boolean;
  valeur: number | null;
  libelle_periode: string | null;
  date_mesure: string | null;
  precedente: number | null;
  atteint: boolean | null;
};

export type Mesure = {
  id: string;
  libelle_periode: string;
  valeur: number;
  date_mesure: string;
  commentaire: string | null;
};

export const COLONNES_MESURE = 'id, libelle_periode, valeur, date_mesure, commentaire';

export type Plan = {
  id: string;
  reference: string;
  constat: string;
  action: string;
  source: string;
  responsable: string | null;
  echeance: string | null;
  statut: StatutPlan;
  date_realisation: string | null;
  motif_abandon: string | null;
};

export const COLONNES_PLAN =
  'id, reference, constat, action, source, responsable, echeance, statut, date_realisation, motif_abandon';

export type StatsQualite = {
  campagnes_ouvertes: number;
  fiches: number;
  indicateurs: number;
  hors_cible: number;
  plans_ouverts: number;
  plans_en_retard: number;
};

export const LIBELLE_CIBLE: Record<CibleCampagne, string> = {
  enseignement: 'Évaluation des enseignements',
  service: 'Évaluation des services',
};

export const LIBELLE_EVALUATEUR: Record<string, string> = {
  etudiant: 'Étudiant',
  enseignant: 'Enseignant',
  personnel: 'Personnel',
  autre: 'Autre',
};

export const MODELES_CRITERES: Record<CibleCampagne, string[]> = {
  enseignement: [
    'Clarté des explications',
    'Maîtrise de la matière',
    'Ponctualité et assiduité',
    'Disponibilité et écoute',
  ],
  service: [
    'Accueil et courtoisie',
    'Rapidité du traitement',
    "Qualité de l'information",
    'Satisfaction globale',
  ],
};

export const LIBELLE_SENS: Record<string, string> = {
  hausse: "Plus c'est haut, mieux c'est",
  baisse: "Plus c'est bas, mieux c'est",
};

export const LIBELLE_SOURCE: Record<string, string> = {
  evaluation: 'Évaluation',
  audit: 'Audit',
  indicateur: 'Indicateur',
  autre: 'Autre',
};

export const LIBELLE_STATUT_PLAN: Record<StatutPlan, string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  realise: 'Réalisé',
  abandonne: 'Abandonné',
};

export const COULEUR_STATUT_PLAN: Record<StatutPlan, string> = {
  a_faire: 'bg-gold-100 text-navy-900',
  en_cours: 'bg-sky-50 text-sky-600',
  realise: 'bg-green-50 text-green-700',
  abandonne: 'bg-slate-100 text-slate-600',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const plusJours = (d: string, n: number): string => {
  const x = new Date(`${d}T12:00:00`);
  x.setDate(x.getDate() + n);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const fmtNombre = (n: number | null | undefined): string =>
  n === null || n === undefined ? '—' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

export const evolution = (i: Indicateur): 'mieux' | 'moins_bien' | 'stable' | null => {
  if (i.valeur === null || i.precedente === null) return null;
  const v = Number(i.valeur);
  const p = Number(i.precedente);
  if (v === p) return 'stable';
  return (i.sens === 'hausse') === v > p ? 'mieux' : 'moins_bien';
};

export const planOuvert = (p: Plan): boolean => p.statut === 'a_faire' || p.statut === 'en_cours';

export const planEnRetard = (p: Plan): boolean => planOuvert(p) && p.echeance !== null && p.echeance < aujourdhui();

export const messageQualite = (m: string): string => {
  if (m.includes('Réservé')) return 'Opération réservée à la cellule qualité.';
  if (m.includes('titre de la campagne')) return 'Indiquez le titre de la campagne.';
  if (m.includes('Cible invalide')) return 'Cible invalide.';
  if (m.includes('entre 1 et 10')) return 'Indiquez entre 1 et 10 critères.';
  if (m.includes('1 à 120')) return 'Chaque critère doit contenir de 1 à 120 caractères.';
  if (m.includes('précéder')) return 'La date de fin ne peut pas précéder la date de début.';
  if (m.includes('Campagne introuvable')) return 'Campagne introuvable : actualisez la page.';
  if (m.includes('clôturée')) return 'Cette campagne est clôturée : plus de fiche possible.';
  if (m.includes('enseignement ou le service')) return "Indiquez l'enseignement ou le service évalué.";
  if (m.includes('évaluateur')) return "Type d'évaluateur invalide.";
  if (m.includes('chaque critère')) return 'Une note est attendue pour chaque critère.';
  if (m.includes('entier de 1 à 5')) return 'Chaque note doit être un entier de 1 à 5.';
  if (m.includes('Plan introuvable')) return 'Plan introuvable : actualisez la page.';
  if (m.includes('déjà clôturé')) return 'Ce plan est déjà clôturé.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Statut invalide')) return 'Statut invalide.';
  return 'Opération refusée : vérifiez vos droits.';
};
