export type Labo = {
  id: string;
  code: string;
  nom: string;
  localisation: string | null;
  responsable: string | null;
  capacite: number | null;
  statut: 'actif' | 'ferme';
  observations: string | null;
};

export const COLONNES_LABO = 'id, code, nom, localisation, responsable, capacite, statut, observations';

export type Equipement = {
  id: string;
  labo_id: string;
  designation: string;
  categorie: string;
  reference: string | null;
  quantite: number;
  etat: string;
  date_acquisition: string | null;
  observations: string | null;
  actif: boolean;
};

export const COLONNES_EQUIPEMENT =
  'id, labo_id, designation, categorie, reference, quantite, etat, date_acquisition, observations, actif';

export type Panne = {
  id: string;
  equipement_id: string;
  date_signalement: string;
  description: string;
  statut: 'signale' | 'en_cours' | 'resolu';
  resolution: string | null;
  date_resolution: string | null;
};

export const COLONNES_PANNE =
  'id, equipement_id, date_signalement, description, statut, resolution, date_resolution';

export type StatsLabos = {
  laboratoires: number;
  equipements: number;
  en_panne: number;
  hors_service: number;
  pannes_ouvertes: number;
};

export const LIBELLE_CATEGORIE_EQ: Record<string, string> = {
  instrument: 'Instrument',
  simulateur: 'Simulateur',
  informatique: 'Informatique',
  mobilier: 'Mobilier',
  consommable: 'Consommable',
  autre: 'Autre',
};

export const LIBELLE_ETAT_EQ: Record<string, string> = {
  bon: 'Bon état',
  usage: 'Usagé',
  en_panne: 'En panne',
  hors_service: 'Hors service',
};

export const LIBELLE_STATUT_LABO: Record<string, string> = {
  actif: 'Actif',
  ferme: 'Fermé',
};

export const LIBELLE_PANNE: Record<string, string> = {
  signale: 'Signalée',
  en_cours: 'En cours',
  resolu: 'Résolue',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');
