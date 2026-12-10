export type StatutIncident = 'ouvert' | 'en_cours' | 'resolu' | 'clos' | 'annule';

export type Incident = {
  id: string;
  reference: string;
  titre: string;
  description: string;
  categorie: string;
  priorite: string;
  statut: StatutIncident;
  signale_par: string;
  signale_nom: string;
  assigne_a: string | null;
  assigne_nom: string | null;
  resolution: string | null;
  date_resolution: string | null;
  motif: string | null;
  cree_le: string;
  mis_a_jour: string;
};

export const COLONNES_INCIDENT =
  'id, reference, titre, description, categorie, priorite, statut, signale_par, signale_nom, assigne_a, assigne_nom, resolution, date_resolution, motif, cree_le, mis_a_jour';

export type NoteIncident = { id: string; auteur_nom: string; texte: string; cree_le: string };

export type Gestionnaire = { id: string; nom: string };

export type StatsIncidents = {
  mes_ouverts: number;
  a_confirmer: number;
  ouverts: number;
  en_cours: number;
  urgents: number;
  resolus_30j: number;
};

export const LIBELLE_CATEGORIE: Record<string, string> = {
  application: 'Application',
  compte: 'Compte et accès',
  materiel: 'Matériel',
  reseau: 'Réseau et connexion',
  donnees: 'Données et erreurs',
  autre: 'Autre',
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

export const ORDRE_PRIORITE: Record<string, number> = { urgente: 0, haute: 1, normale: 2, basse: 3 };

export const LIBELLE_STATUT: Record<StatutIncident, string> = {
  ouvert: 'Ouvert',
  en_cours: 'En cours',
  resolu: 'Résolu : à confirmer',
  clos: 'Clos',
  annule: 'Annulé',
};

export const COULEUR_STATUT: Record<StatutIncident, string> = {
  ouvert: 'bg-gold-100 text-navy-900',
  en_cours: 'bg-sky-50 text-sky-600',
  resolu: 'bg-green-50 text-green-700',
  clos: 'bg-slate-100 text-slate-600',
  annule: 'bg-slate-100 text-slate-600',
};

export const estActif = (i: Incident): boolean => i.statut === 'ouvert' || i.statut === 'en_cours';

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const dateHeureFr = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export const messageIncident = (m: string): string => {
  if (m.includes('Réservé au personnel')) return "Réservé au personnel de l'Institut.";
  if (m.includes('Réservé aux gestionnaires')) return 'Réservé aux gestionnaires des incidents.';
  if (m.includes('titre')) return 'Indiquez le titre du signalement.';
  if (m.includes('Décrivez')) return 'Décrivez le problème.';
  if (m.includes('Catégorie')) return 'Catégorie invalide.';
  if (m.includes('Priorité')) return 'Priorité invalide.';
  if (m.includes('Trop de signalements')) return 'Trop de signalements en cours : attendez leur traitement.';
  if (m.includes('Action impossible')) return "Cette action n'est plus possible pour l'état actuel de l'incident.";
  if (m.includes('Destinataire')) return 'Gestionnaire introuvable ou inactif.';
  if (m.includes('ne vous concerne pas')) return 'Cet incident ne vous concerne pas.';
  if (m.includes('clôturé')) return 'Cet incident est clôturé : plus de note possible.';
  if (m.includes('1 à 1000')) return 'La note doit contenir de 1 à 1000 caractères.';
  if (m.includes('résolution est obligatoire')) return "Indiquez comment l'incident a été résolu.";
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('Seul l')) return "Cette action est réservée à l'auteur du signalement.";
  if (m.includes('introuvable')) return 'Incident introuvable : actualisez la page.';
  return 'Opération refusée : vérifiez vos droits.';
};
