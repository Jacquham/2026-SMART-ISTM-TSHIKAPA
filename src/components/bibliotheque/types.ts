export type TypeDoc = 'ouvrage' | 'memoire' | 'these' | 'article' | 'cours' | 'rapport' | 'recherche' | 'autre';
export type NiveauAcces = 'tous' | 'personnel';

export type DocumentBiblio = {
  id: string;
  titre: string;
  auteur: string | null;
  annee: number | null;
  type_doc: TypeDoc;
  domaine: string | null;
  mots_cles: string | null;
  description: string | null;
  niveau_acces: NiveauAcces;
  chemin: string;
  nom_fichier: string;
  taille: number | null;
  actif: boolean;
};

export const COLONNES_DOCUMENT =
  'id, titre, auteur, annee, type_doc, domaine, mots_cles, description, niveau_acces, chemin, nom_fichier, taille, actif';

export const LIBELLE_TYPE_DOC: Record<TypeDoc, string> = {
  ouvrage: 'Ouvrage',
  memoire: 'TFC ou mémoire',
  these: 'Thèse',
  article: 'Article',
  cours: 'Cours',
  rapport: 'Rapport',
  recherche: 'Recherche scientifique',
  autre: 'Autre',
};

export const LIBELLE_ACCES: Record<NiveauAcces, string> = {
  tous: 'Tous les lecteurs',
  personnel: 'Personnel seulement',
};

export const TAILLE_MAX = 25 * 1024 * 1024;

export const tailleLisible = (n: number | null): string => {
  if (!n) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  return `${Math.max(1, Math.round(n / 1024))} Ko`;
};

// Certains téléphones n'indiquent pas le type du fichier : on le déduit alors de l'extension.
export const mimeDe = (f: File): string => {
  if (f.type) return f.type;
  const nom = f.name.toLowerCase();
  if (nom.endsWith('.pdf')) return 'application/pdf';
  if (nom.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (nom.endsWith('.doc')) return 'application/msword';
  if (nom.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (nom.endsWith('.pptx')) return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  return 'application/octet-stream';
};
