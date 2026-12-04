export type StatutCourrier = 'enregistre' | 'en_traitement' | 'traite' | 'archive';

export type Courrier = {
  id: string;
  numero: string;
  sens: 'entrant' | 'sortant';
  date_courrier: string;
  correspondant: string;
  objet: string;
  reference_externe: string | null;
  service_concerne: string;
  priorite: 'normale' | 'urgente' | 'tres_urgente';
  statut: StatutCourrier;
  note_traitement: string | null;
  echeance: string | null;
};

export type StatsCourrier = {
  entrants: number;
  sortants: number;
  a_traiter: number;
  en_retard: number;
  urgents: number;
};

export const COLONNES_COURRIER =
  'id, numero, sens, date_courrier, correspondant, objet, reference_externe, service_concerne, priorite, statut, note_traitement, echeance';

export const LIBELLE_STATUT: Record<StatutCourrier, string> = {
  enregistre: 'Enregistré',
  en_traitement: 'En traitement',
  traite: 'Traité',
  archive: 'Archivé',
};

export const LIBELLE_PRIORITE = {
  normale: 'Normale',
  urgente: 'Urgente',
  tres_urgente: 'Très urgente',
} as const;

export const LIBELLE_SERVICE: Record<string, string> = {
  dg: 'Direction générale',
  sgac: 'SGAC',
  sgr: 'SGR',
  sgad: 'SGAD',
  ab: 'Administration du budget',
  autre: 'Autre',
};
