export type StatutMemoire =
  | 'propose'
  | 'valide'
  | 'refuse'
  | 'depose'
  | 'soutenance_planifiee'
  | 'soutenu'
  | 'abandonne';

export type Memoire = {
  id: string;
  reference: string;
  etudiant_id: string;
  etudiant_nom: string;
  etudiant_matricule: string | null;
  promotion: string | null;
  section_code: string | null;
  type_travail: string;
  titre: string;
  resume: string | null;
  annee_academique: string | null;
  directeur_nom: string | null;
  statut: StatutMemoire;
  motif: string | null;
  date_depot: string | null;
  date_soutenance: string | null;
  heure: string | null;
  lieu: string | null;
  note: number | null;
  decision: string | null;
  observations: string | null;
};

export const COLONNES_MEMOIRE =
  'id, reference, etudiant_id, etudiant_nom, etudiant_matricule, promotion, section_code, type_travail, titre, resume, annee_academique, directeur_nom, statut, motif, date_depot, date_soutenance, heure, lieu, note, decision, observations';

export type MembreJury = { id: string; nom: string; role: string };

export type EtudiantTrouve = {
  id: string;
  matricule: string | null;
  nom: string | null;
  prenom: string | null;
  promotion: string | null;
  statut: string | null;
};

export type StatsMemoires = {
  propositions: number;
  en_redaction: number;
  deposes: number;
  soutenances_a_venir: number;
  a_enregistrer: number;
  soutenus: number;
};

export const LIBELLE_TYPE_TRAVAIL: Record<string, string> = {
  tfc: 'TFC',
  memoire: 'Mémoire',
  these: 'Thèse',
};

export const LIBELLE_STATUT_MEMOIRE: Record<StatutMemoire, string> = {
  propose: 'Sujet proposé',
  valide: 'Sujet validé',
  refuse: 'Sujet refusé',
  depose: 'Déposé',
  soutenance_planifiee: 'Soutenance planifiée',
  soutenu: 'Soutenu',
  abandonne: 'Abandonné',
};

export const LIBELLE_ROLE_JURY: Record<string, string> = {
  president: 'Président',
  rapporteur: 'Rapporteur',
  membre: 'Membre',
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

export const messageMemoire = (m: string): string => {
  if (m.includes('directeur')) return 'Indiquez le directeur du travail.';
  if (m.includes('déjà un travail')) return 'Cet étudiant a déjà un travail de ce type en cours ou soutenu.';
  if (m.includes('Enseignant')) return 'Enseignant introuvable ou inactif.';
  if (m.includes('titre')) return 'Indiquez le titre du travail.';
  if (m.includes('traité')) return 'Ce sujet a déjà été traité.';
  if (m.includes('abandonné')) return 'Ce travail ne peut plus être abandonné.';
  if (m.includes('motif')) return 'Un motif est obligatoire.';
  if (m.includes('futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('passé')) return 'La date de soutenance ne peut pas être dans le passé.';
  if (m.includes('de 3 à 7')) return 'Le jury doit compter de 3 à 7 membres.';
  if (m.includes('un seul président')) return 'Le jury doit avoir un seul président et au moins un rapporteur.';
  if (m.includes('Rôle')) return 'Rôle de jury invalide.';
  if (m.includes('avoir un nom')) return 'Chaque membre du jury doit avoir un nom.';
  if (m.includes('pas encore eu lieu')) return "La soutenance n'a pas encore eu lieu.";
  if (m.includes('inférieure à 10')) return 'Une note inférieure à 10 ne peut pas être admise.';
  if (m.includes('note')) return 'La note doit être comprise entre 0 et 20.';
  if (m.includes('Décision')) return 'Décision invalide.';
  if (m.includes('Seul')) return "Cette action n'est plus possible pour l'état actuel du travail.";
  if (m.includes('introuvable')) return 'Élément introuvable : actualisez la page.';
  return 'Opération refusée : réservée au secrétariat général à la recherche.';
};
