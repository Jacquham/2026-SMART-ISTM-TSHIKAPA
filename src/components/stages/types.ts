export type StatutStage = 'planifie' | 'en_cours' | 'termine' | 'annule';

export type Lieu = {
  id: string;
  nom: string;
  type_lieu: string;
  ville: string | null;
  contact: string | null;
  telephone: string | null;
  capacite: number;
  convention_ref: string | null;
  convention_fin: string | null;
  statut: 'actif' | 'inactif';
  observations: string | null;
};

export const COLONNES_LIEU =
  'id, nom, type_lieu, ville, contact, telephone, capacite, convention_ref, convention_fin, statut, observations';

export type Affectation = {
  id: string;
  reference: string;
  etudiant_id: string;
  etudiant_nom: string;
  etudiant_matricule: string | null;
  promotion: string | null;
  section_code: string | null;
  lieu_id: string;
  service: string | null;
  date_debut: string;
  date_fin: string;
  encadreur_nom: string | null;
  statut: StatutStage;
  motif_annulation: string | null;
  note: number | null;
  appreciation: string | null;
  rapport_remis: boolean;
  valide: boolean | null;
};

export const COLONNES_AFFECTATION =
  'id, reference, etudiant_id, etudiant_nom, etudiant_matricule, promotion, section_code, lieu_id, service, date_debut, date_fin, encadreur_nom, statut, motif_annulation, note, appreciation, rapport_remis, valide';

export type EtudiantTrouve = {
  id: string;
  matricule: string | null;
  nom: string | null;
  prenom: string | null;
  promotion: string | null;
  statut: string | null;
};

export type StatsStages = {
  planifies: number;
  en_cours: number;
  a_cloturer: number;
  termines: number;
  lieux_actifs: number;
  conventions_a_renouveler: number;
};

export const LIBELLE_TYPE_LIEU: Record<string, string> = {
  hopital: 'Hôpital',
  centre_sante: 'Centre de santé',
  dispensaire: 'Dispensaire',
  clinique: 'Clinique',
  ecole: 'École',
  autre: 'Autre',
};

export const LIBELLE_STATUT_STAGE: Record<StatutStage, string> = {
  planifie: 'Planifié',
  en_cours: 'En cours',
  termine: 'Terminé',
  annule: 'Annulé',
};

export const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const dateFr = (d: string): string => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR');

export const etatConvention = (l: Lieu): { texte: string; classe: string } => {
  if (!l.convention_fin) return { texte: 'Aucune convention', classe: 'bg-red-50 text-red-700' };
  if (l.convention_fin < aujourdhui()) {
    return { texte: `Convention expirée le ${dateFr(l.convention_fin)}`, classe: 'bg-red-50 text-red-700' };
  }
  const limite = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  if (l.convention_fin < limite) {
    return { texte: `Convention jusqu'au ${dateFr(l.convention_fin)} (à renouveler)`, classe: 'bg-gold-100 text-navy-900' };
  }
  return { texte: `Convention jusqu'au ${dateFr(l.convention_fin)}`, classe: 'bg-green-50 text-green-700' };
};

export const messageStage = (m: string): string => {
  if (m.includes('précéder')) return 'La date de fin ne peut pas précéder la date de début.';
  if (m.includes('dépasser un an')) return 'Un stage ne peut pas dépasser un an.';
  if (m.includes('Enseignant')) return 'Enseignant introuvable ou inactif.';
  if (m.includes('inactif')) return 'Ce lieu de stage est inactif.';
  if (m.includes('convention')) return 'La convention de ce lieu ne couvre pas toute la période du stage.';
  if (m.includes('déjà un stage')) return 'Cet étudiant a déjà un stage sur cette période.';
  if (m.includes('capacité')) return "La capacité d'accueil de ce lieu est atteinte sur cette période.";
  if (m.includes('avant sa date')) return 'Le stage ne peut pas démarrer avant sa date de début.';
  if (m.includes('Seul un stage')) return "Cette action n'est plus possible pour l'état actuel du stage.";
  if (m.includes('plus être annulé')) return 'Ce stage ne peut plus être annulé.';
  if (m.includes('note')) return 'La note doit être comprise entre 0 et 20.';
  if (m.includes('validé')) return 'Indiquez si le stage est validé.';
  if (m.includes('motif')) return 'Un motif est obligatoire pour annuler.';
  return 'Opération refusée : réservée au responsable des stages.';
};
