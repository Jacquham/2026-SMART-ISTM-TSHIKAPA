export type Notification = {
  id: string;
  titre: string;
  message: string | null;
  lien: string | null;
  module: string | null;
  lue: boolean;
  cree_le: string;
};

export const COLONNES_NOTIFICATION = 'id, titre, message, lien, module, lue, cree_le';

export const EVENEMENT_MAJ = 'notifications-maj';

export const LIBELLE_MODULE: Record<string, string> = {
  taches: 'Tâches',
  incidents: 'Incidents',
  visas: 'Visas',
  budget: 'Budget',
  communication: 'Communication',
  achats: 'Achats',
  partenariats: 'Partenariats',
  personnel: 'Personnel',
  documents: 'Documents',
};

// Seuls les chemins internes simples sont suivis.
export const lienSur = (l: string | null): string | null => (l && /^\/[a-z0-9/_-]*$/.test(l) ? l : null);

export const dateHeureFr = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
