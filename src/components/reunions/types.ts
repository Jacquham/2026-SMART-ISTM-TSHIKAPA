export type StatutReunion = 'planifiee' | 'tenue' | 'annulee';
export type PresenceParticipant = 'convoque' | 'present' | 'absent' | 'excuse';
export type StatutAction = 'a_faire' | 'en_cours' | 'faite' | 'annulee';

export type Reunion = {
  id: string;
  reference: string;
  titre: string;
  type_reunion: string;
  date_reunion: string;
  heure: string | null;
  lieu: string | null;
  ordre_du_jour: string | null;
  statut: StatutReunion;
  compte_rendu: string | null;
  motif_annulation: string | null;
};

export const COLONNES_REUNION =
  'id, reference, titre, type_reunion, date_reunion, heure, lieu, ordre_du_jour, statut, compte_rendu, motif_annulation';

export type Participant = {
  id: string;
  reunion_id: string;
  nom: string;
  fonction: string | null;
  presence: PresenceParticipant;
  actif: boolean;
};

export const COLONNES_PARTICIPANT = 'id, reunion_id, nom, fonction, presence, actif';

export type ActionReunion = {
  id: string;
  reunion_id: string;
  description: string;
  responsable: string | null;
  echeance: string | null;
  statut: StatutAction;
  date_realisation: string | null;
};

export const COLONNES_ACTION = 'id, reunion_id, description, responsable, echeance, statut, date_realisation';

export type PieceReunion = {
  id: string;
  chemin: string;
  nom_fichier: string;
  type_mime: string | null;
  taille: number | null;
  description: string | null;
};

export type StatsReunions = {
  a_venir: number;
  a_cloturer: number;
  tenues_mois: number;
  actions_ouvertes: number;
  actions_en_retard: number;
};

export const LIBELLE_TYPE_REUNION: Record<string, string> = {
  administrative: 'Administrative',
  direction: 'Direction',
  pedagogique: 'Pédagogique',
  comite: 'Comité',
  autre: 'Autre',
};

export const LIBELLE_STATUT_REUNION: Record<StatutReunion, string> = {
  planifiee: 'Planifiée',
  tenue: 'Tenue',
  annulee: 'Annulée',
};

export const LIBELLE_PRESENCE: Record<PresenceParticipant, string> = {
  convoque: 'Convoqué',
  present: 'Présent',
  absent: 'Absent',
  excuse: 'Excusé',
};

export const LIBELLE_ACTION: Record<StatutAction, string> = {
  a_faire: 'À faire',
  en_cours: 'En cours',
  faite: 'Faite',
  annulee: 'Annulée',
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

export const tailleLisible = (n: number | null): string => {
  if (!n) return '';
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`;
  return `${Math.max(1, Math.round(n / 1024))} Ko`;
};

export const TAILLE_MAX = 10 * 1024 * 1024;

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
