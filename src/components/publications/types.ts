export type StatutPub = 'en_preparation' | 'soumise' | 'acceptee' | 'publiee' | 'refusee';

export type Publication = {
  id: string;
  reference: string;
  titre: string;
  type_pub: string;
  revue: string | null;
  annee: number | null;
  doi: string | null;
  url: string | null;
  resume: string | null;
  domaine: string | null;
  mots_cles: string | null;
  statut: StatutPub;
  date_soumission: string | null;
  date_acceptation: string | null;
  date_publication: string | null;
  mis_a_jour: string;
};

export const COLONNES_PUBLICATION =
  'id, reference, titre, type_pub, revue, annee, doi, url, resume, domaine, mots_cles, statut, date_soumission, date_acceptation, date_publication, mis_a_jour';

export type Auteur = { id: string; ordre: number; nom: string; enseignant_id: string | null };

export type Fichier = {
  id: string;
  chemin: string;
  nom_fichier: string;
  taille: number | null;
  description: string | null;
  ajoute_le: string;
};

export type BilanPub = {
  par_annee: { annee: number | null; nb: number }[];
  par_type: { type: string; nb: number }[];
  par_auteur: { nom: string; nb: number }[];
};

export const LIBELLE_TYPE_PUB: Record<string, string> = {
  article: 'Article',
  ouvrage: 'Ouvrage',
  chapitre: "Chapitre d'ouvrage",
  communication: 'Communication',
  rapport: 'Rapport de recherche',
  these: 'Thèse',
  autre: 'Autre',
};

export const LIBELLE_STATUT_PUB: Record<StatutPub, string> = {
  en_preparation: 'En préparation',
  soumise: 'Soumise',
  acceptee: 'Acceptée',
  publiee: 'Publiée',
  refusee: 'Refusée',
};

export const COULEUR_STATUT_PUB: Record<StatutPub, string> = {
  en_preparation: 'bg-slate-100 text-slate-600',
  soumise: 'bg-gold-100 text-navy-900',
  acceptee: 'bg-sky-50 text-sky-600',
  publiee: 'bg-green-50 text-green-700',
  refusee: 'bg-red-50 text-red-700',
};

export const TRANSITIONS: Record<StatutPub, { statut: StatutPub; libelle: string; date: boolean }[]> = {
  en_preparation: [
    { statut: 'soumise', libelle: 'Marquer comme soumise', date: true },
    { statut: 'publiee', libelle: 'Marquer comme publiée', date: true },
  ],
  soumise: [
    { statut: 'acceptee', libelle: 'Marquer comme acceptée', date: true },
    { statut: 'publiee', libelle: 'Marquer comme publiée', date: true },
    { statut: 'refusee', libelle: 'Marquer comme refusée', date: false },
    { statut: 'en_preparation', libelle: 'Retirer de la soumission', date: false },
  ],
  acceptee: [{ statut: 'publiee', libelle: 'Marquer comme publiée', date: true }],
  refusee: [{ statut: 'en_preparation', libelle: 'Remettre en préparation', date: false }],
  publiee: [],
};

export const LABEL_DATE: Partial<Record<StatutPub, string>> = {
  soumise: 'Date de soumission',
  acceptee: "Date d'acceptation",
  publiee: 'Date de publication',
};

export const TAILLE_MAX = 25 * 1024 * 1024;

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

export const mimeDe = (f: File): string => {
  if (f.type) return f.type;
  const nom = f.name.toLowerCase();
  if (nom.endsWith('.pdf')) return 'application/pdf';
  if (nom.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (nom.endsWith('.doc')) return 'application/msword';
  return 'application/octet-stream';
};

export const urlSure = (u: string | null): string | null => (u && /^https?:\/\/\S+$/.test(u) ? u : null);

export const messagePub = (m: string): string => {
  if (m.includes('Réservé')) return 'Opération réservée au secrétariat général à la recherche.';
  if (m.includes('titre')) return 'Indiquez le titre de la publication.';
  if (m.includes('Type de publication')) return 'Type de publication invalide.';
  if (m.includes('Année')) return 'Année invalide.';
  if (m.includes('DOI')) return 'DOI invalide (exemple : 10.1234/abcd).';
  if (m.includes('Adresse web')) return 'Adresse web invalide (commence par http ou https).';
  if (m.includes('1 à 30')) return 'Indiquez de 1 à 30 auteurs.';
  if (m.includes('un nom')) return 'Chaque auteur doit avoir un nom.';
  if (m.includes('Enseignant')) return 'Enseignant introuvable.';
  if (m.includes('pas possible')) return "Ce changement de statut n'est pas possible.";
  if (m.includes('date est obligatoire')) return 'La date est obligatoire et ne peut pas être dans le futur.';
  if (m.includes('précéder')) return "La date ne peut pas précéder l'étape précédente.";
  if (m.includes('Maximum 10')) return 'Maximum 10 fichiers par publication.';
  if (m.includes('Fichier introuvable') || m.includes('Chemin de fichier')) return "Le fichier n'a pas pu être enregistré : réessayez.";
  if (m.includes('introuvable')) return 'Publication introuvable : actualisez la page.';
  return 'Opération refusée : vérifiez vos droits et les champs.';
};
