export type StatutTache = 'a_faire' | 'en_cours' | 'terminee' | 'annulee';

export type Evenement = {
  id: string;
  titre: string;
  type_evt: string;
  date_debut: string;
  date_fin: string;
  heure_debut: string | null;
  lieu: string | null;
  description: string | null;
  portee: string;
  statut: 'actif' | 'annule';
  motif_annulation: string | null;
};

export const COLONNES_EVENEMENT =
  'id, titre, type_evt, date_debut, date_fin, heure_debut, lieu, description, portee, statut, motif_annulation';

export type Tache = {
  id: string;
  reference: string;
  titre: string;
  description: string | null;
  priorite: string;
  echeance: string | null;
  assigne_a: string;
  assigne_nom: string;
  cree_par: string;
  cree_par_nom: string;
  statut: StatutTache;
  date_cloture: string | null;
  note_cloture: string | null;
  motif_annulation: string | null;
  cree_le: string;
};

export const COLONNES_TACHE =
  'id, reference, titre, description, priorite, echeance, assigne_a, assigne_nom, cree_par, cree_par_nom, statut, date_cloture, note_cloture, motif_annulation, cree_le';

export type NoteTache = { id: string; auteur_nom: string; texte: string; cree_le: string };

export type Assignable = { id: string; nom: string };

export type StatsAgenda = {
  evenements_30j: number;
  mes_a_faire: number;
  mes_en_cours: number;
  mes_en_retard: number;
  confiees_ouvertes: number;
  confiees_en_retard: number;
  total_ouvertes: number;
  total_en_retard: number;
};

export const LIBELLE_TYPE_EVT: Record<string, string> = {
  academique: 'Académique',
  examens: 'Examens',
  administratif: 'Administratif',
  ferie: 'Jour férié ou fermeture',
  reunion: 'Réunion',
  evenement: 'Événement',
  autre: 'Autre',
};

export const COULEUR_TYPE_EVT: Record<string, string> = {
  academique: 'bg-green-50 text-green-700',
  examens: 'bg-red-50 text-red-700',
  administratif: 'bg-navy-50 text-navy-700',
  ferie: 'bg-gold-100 text-navy-900',
  reunion: 'bg-sky-50 text-sky-600',
  evenement: 'bg-sky-50 text-sky-600',
  autre: 'bg-slate-100 text-slate-600',
};

export const LIBELLE_PORTEE: Record<string, string> = {
  personnel: 'Tout le personnel',
  direction: 'Direction seulement',
};

export const LIBELLE_PRIORITE: Record<string, string> = {
  basse: 'Basse',
  normale: 'Normale',
  haute: 'Haute',
  urgente: 'Urgente',
};

export const COULEUR_PRIORITE: Record<string, string> = {
  basse: 'bg-slate-100 text-slate-600',
  normale: 'bg-sky-50 text-sky-600',
  haute: 'bg-gold-100 text-navy-900',
  urgente: 'bg-red-50 text-red-700',
};

export const LIBELLE_STATUT_TACHE: Record<StatutTache, string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  terminee: 'Terminée',
  annulee: 'Annulée',
};

export const COULEUR_STATUT_TACHE: Record<StatutTache, string> = {
  a_faire: 'bg-gold-100 text-navy-900',
  en_cours: 'bg-sky-50 text-sky-600',
  terminee: 'bg-green-50 text-green-700',
  annulee: 'bg-slate-100 text-slate-600',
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

export const heureCourte = (h: string | null): string => (h ? h.slice(0, 5) : '');

export const moisTitre = (d: string): string => {
  const s = new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const periodeEvenement = (e: Evenement): string =>
  e.date_fin === e.date_debut ? dateFr(e.date_debut) : `du ${dateFr(e.date_debut)} au ${dateFr(e.date_fin)}`;

export const estOuverte = (t: Tache): boolean => t.statut === 'a_faire' || t.statut === 'en_cours';

export const enRetard = (t: Tache): boolean => estOuverte(t) && t.echeance !== null && t.echeance < aujourdhui();

export const messageAgenda = (m: string): string => {
  if (m.includes('déjà annulé')) return 'Cet événement est déjà annulé.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Indiquez le titre')) return 'Indiquez le titre.';
  if (m.includes('Priorité')) return 'Priorité invalide.';
  if (m.includes('dans le passé')) return "L'échéance ne peut pas être dans le passé.";
  if (m.includes('Destinataire')) return 'Destinataire introuvable ou inactif.';
  if (m.includes('ne vous concerne pas')) return 'Cette tâche ne vous concerne pas.';
  if (m.includes('Seul le destinataire')) return 'Seul le destinataire peut démarrer la tâche.';
  if (m.includes('Seul l')) return "Cette action est réservée à l'auteur de la tâche.";
  if (m.includes('Action impossible')) return "Cette action n'est plus possible pour l'état actuel de la tâche.";
  if (m.includes('clôturée')) return 'Cette tâche est clôturée : plus de note possible.';
  if (m.includes('1 à 1000')) return 'La note doit contenir de 1 à 1000 caractères.';
  if (m.includes('introuvable')) return 'Élément introuvable : actualisez la page.';
  return 'Opération refusée : vérifiez vos droits.';
};
