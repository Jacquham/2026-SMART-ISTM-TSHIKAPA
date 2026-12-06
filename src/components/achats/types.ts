export type StatutDemande = 'soumise' | 'validee' | 'refusee' | 'commandee' | 'recue' | 'annulee';

export type Fournisseur = {
  id: string;
  nom: string;
  contact: string | null;
  telephone: string | null;
  email: string | null;
  adresse: string | null;
  statut: 'actif' | 'inactif';
};

export const COLONNES_FOURNISSEUR = 'id, nom, contact, telephone, email, adresse, statut';

export type Article = {
  id: string;
  code: string;
  designation: string;
  categorie: string;
  unite: string;
  stock: number;
  seuil_alerte: number;
  actif: boolean;
};

export const COLONNES_ARTICLE = 'id, code, designation, categorie, unite, stock, seuil_alerte, actif';

export type MouvementStock = {
  id: string;
  article_id: string;
  type_mouvement: 'entree' | 'sortie' | 'ajustement';
  delta: number;
  stock_apres: number;
  date_mouvement: string;
  motif: string | null;
};

export const COLONNES_MOUVEMENT = 'id, article_id, type_mouvement, delta, stock_apres, date_mouvement, motif';

export type Demande = {
  id: string;
  reference: string;
  objet: string;
  justification: string | null;
  devise: string;
  statut: StatutDemande;
  fournisseur_id: string | null;
  date_commande: string | null;
  date_reception: string | null;
  motif_decision: string | null;
  motif_annulation: string | null;
  cree_le: string;
};

export const COLONNES_DEMANDE =
  'id, reference, objet, justification, devise, statut, fournisseur_id, date_commande, date_reception, motif_decision, motif_annulation, cree_le';

export type LigneDemande = {
  id: string;
  demande_id: string;
  article_id: string | null;
  designation: string;
  quantite: number;
  prix_estime: number;
};

export const COLONNES_LIGNE = 'id, demande_id, article_id, designation, quantite, prix_estime';

export type StatsAchats = {
  demandes_en_attente: number;
  a_commander: number;
  commandees: number;
  articles: number;
  sous_seuil: number;
  fournisseurs: number;
};

export const LIBELLE_CATEGORIE_ARTICLE: Record<string, string> = {
  fournitures: 'Fournitures',
  entretien: 'Entretien',
  pedagogique: 'Pédagogique',
  medical: 'Médical',
  informatique: 'Informatique',
  autre: 'Autre',
};

export const LIBELLE_STATUT_DEMANDE: Record<StatutDemande, string> = {
  soumise: 'En attente de validation',
  validee: 'Validée',
  refusee: 'Refusée',
  commandee: 'Commandée',
  recue: 'Reçue',
  annulee: 'Annulée',
};

export const LIBELLE_MOUVEMENT: Record<string, string> = {
  entree: 'Entrée',
  sortie: 'Sortie',
  ajustement: 'Ajustement',
};

export const fmt = (n: number, devise: string): string =>
  `${Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise}`;

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');
