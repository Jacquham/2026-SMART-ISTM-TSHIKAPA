export type StatutPersonnel = 'actif' | 'suspendu' | 'sorti';
export type StatutConge = 'demande' | 'approuve' | 'refuse';

export type Personnel = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  sexe: string | null;
  date_naissance: string | null;
  lieu_naissance: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  poste: string;
  service: string | null;
  date_engagement: string | null;
  statut: StatutPersonnel;
};

export type Conge = {
  id: string;
  personnel_id: string;
  type_conge: string;
  date_debut: string;
  date_fin: string;
  motif: string | null;
  statut: StatutConge;
  motif_decision: string | null;
};

export type Mouvement = {
  id: string;
  type_mouvement: string;
  date_effet: string;
  details: string | null;
  reference_decision: string | null;
};

export type StatsPersonnel = {
  effectif: number;
  actifs: number;
  suspendus: number;
  sortis: number;
  en_conge: number;
  demandes_en_attente: number;
  absences_mois: number;
};

export const COLONNES_PERSONNEL =
  'id, matricule, nom, prenom, sexe, date_naissance, lieu_naissance, telephone, email, adresse, poste, service, date_engagement, statut';

export const LIBELLE_STATUT_PERSONNEL: Record<StatutPersonnel, string> = {
  actif: 'Actif',
  suspendu: 'Suspendu',
  sorti: 'Sorti',
};

export const LIBELLE_CONGE: Record<StatutConge, string> = {
  demande: 'En attente',
  approuve: 'Approuvé',
  refuse: 'Refusé',
};

export const LIBELLE_TYPE_CONGE: Record<string, string> = {
  conge_annuel: 'Congé annuel',
  conge_maladie: 'Congé de maladie',
  conge_maternite: 'Congé de maternité',
  permission: 'Permission',
  absence_justifiee: 'Absence justifiée',
  absence_injustifiee: 'Absence injustifiée',
};

export const LIBELLE_MOUVEMENT: Record<string, string> = {
  engagement: 'Engagement',
  affectation: 'Affectation',
  mutation: 'Mutation',
  promotion: 'Promotion',
  suspension: 'Suspension',
  reprise: 'Reprise',
  depart: 'Départ',
};

export const nombreJours = (debut: string, fin: string): number =>
  Math.round((new Date(fin).getTime() - new Date(debut).getTime()) / 86400000) + 1;
