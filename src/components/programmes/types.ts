export type StatutProgramme = 'brouillon' | 'valide' | 'archive';

export type Programme = {
  id: string;
  code: string;
  section_id: string;
  grade: string;
  intitule: string;
  annee_debut: number;
  duree_semestres: number;
  description: string | null;
  statut: StatutProgramme;
  valide_le: string | null;
  intitule_officiel: string | null;
  parcours_officiel: string | null;
  reference_maquette: string | null;
  version_maquette: string | null;
  source_maquette_url: string | null;
  annee_application_debut: number | null;
  annee_application_fin: number | null;
  import_maquette_le: string | null;
};

export const COLONNES_PROGRAMME =
  'id, code, section_id, grade, intitule, annee_debut, duree_semestres, description, statut, valide_le, intitule_officiel, parcours_officiel, reference_maquette, version_maquette, source_maquette_url, annee_application_debut, annee_application_fin, import_maquette_le';

export type UniteEnseignement = {
  id: string;
  programme_id: string;
  code: string;
  intitule: string;
  semestre: number;
  credits: number;
  heures_cm: number;
  heures_td: number;
  heures_tp: number;
  heures_tpe: number | null;
  obligatoire: boolean;
  description: string | null;
  actif: boolean;
};

export const COLONNES_UE =
  'id, programme_id, code, intitule, semestre, credits, heures_cm, heures_td, heures_tp, heures_tpe, obligatoire, description, actif';

export type SupportCours = {
  id: string;
  ue_id: string;
  titre: string;
  type_support: string;
  niveau_acces: 'personnel' | 'ouvert';
  chemin: string;
  nom_fichier: string;
  type_mime: string | null;
  taille: number | null;
  actif: boolean;
  ajoute_le: string;
};

export const COLONNES_SUPPORT =
  'id, ue_id, titre, type_support, niveau_acces, chemin, nom_fichier, type_mime, taille, actif, ajoute_le';

export type SectionCourte = { id: string; code: string; intitule: string };

export type StatsProgrammes = {
  programmes_valides: number;
  brouillons: number;
  ue: number;
  supports: number;
  semestres_hors_norme: number;
};

export const LIBELLE_GRADE: Record<string, string> = {
  graduat: 'Graduat',
  licence: 'Licence',
  master: 'Master',
  doctorat: 'Doctorat',
};

export const LIBELLE_STATUT_PROGRAMME: Record<StatutProgramme, string> = {
  brouillon: 'Brouillon',
  valide: 'Validé',
  archive: 'Archivé',
};

export const LIBELLE_TYPE_SUPPORT: Record<string, string> = {
  syllabus: 'Syllabus',
  cours: 'Cours',
  td: 'Travaux dirigés',
  annales: 'Annales',
  autre: 'Autre',
};

export const LIBELLE_ACCES_SUPPORT: Record<string, string> = {
  personnel: 'Personnel seulement',
  ouvert: 'Ouvert aux lecteurs',
};

export const CREDITS_PAR_SEMESTRE = 30;

export const totalHeures = (u: UniteEnseignement): number => u.heures_cm + u.heures_td + u.heures_tp;

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const dateFr = (d: string): string => new Date(d).toLocaleDateString('fr-FR');

export const anneeCourante = (): number => new Date().getFullYear();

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
  return 'application/octet-stream';
};
