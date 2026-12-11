export type TypeEvt =
  | 'inscription'
  | 'reinscription'
  | 'passage'
  | 'redoublement'
  | 'suspension'
  | 'reprise'
  | 'abandon'
  | 'transfert'
  | 'diplome';

export type SituationParcours = 'inscrit' | 'suspendu' | 'abandon' | 'transfere' | 'diplome';

export type EvenementParcours = {
  id: string;
  reference: string;
  etudiant_id: string;
  etudiant_nom: string;
  etudiant_matricule: string | null;
  section_code: string | null;
  type_evt: TypeEvt;
  annee_academique: string | null;
  promotion: string | null;
  date_effet: string;
  motif: string | null;
  reference_decision: string | null;
  annule: boolean;
  motif_annulation: string | null;
};

export const COLONNES_EVENEMENT =
  'id, reference, etudiant_id, etudiant_nom, etudiant_matricule, section_code, type_evt, annee_academique, promotion, date_effet, motif, reference_decision, annule, motif_annulation';

export type LigneSituation = {
  etudiant_id: string;
  nom: string;
  matricule: string | null;
  section_code: string | null;
  promotion: string | null;
  annee: string | null;
  type_evt: TypeEvt;
  date_effet: string;
};

export type EtudiantTrouve = {
  id: string;
  matricule: string | null;
  nom: string | null;
  prenom: string | null;
  promotion: string | null;
  statut: string | null;
};

export type Cible = { id: string; nom: string; matricule: string | null };

export type StatsParcours = {
  suivis: number;
  inscrits: number;
  suspendus: number;
  abandons: number;
  transferes: number;
  diplomes: number;
  evenements_30j: number;
};

export const LIBELLE_TYPE: Record<TypeEvt, string> = {
  inscription: 'Inscription',
  reinscription: 'Réinscription (après abandon)',
  passage: 'Passage en promotion supérieure',
  redoublement: 'Redoublement',
  suspension: 'Suspension',
  reprise: 'Reprise après suspension',
  abandon: 'Abandon',
  transfert: 'Transfert vers un autre établissement',
  diplome: 'Diplôme',
};

export const LIBELLE_SITUATION: Record<SituationParcours, string> = {
  inscrit: 'Inscrit',
  suspendu: 'Suspendu',
  abandon: 'Abandon',
  transfere: 'Transféré',
  diplome: 'Diplômé',
};

export const COULEUR_SITUATION: Record<SituationParcours, string> = {
  inscrit: 'bg-green-50 text-green-700',
  suspendu: 'bg-gold-100 text-navy-900',
  abandon: 'bg-red-50 text-red-700',
  transfere: 'bg-slate-100 text-slate-600',
  diplome: 'bg-sky-50 text-sky-600',
};

const SITUATION: Record<TypeEvt, SituationParcours> = {
  inscription: 'inscrit',
  reinscription: 'inscrit',
  passage: 'inscrit',
  redoublement: 'inscrit',
  reprise: 'inscrit',
  suspension: 'suspendu',
  abandon: 'abandon',
  transfert: 'transfere',
  diplome: 'diplome',
};

export const situationDe = (t: TypeEvt): SituationParcours => SITUATION[t];

export const TYPES_AVEC_ANNEE: TypeEvt[] = ['inscription', 'reinscription', 'passage', 'redoublement'];
export const TYPES_AVEC_PROMOTION: TypeEvt[] = ['inscription', 'reinscription', 'passage'];

export const typesPossibles = (dernier: TypeEvt | null): TypeEvt[] => {
  if (dernier === null) return ['inscription'];
  const s = SITUATION[dernier];
  if (s === 'inscrit') return ['passage', 'redoublement', 'suspension', 'abandon', 'transfert', 'diplome'];
  if (s === 'suspendu') return ['reprise', 'abandon', 'transfert'];
  if (s === 'abandon') return ['reinscription'];
  return [];
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const anneeAcademiqueCourante = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  return d.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
};

export const messageParcours = (m: string): string => {
  if (m.includes('Réservé')) return 'Opération réservée au secrétariat général académique et à l\u2019agent de scolarité.';
  if (m.includes('Type d')) return 'Type d\u2019événement invalide.';
  if (m.includes('futur')) return 'La date d\u2019effet ne peut pas être dans le futur.';
  if (m.includes('introuvable')) return 'Élément introuvable : actualisez la page.';
  if (m.includes('pas possible')) return 'Cet événement n\u2019est pas possible dans la situation actuelle de l\u2019étudiant.';
  if (m.includes('précéder')) return 'La date d\u2019effet ne peut pas précéder celle de l\u2019événement précédent.';
  if (m.includes('Année académique invalide')) return 'Année académique invalide (exemple : 2026-2027).';
  if (m.includes('postérieure')) return 'L\u2019année académique doit être postérieure à la dernière année enregistrée.';
  if (m.includes('Indiquez la promotion')) return 'Indiquez la promotion.';
  if (m.includes('doit changer')) return 'La promotion doit changer pour un passage.';
  if (m.includes('procès-verbal')) return 'La référence du procès-verbal ou de la décision est obligatoire pour un diplôme.';
  if (m.includes('déjà annulé')) return 'Cet événement est déjà annulé.';
  if (m.includes('Seul le dernier')) return 'Seul le dernier événement du parcours peut être annulé.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  return 'Opération refusée : vérifiez vos droits.';
};
