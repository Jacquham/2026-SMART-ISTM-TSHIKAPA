export type StatutEngagement = 'propose' | 'approuve' | 'refuse';

export type LigneSituation = {
  id: string;
  code: string;
  libelle: string;
  categorie: string;
  devise: string;
  prevu: number;
  engage: number;
  en_attente: number;
  disponible: number;
};

type JointLigne = { code: string; libelle: string; devise: string };

export type Engagement = {
  id: string;
  reference: string;
  ligne_id: string;
  objet: string;
  beneficiaire: string | null;
  montant: number;
  statut: StatutEngagement;
  motif_decision: string | null;
  lignes_budget: JointLigne | JointLigne[] | null;
};

export const LIBELLE_CATEGORIE: Record<string, string> = {
  fonctionnement: 'Fonctionnement',
  investissement: 'Investissement',
  personnel: 'Personnel',
  recherche: 'Recherche',
  autre: 'Autre',
};

export const LIBELLE_ENGAGEMENT: Record<StatutEngagement, string> = {
  propose: 'En attente',
  approuve: 'Approuvé',
  refuse: 'Refusé',
};

export const fmt = (n: number, devise: string): string =>
  `${Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise}`;

export const num = (s: string): number => Number(s.replace(',', '.')) || 0;

export const anneeCourante = (): number => new Date().getFullYear();
