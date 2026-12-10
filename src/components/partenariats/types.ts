export type StatutConvention = 'propose' | 'signee' | 'refusee' | 'resiliee';
export type CategorieConv = 'propose' | 'active' | 'a_renouveler' | 'expiree' | 'refusee' | 'resiliee';

export type Partenaire = {
  id: string;
  nom: string;
  type_partenaire: string;
  pays: string | null;
  ville: string | null;
  contact_nom: string | null;
  contact_email: string | null;
  contact_telephone: string | null;
  statut: 'actif' | 'inactif';
  observations: string | null;
};

export const COLONNES_PARTENAIRE =
  'id, nom, type_partenaire, pays, ville, contact_nom, contact_email, contact_telephone, statut, observations';

export type Convention = {
  id: string;
  reference: string;
  partenaire_id: string;
  type_convention: string;
  titre: string;
  objet: string | null;
  date_debut: string;
  date_fin: string | null;
  tacite: boolean;
  statut: StatutConvention;
  date_signature: string | null;
  date_resiliation: string | null;
  motif: string | null;
};

export const COLONNES_CONVENTION =
  'id, reference, partenaire_id, type_convention, titre, objet, date_debut, date_fin, tacite, statut, date_signature, date_resiliation, motif';

export type PieceConvention = {
  id: string;
  chemin: string;
  nom_fichier: string;
  type_mime: string | null;
  taille: number | null;
  description: string | null;
};

export type StatsConventions = {
  partenaires_actifs: number;
  actives: number;
  a_decider: number;
  a_renouveler: number;
  expirees: number;
};

export const LIBELLE_TYPE_PARTENAIRE: Record<string, string> = {
  universite: 'Université',
  hopital: 'Hôpital',
  ong: 'ONG',
  entreprise: 'Entreprise',
  administration: 'Administration',
  organisation: 'Organisation internationale',
  autre: 'Autre',
};

export const LIBELLE_TYPE_CONVENTION: Record<string, string> = {
  cadre: 'Convention-cadre',
  stage: 'Stages',
  recherche: 'Recherche',
  echange: 'Échange',
  financement: 'Financement',
  autre: 'Autre',
};

export const LIBELLE_CATEGORIE: Record<CategorieConv, string> = {
  propose: 'En attente de décision',
  active: 'Active',
  a_renouveler: 'À renouveler',
  expiree: 'Expirée',
  refusee: 'Refusée',
  resiliee: 'Résiliée',
};

export const COULEUR_CATEGORIE: Record<CategorieConv, string> = {
  propose: 'bg-gold-100 text-navy-900',
  active: 'bg-green-50 text-green-700',
  a_renouveler: 'bg-gold-100 text-navy-900',
  expiree: 'bg-red-50 text-red-700',
  refusee: 'bg-red-50 text-red-700',
  resiliee: 'bg-slate-100 text-slate-600',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const categorieConvention = (c: Convention): CategorieConv => {
  if (c.statut === 'propose') return 'propose';
  if (c.statut === 'refusee') return 'refusee';
  if (c.statut === 'resiliee') return 'resiliee';
  if (c.date_fin && c.date_fin < aujourdhui()) return 'expiree';
  const limite = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
  if (c.date_fin && c.date_fin < limite) return 'a_renouveler';
  return 'active';
};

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

export const messageConv = (m: string): string => {
  if (m.includes('Indiquez le titre')) return 'Indiquez le titre de la convention.';
  if (m.includes('Type de convention')) return 'Type de convention invalide.';
  if (m.includes('Partenaire introuvable')) return 'Partenaire introuvable ou inactif.';
  if (m.includes('précéder la date de début')) return 'La date de fin ne peut pas précéder la date de début.';
  if (m.includes('déjà été traitée')) return 'Cette convention a déjà été traitée.';
  if (m.includes('déjà expirée')) return 'La convention serait déjà expirée à sa date de signature.';
  if (m.includes('Durée indéterminée')) return 'Durée indéterminée : rien à prolonger.';
  if (m.includes('postérieure')) return 'La nouvelle date de fin doit être postérieure à la date de fin actuelle.';
  if (m.includes('dans le passé')) return 'La nouvelle date de fin ne peut pas être dans le passé.';
  if (m.includes('précéder la signature')) return 'La résiliation ne peut pas précéder la signature.';
  if (m.includes('dans le futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Seule une convention')) return "Cette action n'est plus possible pour l'état actuel de la convention.";
  if (m.includes('introuvable')) return 'Convention introuvable : actualisez la page.';
  return 'Opération refusée : vérifiez vos droits.';
};
