export type StatutProjet = 'propose' | 'en_cours' | 'termine' | 'suspendu';
export type StatutTfc = 'sujet_propose' | 'en_cours' | 'depose' | 'soutenu';

export type Projet = {
  id: string;
  reference: string;
  titre: string;
  resume: string | null;
  responsable: string;
  equipe: string | null;
  partenaires: string | null;
  date_debut: string | null;
  date_fin: string | null;
  statut: StatutProjet;
};

export type Publication = {
  id: string;
  titre: string;
  type_publication: string;
  auteurs: string;
  source: string | null;
  annee: number;
  lien: string | null;
};

export type Tfc = {
  id: string;
  reference: string;
  sujet: string;
  statut: StatutTfc;
  annee_academique: string;
  date_soutenance: string | null;
  jury: string | null;
  etudiant_id: string;
  etudiant_nom: string;
  matricule: string;
  encadreur_id: string | null;
  encadreur_nom: string | null;
};

export type EtudiantRech = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  promotion: string | null;
  section_nom: string;
};

export type EnseignantRech = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  section_nom: string;
};

export const LIBELLE_PROJET: Record<StatutProjet, string> = {
  propose: 'Proposé',
  en_cours: 'En cours',
  termine: 'Terminé',
  suspendu: 'Suspendu',
};

export const LIBELLE_TFC: Record<StatutTfc, string> = {
  sujet_propose: 'Sujet proposé',
  en_cours: 'En cours',
  depose: 'Déposé',
  soutenu: 'Soutenu',
};

export const LIBELLE_TYPE: Record<string, string> = {
  article: 'Article',
  communication: 'Communication',
  ouvrage: 'Ouvrage',
  rapport: 'Rapport',
  autre: 'Autre',
};
