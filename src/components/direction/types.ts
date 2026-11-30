export type Indicateurs = {
  etudiants_total: number;
  etudiants_inscrits: number;
  etudiants_prealables: number;
  enseignants_actifs: number;
  cours_a_venir: number;
  cours_en_cours: number;
  cours_termines: number;
  heures_validees: number;
  heures_en_attente: number;
  affectations_a_valider: number;
  rapports_non_lus: number;
  decisions_commission_a_valider: number;
  decisions_ouvertes: number;
  decisions_en_retard: number;
  finances: { devise: string; exige: number; paye: number }[] | null;
};

export type DecisionComite = {
  id: string;
  reference: string;
  objet: string;
  description: string | null;
  responsable: string;
  echeance: string | null;
  statut: 'a_faire' | 'en_cours' | 'executee';
  date_decision: string;
};

export const COLONNES_DECISION = 'id, reference, objet, description, responsable, echeance, statut, date_decision';

export const LIBELLE_DECISION = { a_faire: 'À faire', en_cours: 'En cours', executee: 'Exécutée' } as const;
