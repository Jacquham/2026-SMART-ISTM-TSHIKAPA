export type StatutVisa = 'brouillon' | 'soumis' | 'a_completer' | 'vise' | 'vise_reserves' | 'refuse' | 'retire';

export type Visa = {
  id: string;
  reference: string;
  objet: string;
  type_visa: string;
  description: string | null;
  urgence: string;
  date_limite: string | null;
  statut: StatutVisa;
  demandeur_id: string;
  demandeur_nom: string;
  decision_texte: string | null;
  decide_nom: string | null;
  decide_le: string | null;
  motif_retrait: string | null;
  cree_le: string;
  mis_a_jour: string;
};

export const COLONNES_VISA =
  'id, reference, objet, type_visa, description, urgence, date_limite, statut, demandeur_id, demandeur_nom, decision_texte, decide_nom, decide_le, motif_retrait, cree_le, mis_a_jour';

export type PieceVisa = { id: string; chemin: string; nom_fichier: string; taille: number | null; ajoute_le: string };

export type EvenementVisa = { id: string; action: string; auteur_nom: string; texte: string | null; cree_le: string };

export type StatsVisas = {
  a_viser: number;
  en_retard: number;
  mes_en_cours: number;
  a_completer: number;
  vises_30j: number;
  refuses_30j: number;
};

export const LIBELLE_TYPE_VISA: Record<string, string> = {
  note: 'Note',
  rapport: 'Rapport',
  convention: 'Convention',
  decision: 'Décision',
  correspondance: 'Correspondance',
  autre: 'Autre',
};

export const LIBELLE_URGENCE: Record<string, string> = {
  normale: 'Normale',
  haute: 'Haute',
  urgente: 'Urgente',
};

export const COULEUR_URGENCE: Record<string, string> = {
  normale: 'bg-sky-50 text-sky-600',
  haute: 'bg-gold-100 text-navy-900',
  urgente: 'bg-red-50 text-red-700',
};

export const ORDRE_URGENCE: Record<string, number> = { urgente: 0, haute: 1, normale: 2 };

export const LIBELLE_STATUT: Record<StatutVisa, string> = {
  brouillon: 'Brouillon (non soumis)',
  soumis: 'En attente de visa',
  a_completer: 'Complément demandé',
  vise: 'Visé',
  vise_reserves: 'Visé avec réserves',
  refuse: 'Refusé',
  retire: 'Retiré',
};

export const COULEUR_STATUT: Record<StatutVisa, string> = {
  brouillon: 'bg-slate-100 text-slate-600',
  soumis: 'bg-gold-100 text-navy-900',
  a_completer: 'bg-sky-50 text-sky-600',
  vise: 'bg-green-50 text-green-700',
  vise_reserves: 'bg-green-50 text-green-700',
  refuse: 'bg-red-50 text-red-700',
  retire: 'bg-slate-100 text-slate-600',
};

export const LIBELLE_ACTION: Record<string, string> = {
  creation: 'Demande créée',
  soumission: 'Demande soumise',
  complement: 'Complément apporté',
  vise: 'Visa accordé',
  vise_reserves: 'Visa accordé avec réserves',
  refuse: 'Visa refusé',
  a_completer: 'Complément demandé',
  retrait: 'Demande retirée',
};

export const enCours = (v: Visa): boolean =>
  v.statut === 'brouillon' || v.statut === 'soumis' || v.statut === 'a_completer';

export const MAX_PIECES = 10;
export const TAILLE_MAX = 10 * 1024 * 1024;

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
  if (nom.endsWith('.jpg') || nom.endsWith('.jpeg')) return 'image/jpeg';
  if (nom.endsWith('.png')) return 'image/png';
  if (nom.endsWith('.webp')) return 'image/webp';
  if (nom.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (nom.endsWith('.doc')) return 'application/msword';
  if (nom.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  return 'application/octet-stream';
};

export const messageVisa = (m: string): string => {
  if (m.includes('Réservé au personnel')) return "Réservé au personnel de l'Institut.";
  if (m.includes('ne déposent pas')) return "Le DG et l'auditeur ne déposent pas de demande de visa.";
  if (m.includes('objet')) return "Indiquez l'objet de la demande.";
  if (m.includes('Type de document')) return 'Type de document invalide.';
  if (m.includes('urgence')) return "Niveau d'urgence invalide.";
  if (m.includes('date limite')) return 'La date limite ne peut pas être dans le passé.';
  if (m.includes('Trop de demandes')) return 'Trop de demandes en cours : attendez leur traitement.';
  if (m.includes('Fichier introuvable') || m.includes('Chemin de fichier')) return "Le fichier n'a pas pu être enregistré : réessayez.";
  if (m.includes('introuvable')) return 'Demande introuvable : actualisez la page.';
  if (m.includes('Seul le demandeur')) return 'Seul le demandeur peut agir sur sa demande.';
  if (m.includes('Action impossible')) return "Cette action n'est plus possible pour l'état actuel de la demande.";
  if (m.includes('Maximum 10')) return 'Maximum 10 pièces par demande.';
  if (m.includes('au moins une pièce')) return 'Ajoutez au moins une pièce avant de soumettre.';
  if (m.includes('Précisez')) return 'Précisez ce qui a été complété.';
  if (m.includes('Réservé à la Direction')) return 'Réservé à la Direction générale.';
  if (m.includes('Décision invalide')) return 'Décision invalide.';
  if (m.includes('déjà été traitée')) return 'Cette demande a déjà été traitée.';
  if (m.includes('observation')) return 'Une observation est obligatoire pour cette décision.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  return 'Opération refusée : vérifiez vos droits.';
};
