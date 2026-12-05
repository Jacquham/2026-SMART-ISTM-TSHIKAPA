export type Bien = {
  id: string;
  numero_inventaire: string;
  designation: string;
  categorie: string;
  marque_modele: string | null;
  numero_serie: string | null;
  date_acquisition: string | null;
  valeur_acquisition: number | null;
  devise: string | null;
  etat: string;
  statut: string;
  lieu: string | null;
  affecte_a: string | null;
  observations: string | null;
};

export type Entretien = {
  id: string;
  date_intervention: string;
  type_entretien: string;
  description: string;
  cout: number | null;
  devise: string | null;
  prestataire: string | null;
  prochaine_echeance: string | null;
};

export type MouvementBien = {
  id: string;
  date_effet: string;
  ancien_lieu: string | null;
  nouveau_lieu: string | null;
  ancien_affecte_a: string | null;
  nouvel_affecte_a: string | null;
  motif: string | null;
};

export type PieceBien = {
  id: string;
  chemin: string;
  nom_fichier: string;
  type_mime: string | null;
  taille: number | null;
  description: string | null;
};

export type StatsPatrimoine = {
  total: number;
  en_service: number;
  en_reparation: number;
  reformes: number;
  a_reparer: number;
  entretiens_en_retard: number;
  valeur: { devise: string; total: number }[];
};

export const COLONNES_BIEN =
  'id, numero_inventaire, designation, categorie, marque_modele, numero_serie, date_acquisition, valeur_acquisition, devise, etat, statut, lieu, affecte_a, observations';

export const LIBELLE_CATEGORIE: Record<string, string> = {
  mobilier: 'Mobilier',
  informatique: 'Informatique',
  medical: 'Matériel médical',
  pedagogique: 'Matériel pédagogique',
  vehicule: 'Véhicule',
  immobilier: 'Immobilier',
  autre: 'Autre',
};

export const LIBELLE_ETAT: Record<string, string> = {
  neuf: 'Neuf',
  bon: 'Bon état',
  usage: 'Usagé',
  a_reparer: 'À réparer',
  hors_service: 'Hors service',
};

export const LIBELLE_STATUT_BIEN: Record<string, string> = {
  en_service: 'En service',
  en_reparation: 'En réparation',
  reforme: 'Réformé',
  perdu: 'Perdu',
};

export const LIBELLE_ENTRETIEN: Record<string, string> = {
  preventif: 'Préventif',
  correctif: 'Correctif',
  controle: 'Contrôle',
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

export const tailleLisible = (n: number | null): string => {
  if (!n) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  return `${Math.max(1, Math.round(n / 1024))} Ko`;
};

export const TAILLE_MAX = 10 * 1024 * 1024;

// Certains téléphones n'indiquent pas le type du fichier : on le déduit alors de l'extension.
export const mimeDe = (f: File): string => {
  if (f.type) return f.type;
  const nom = f.name.toLowerCase();
  if (nom.endsWith('.pdf')) return 'application/pdf';
  if (nom.endsWith('.jpg') || nom.endsWith('.jpeg')) return 'image/jpeg';
  if (nom.endsWith('.png')) return 'image/png';
  if (nom.endsWith('.webp')) return 'image/webp';
  if (nom.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (nom.endsWith('.doc')) return 'application/msword';
  if (nom.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return 'application/octet-stream';
};
