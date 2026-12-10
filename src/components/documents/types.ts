export type StatutDoc = 'actif' | 'archive' | 'destruction_proposee' | 'detruit';

export type Doc = {
  id: string;
  reference: string;
  titre: string;
  categorie: string;
  confidentialite: string;
  service: string | null;
  date_document: string | null;
  description: string | null;
  mots_cles: string | null;
  statut: StatutDoc;
  archive_le: string | null;
  echeance_conservation: string | null;
  sort_final: string | null;
  motif: string | null;
  reference_pv: string | null;
  detruit_le: string | null;
};

export const COLONNES_DOC =
  'id, reference, titre, categorie, confidentialite, service, date_document, description, mots_cles, statut, archive_le, echeance_conservation, sort_final, motif, reference_pv, detruit_le';

export type VersionDoc = {
  id: string;
  numero: number;
  chemin: string;
  nom_fichier: string;
  taille: number | null;
  commentaire: string | null;
  ajoute_le: string;
};

export const COLONNES_VERSION = 'id, numero, chemin, nom_fichier, taille, commentaire, ajoute_le';

export type Regle = { id: string; categorie: string; duree_ans: number | null; sort_final: string };

export const COLONNES_REGLE = 'id, categorie, duree_ans, sort_final';

export type StatsDocuments = {
  actifs: number;
  archives: number;
  a_examiner: number;
  destruction_proposee: number;
  detruits: number;
};

export const LIBELLE_CATEGORIE_DOC: Record<string, string> = {
  administratif: 'Administratif',
  academique: 'Académique',
  financier: 'Financier',
  rh: 'Ressources humaines',
  juridique: 'Juridique',
  qualite: 'Qualité',
  autre: 'Autre',
};

export const LIBELLE_CONFIDENTIALITE: Record<string, string> = {
  interne: 'Interne (tout le personnel)',
  direction: 'Direction',
  confidentiel: 'Confidentiel (DG, SGAD, auditeur)',
};

export const LIBELLE_STATUT_DOC: Record<StatutDoc, string> = {
  actif: 'Actif',
  archive: 'Archivé',
  destruction_proposee: 'Destruction proposée',
  detruit: 'Détruit',
};

export const LIBELLE_SORT: Record<string, string> = {
  detruire: 'Destruction à échéance',
  conserver: 'Conservation définitive',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const dateHeureFr = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export const delaiEchu = (d: Doc): boolean =>
  d.statut === 'archive' &&
  d.sort_final === 'detruire' &&
  d.echeance_conservation !== null &&
  d.echeance_conservation <= aujourdhui();

export const tailleLisible = (n: number | null): string => {
  if (!n) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  return `${Math.max(1, Math.round(n / 1024))} Ko`;
};

export const TAILLE_MAX = 25 * 1024 * 1024;

// Certains téléphones n'indiquent pas le type du fichier : on le déduit alors de l'extension.
export const mimeDe = (f: File): string => {
  if (f.type) return f.type;
  const nom = f.name.toLowerCase();
  if (nom.endsWith('.pdf')) return 'application/pdf';
  if (nom.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (nom.endsWith('.doc')) return 'application/msword';
  if (nom.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (nom.endsWith('.pptx')) return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (nom.endsWith('.jpg') || nom.endsWith('.jpeg')) return 'image/jpeg';
  if (nom.endsWith('.png')) return 'image/png';
  if (nom.endsWith('.webp')) return 'image/webp';
  return 'application/octet-stream';
};

export const messageDoc = (m: string): string => {
  if (m.includes('actif peut recevoir')) return 'Seul un document actif peut recevoir une nouvelle version.';
  if (m.includes('Chemin de fichier') || m.includes('Fichier introuvable')) return "Le fichier n'a pas pu être enregistré : réessayez.";
  if (m.includes('au moins un fichier')) return "Ajoutez au moins un fichier avant d'archiver.";
  if (m.includes('actif peut être archivé')) return 'Seul un document actif peut être archivé.';
  if (m.includes('Règle de conservation')) return 'Aucune règle de conservation pour cette catégorie.';
  if (m.includes('peut être restauré')) return 'Seul un document archivé peut être restauré.';
  if (m.includes('proposition de destruction')) return "Seul un document archivé peut faire l'objet d'une proposition de destruction.";
  if (m.includes('pas échu')) return "Le délai de conservation n'est pas échu.";
  if (m.includes('ne prévoit pas')) return 'La règle de cette catégorie prévoit une conservation définitive.';
  if (m.includes('destruction proposée')) return "Cette destruction n'est plus en attente de décision.";
  if (m.includes('procès-verbal')) return 'La référence du procès-verbal est obligatoire.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Durée invalide')) return 'Durée invalide : de 1 à 100 ans.';
  if (m.includes('introuvable')) return 'Élément introuvable : actualisez la page.';
  if (m.includes('Direction générale')) return 'Réservé à la Direction générale.';
  return 'Opération refusée : vérifiez vos droits.';
};
