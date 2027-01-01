export type CoursRef = {
  id: string;
  code: string;
  intitule: string;
  promotion: string;
  semestre: string;
  annee_academique: string;
  section_id: string;
  seuil_validation: number;
  ue_id?: string | null;
  ue?: { code: string; intitule: string } | null;
};

export type LigneNoteCours = {
  etudiant_id: string;
  matricule: string;
  nom: string;
  prenom: string;
  note_id: string | null;
  note: number | null;
  statut: 'non_saisie' | 'saisie' | 'validee';
  resultat: 'non_saisie' | 'valide' | 'non_valide';
};

export type LigneReleve = {
  cours_id: string;
  code: string;
  intitule: string;
  annee_academique: string;
  semestre: string;
  credits: number | null;
  note: number;
  resultat: 'valide' | 'non_valide';
};

export const COLONNES_COURS_NOTES =
  'id, code, intitule, promotion, semestre, annee_academique, section_id, seuil_validation';

export const LIBELLE_RESULTAT = {
  valide: 'Validé',
  non_valide: 'Non validé',
  non_saisie: 'Non saisie',
} as const;
