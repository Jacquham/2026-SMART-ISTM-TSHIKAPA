export const DELAI_INACTIVITE_MIN = 30;
export const AVERTISSEMENT_MIN = 2;

export type LigneAudit = {
  id: number;
  cree_le: string;
  utilisateur_id: string | null;
  utilisateur_nom: string;
  action: string;
  table_name: string;
  record_id: string | null;
  masque: boolean;
  details: unknown;
};

export type PageAudit = { total: number; lignes: LigneAudit[] };

export type ListesAudit = { tables: string[]; actions: string[] };

export type ControleStats = {
  actions_24h: number;
  actions_7j: number;
  utilisateurs_7j: number;
  ouvertures_session_7j: number;
  suppressions_7j: number;
  roles_modifies_7j: number;
  comptes_actifs: number;
  comptes_suspendus: number;
  comptes_revoques: number;
  sans_role: number;
  mdp_a_changer: number;
  par_table_7j: { table: string; nb: number }[];
  par_utilisateur_7j: { nom: string; nb: number }[];
};

export type CompteSurveille = {
  id: string;
  nom: string;
  email: string | null;
  statut: string | null;
  doit_changer_mdp: boolean;
  sans_role: boolean;
};

export type OperationSauvegarde = {
  date_operation: string;
  type_op: string;
  support: string | null;
};

export type EtatSauvegardes = {
  derniere_sauvegarde: OperationSauvegarde | null;
  derniere_fichiers: OperationSauvegarde | null;
  dernier_test: OperationSauvegarde | null;
  echecs_30j: number;
  total: number;
};

export type EntreeSauvegarde = {
  id: string;
  type_op: string;
  date_operation: string;
  support: string | null;
  taille_mo: number | null;
  statut: 'reussie' | 'echec';
  duree_min: number | null;
  observations: string | null;
  enregistre_nom: string;
  cree_le: string;
};

export const COLONNES_SAUVEGARDE =
  'id, type_op, date_operation, support, taille_mo, statut, duree_min, observations, enregistre_nom, cree_le';

export const LIBELLE_ACTION_AUDIT: Record<string, string> = {
  INSERT: 'Création',
  UPDATE: 'Modification',
  DELETE: 'Suppression',
  OUVERTURE_SESSION: 'Ouverture de session',
  DECONNEXION: 'Déconnexion',
  DECONNEXION_INACTIVITE: 'Déconnexion pour inactivité',
  DECONNEXION_GLOBALE: 'Déconnexion de tous les appareils',
  CHANGEMENT_MDP: 'Changement de mot de passe',
  EXPORT_CONFIGURATION: 'Export de la configuration',
};

export const COULEUR_ACTION_AUDIT: Record<string, string> = {
  INSERT: 'bg-green-50 text-green-700',
  UPDATE: 'bg-sky-50 text-sky-600',
  DELETE: 'bg-red-50 text-red-700',
};

export const LIBELLE_TYPE_SAUVEGARDE: Record<string, string> = {
  sauvegarde_automatique: 'Sauvegarde automatique de la base',
  export_manuel: 'Export manuel de la base',
  sauvegarde_fichiers: 'Sauvegarde des fichiers (stockage)',
  test_restauration: 'Test de restauration',
  restauration: 'Restauration réelle',
};

export const libelleAction = (a: string): string => LIBELLE_ACTION_AUDIT[a] ?? a;

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const dateHeureFr = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export const joursDepuis = (d: string): number =>
  Math.floor((Date.now() - new Date(`${d}T12:00:00`).getTime()) / 86400000);

export const verifierMotDePasse = (mdp: string): string | null => {
  if (mdp.length < 12) return 'Le mot de passe doit contenir au moins 12 caractères.';
  if (!/[a-z]/.test(mdp) || !/[A-Z]/.test(mdp) || !/[0-9]/.test(mdp)) {
    return 'Utilisez au moins une minuscule, une majuscule et un chiffre.';
  }
  return null;
};

export const messageSecurite = (m: string): string => {
  if (m.includes('Réservé')) return 'Opération non autorisée pour votre rôle.';
  if (m.includes('Type d')) return "Type d'opération invalide.";
  if (m.includes('date')) return 'La date doit être comprise dans les 12 derniers mois, sans être dans le futur.';
  if (m.includes('observation')) return 'Une observation d\u2019au moins 10 caractères est obligatoire pour un échec ou une restauration réelle.';
  if (m.includes('support')) return "Indiquez où se trouve la sauvegarde (support ou emplacement).";
  if (m.includes('Statut')) return 'Statut invalide.';
  return 'Opération refusée : vérifiez vos droits et les champs.';
};
