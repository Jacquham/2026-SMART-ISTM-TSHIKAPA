export type EtatExemplaire = 'bon' | 'use' | 'abime';
export type StatutExemplaire = 'disponible' | 'emprunte' | 'perdu' | 'hors_service';
export type CategorieAbonne = 'etudiant' | 'enseignant' | 'agent' | 'externe';

export type Ouvrage = {
  id: string;
  titre: string;
  auteur: string | null;
  editeur: string | null;
  annee: number | null;
  isbn: string | null;
  domaine: string | null;
  cote: string | null;
  resume: string | null;
  document_id: string | null;
  actif: boolean;
};

export const COLONNES_OUVRAGE = 'id, titre, auteur, editeur, annee, isbn, domaine, cote, resume, document_id, actif';

export type Exemplaire = {
  id: string;
  ouvrage_id: string;
  code: string;
  etat: EtatExemplaire;
  statut: StatutExemplaire;
};

export const COLONNES_EXEMPLAIRE = 'id, ouvrage_id, code, etat, statut';

export type Abonne = {
  id: string;
  numero: string;
  nom: string;
  prenom: string;
  categorie: CategorieAbonne;
  identifiant: string | null;
  telephone: string | null;
  email: string | null;
  statut: 'actif' | 'suspendu';
};

export const COLONNES_ABONNE = 'id, numero, nom, prenom, categorie, identifiant, telephone, email, statut';

export const LIBELLE_ETAT: Record<EtatExemplaire, string> = {
  bon: 'Bon état',
  use: 'Usé',
  abime: 'Abîmé',
};

export const LIBELLE_STATUT_EX: Record<StatutExemplaire, string> = {
  disponible: 'Disponible',
  emprunte: 'Emprunté',
  perdu: 'Perdu',
  hors_service: 'Hors service',
};

export const LIBELLE_CATEGORIE_ABONNE: Record<CategorieAbonne, string> = {
  etudiant: 'Étudiant',
  enseignant: 'Enseignant',
  agent: 'Agent',
  externe: 'Externe',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const joursRetard = (prevue: string): number =>
  Math.floor((new Date(`${aujourdhui()}T12:00:00`).getTime() - new Date(`${prevue}T12:00:00`).getTime()) / 86400000);
