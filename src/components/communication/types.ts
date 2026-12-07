export type StatutCom = 'brouillon' | 'soumis' | 'publie' | 'refuse' | 'retire';

export type Communication = {
  id: string;
  reference: string;
  type_com: string;
  titre: string;
  contenu: string;
  audience: 'personnel' | 'direction';
  date_evenement: string | null;
  heure: string | null;
  lieu: string | null;
  statut: StatutCom;
  motif_decision: string | null;
  publie_le: string | null;
  epingle: boolean;
  cree_le: string;
};

export const COLONNES_COMMUNICATION =
  'id, reference, type_com, titre, contenu, audience, date_evenement, heure, lieu, statut, motif_decision, publie_le, epingle, cree_le';

export type StatsCommunication = {
  publiees: number;
  a_valider: number;
  brouillons: number;
  evenements_a_venir: number;
};

export const LIBELLE_TYPE_COM: Record<string, string> = {
  annonce: 'Annonce',
  communique: 'Communiqué',
  note_service: 'Note de service',
  evenement: 'Événement',
};

export const LIBELLE_STATUT_COM: Record<StatutCom, string> = {
  brouillon: 'Brouillon',
  soumis: 'En attente de validation',
  publie: 'Publiée',
  refuse: 'Refusée',
  retire: 'Retirée',
};

export const LIBELLE_AUDIENCE: Record<string, string> = {
  personnel: 'Tout le personnel',
  direction: 'Direction seulement',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const heureCourte = (h: string | null): string => (h ? h.slice(0, 5) : '');

export const dateHeureFr = (iso: string): string =>
  new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
