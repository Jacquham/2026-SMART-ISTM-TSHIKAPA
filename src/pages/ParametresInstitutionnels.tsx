
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import ListeSections from '../components/sections/ListeSections';
import NouvelleSection from '../components/sections/NouvelleSection';
import type { SectionLigne } from '../components/sections/types';

type Onglet = 'PAR-01' | 'PAR-02' | 'PAR-03';

type AnneeAcademique = {
  id: string;
  libelle: string;
  date_debut: string;
  date_fin: string;
  statut: 'inactive' | 'en_cours' | 'cloturee';
  est_active: boolean;
};

type Evenement = {
  id: string;
  titre: string;
  type_evt: string;
  date_debut: string;
  date_fin: string;
  heure_debut: string | null;
  lieu: string | null;
  description: string | null;
  portee: 'personnel' | 'direction';
  statut: 'actif' | 'annule';
  motif_annulation: string | null;
};

const TYPES_EVENEMENTS = [
  'academique',
  'examens',
  'administratif',
  'ferie',
  'reunion',
  'evenement',
  'autre',
] as const;

const FORMAT_DATE = (date: string) => {
  if (!date) return '—';
  return new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR');
};

const RUBRIQUES_BAREMES = [
  {
    id: 'BAR-01',
    titre: 'Barème de notation',
    description: 'Notes, échelles et seuils de validation.',
  },
  {
    id: 'BAR-02',
    titre: 'Crédits et unités d’enseignement',
    description: 'Crédits et volumes horaires des UE.',
  },
  {
    id: 'BAR-03',
    titre: 'Délibération et validation',
    description: 'Validation et correction des notes.',
  },
  {
    id: 'BAR-04',
    titre: 'Règles financières',
    description: 'Devises, paiements et contrôles.',
  },
  {
    id: 'BAR-05',
    titre: 'Références réglementaires',
    description: 'Textes officiels et décisions institutionnelles.',
  },
] as const;

type BaremeId = typeof RUBRIQUES_BAREMES[number]['id'];

export default function ParametresInstitutionnels() {
  const { aRole } = useAuth();

  const [onglet, setOnglet] = useState<Onglet>('PAR-01');
  const [baremeSelectionne, setBaremeSelectionne] = useState<BaremeId | null>(null);

  const [sections, setSections] = useState<SectionLigne[]>([]);
  const [chargement, setChargement] = useState(false);

  const [annees, setAnnees] = useState<AnneeAcademique[]>([]);
  const [evenements, setEvenements] = useState<Evenement[]>([]);
  const [chargementPAR01, setChargementPAR01] = useState(false);

  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  const [libelle, setLibelle] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [anneeEnEdition, setAnneeEnEdition] = useState<string | null>(null);
  const [enregistrementAnnee, setEnregistrementAnnee] = useState(false);

  const [evenementEnEdition, setEvenementEnEdition] = useState<string | null>(null);
  const [titre, setTitre] = useState('');
  const [typeEvt, setTypeEvt] = useState<string>('academique');
  const [evenementDebut, setEvenementDebut] = useState('');
  const [evenementFin, setEvenementFin] = useState('');
  const [heureDebut, setHeureDebut] = useState('');
  const [lieu, setLieu] = useState('');
  const [description, setDescription] = useState('');
  const [portee, setPortee] = useState<'personnel' | 'direction'>('direction');
  const [motifAnnulation, setMotifAnnulation] = useState('');
  const [enregistrementEvenement, setEnregistrementEvenement] = useState(false);

  const autorise = aRole('admin_central') || aRole('dg');

  const chargerSections = useCallback(async () => {
    setChargement(true);

    const { data, error } = await supabase
      .from('sections')
      .select('id, code, intitule, type, actif, parent_id')
      .order('intitule');

    if (error) {
      setErreur(error.message);
    } else {
      setSections((data as SectionLigne[] | null) ?? []);
    }

    setChargement(false);
  }, []);

  const chargerPAR01 = useCallback(async () => {
    setChargementPAR01(true);
    setErreur('');

    const [resultatAnnees, resultatEvenements] = await Promise.all([
      supabase
        .from('annees_academiques')
        .select('*')
        .order('date_debut', { ascending: false }),

      supabase
        .from('calendrier_evenements')
        .select('*')
        .order('date_debut', { ascending: true }),
    ]);

    if (resultatAnnees.error) {
      setErreur(`Années académiques : ${resultatAnnees.error.message}`);
    } else {
      setAnnees((resultatAnnees.data as AnneeAcademique[] | null) ?? []);
    }

    if (resultatEvenements.error) {
      setErreur((ancienne) =>
        ancienne
          ? `${ancienne} | Calendrier : ${resultatEvenements.error!.message}`
          : `Calendrier : ${resultatEvenements.error!.message}`
      );
    } else {
      setEvenements((resultatEvenements.data as Evenement[] | null) ?? []);
    }

    setChargementPAR01(false);
  }, []);

  useEffect(() => {
    if (!autorise) return;

    if (onglet === 'PAR-01') {
      void chargerPAR01();
    }

    if (onglet === 'PAR-02') {
      void chargerSections();
    }
  }, [autorise, onglet, chargerPAR01, chargerSections]);

  const reinitialiserAnnee = () => {
    setAnneeEnEdition(null);
    setLibelle('');
    setDateDebut('');
    setDateFin('');
  };

  const enregistrerAnnee = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreur('');
    setMessage('');

    if (dateFin <= dateDebut) {
      setErreur('La date de clôture doit être postérieure à la date de début.');
      return;
    }

    setEnregistrementAnnee(true);

    const donnees = {
      libelle: libelle.trim(),
      date_debut: dateDebut,
      date_fin: dateFin,
    };

    const resultat = anneeEnEdition
      ? await supabase
          .from('annees_academiques')
          .update(donnees)
          .eq('id', anneeEnEdition)
      : await supabase
          .from('annees_academiques')
          .insert(donnees);

    if (resultat.error) {
      setErreur(resultat.error.message);
    } else {
      setMessage(
        anneeEnEdition
          ? 'Année académique modifiée avec succès.'
          : 'Année académique créée avec succès.'
      );
      reinitialiserAnnee();
      await chargerPAR01();
    }

    setEnregistrementAnnee(false);
  };

  const preparerModificationAnnee = (annee: AnneeAcademique) => {
    setAnneeEnEdition(annee.id);
    setLibelle(annee.libelle);
    setDateDebut(annee.date_debut);
    setDateFin(annee.date_fin);
    setMessage('');
    setErreur('');
  };

  const activerAnnee = async (annee: AnneeAcademique) => {
    setErreur('');
    setMessage('');

    if (annee.statut === 'cloturee') {
      setErreur('Une année clôturée ne peut pas être réactivée.');
      return;
    }

    const desactivation = await supabase
      .from('annees_academiques')
      .update({ est_active: false })
      .eq('est_active', true);

    if (desactivation.error) {
      setErreur(desactivation.error.message);
      return;
    }

    const activation = await supabase
      .from('annees_academiques')
      .update({
        est_active: true,
        statut: 'en_cours',
      })
      .eq('id', annee.id);

    if (activation.error) {
      setErreur(
        `L'activation a échoué : ${activation.error.message}. Vérifiez l'année active.`
      );
    } else {
      setMessage(`L'année ${annee.libelle} est maintenant active.`);
    }

    await chargerPAR01();
  };

  const cloturerAnnee = async (annee: AnneeAcademique) => {
    setErreur('');
    setMessage('');

    const resultat = await supabase
      .from('annees_academiques')
      .update({
        statut: 'cloturee',
        est_active: false,
      })
      .eq('id', annee.id);

    if (resultat.error) {
      setErreur(resultat.error.message);
    } else {
      setMessage(`L'année ${annee.libelle} a été clôturée.`);
      await chargerPAR01();
    }
  };

  const reinitialiserEvenement = () => {
    setEvenementEnEdition(null);
    setTitre('');
    setTypeEvt('academique');
    setEvenementDebut('');
    setEvenementFin('');
    setHeureDebut('');
    setLieu('');
    setDescription('');
    setPortee('direction');
    setMotifAnnulation('');
  };

  const enregistrerEvenement = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErreur('');
    setMessage('');

    if (evenementFin < evenementDebut) {
      setErreur('La date de fin doit être égale ou postérieure à la date de début.');
      return;
    }

    if (titre.trim().length > 200) {
      setErreur('Le titre ne peut pas dépasser 200 caractères.');
      return;
    }

    setEnregistrementEvenement(true);

    const donnees = {
      titre: titre.trim(),
      type_evt: typeEvt,
      date_debut: evenementDebut,
      date_fin: evenementFin,
      heure_debut: heureDebut || null,
      lieu: lieu.trim() || null,
      description: description.trim() || null,
      portee,
      motif_annulation: motifAnnulation.trim() || null,
    };

    let resultat;

    if (evenementEnEdition) {
      resultat = await supabase
        .from('calendrier_evenements')
        .update(donnees)
        .eq('id', evenementEnEdition);
    } else {
      const { data: utilisateur } = await supabase.auth.getUser();

      resultat = await supabase
        .from('calendrier_evenements')
        .insert({
          ...donnees,
          cree_par: utilisateur.user?.id ?? null,
        });
    }

    if (resultat.error) {
      setErreur(resultat.error.message);
    } else {
      setMessage(
        evenementEnEdition
          ? 'Événement modifié avec succès.'
          : 'Événement ajouté au calendrier.'
      );
      reinitialiserEvenement();
      await chargerPAR01();
    }

    setEnregistrementEvenement(false);
  };

  const preparerModificationEvenement = (evt: Evenement) => {
    setEvenementEnEdition(evt.id);
    setTitre(evt.titre);
    setTypeEvt(evt.type_evt);
    setEvenementDebut(evt.date_debut);
    setEvenementFin(evt.date_fin);
    setHeureDebut(evt.heure_debut?.slice(0, 5) ?? '');
    setLieu(evt.lieu ?? '');
    setDescription(evt.description ?? '');
    setPortee(evt.portee);
    setMotifAnnulation(evt.motif_annulation ?? '');
    setErreur('');
    setMessage('');
  };

  const annulerEvenement = async (evt: Evenement) => {
    const motif = window.prompt(
      'Motif de l’annulation de cet événement :',
      evt.motif_annulation ?? ''
    );

    if (motif === null) return;

    if (!motif.trim()) {
      setErreur('Veuillez préciser le motif de l’annulation.');
      return;
    }

    const resultat = await supabase
      .from('calendrier_evenements')
      .update({
        statut: 'annule',
        motif_annulation: motif.trim(),
      })
      .eq('id', evt.id);

    if (resultat.error) {
      setErreur(resultat.error.message);
    } else {
      setMessage('Événement annulé.');
      await chargerPAR01();
    }
  };

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">
          Accès réservé
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée à l'administrateur central
          et à la Direction générale.
        </p>
      </div>
    );
  }

  const onglets: { id: Onglet; titre: string; description: string }[] = [
    {
      id: 'PAR-01',
      titre: 'Année académique',
      description: 'Calendrier et périodes réglementaires',
    },
    {
      id: 'PAR-02',
      titre: 'Structure institutionnelle',
      description: 'Sections et départements',
    },
    {
      id: 'PAR-03',
      titre: 'Règles et barèmes',
      description: 'Normes et références institutionnelles',
    },
  ];

  const champ =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-navy-600 focus:outline-none focus:ring-1 focus:ring-navy-600';

  const boutonPrincipal =
    'rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50';

  const boutonSecondaire =
    'rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50';

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">
          Administration centrale
        </p>
        <h1 className="mt-1 text-2xl font-bold text-white">
          Paramètres institutionnels
        </h1>
        <p className="mt-2 text-sm text-navy-100">
          Configuration générale et organisation académique
          de l'ISTM-Tshikapa.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {onglets.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setOnglet(item.id);
              setBaremeSelectionne(null);
              setMessage('');
              setErreur('');
            }}
            className={`rounded-xl border p-4 text-left transition ${
              onglet === item.id
                ? 'border-navy-700 bg-navy-700 text-white'
                : 'border-slate-200 bg-white text-navy-800 hover:bg-navy-50'
            }`}
          >
            <span className="text-xs font-bold">{item.id}</span>
            <span className="mt-1 block text-sm font-bold">
              {item.titre}
            </span>
            <span
              className={`mt-1 block text-xs ${
                onglet === item.id ? 'text-navy-100' : 'text-slate-500'
              }`}
            >
              {item.description}
            </span>
          </button>
        ))}
      </div>

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {message}
        </div>
      )}

      {erreur && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <strong>Erreur :</strong> {erreur}
        </div>
      )}

      {onglet === 'PAR-01' && (
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold text-navy-800">
                PAR-01 — Années académiques
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Création, modification, activation et clôture des années académiques.
              </p>
            </div>

            <form onSubmit={enregistrerAnnee} className="space-y-4 rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-navy-800">
                {anneeEnEdition ? 'Modifier une année' : 'Nouvelle année académique'}
              </h3>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Libellé de l'année
                </label>
                <input
                  className={champ}
                  value={libelle}
                  onChange={(e) => setLibelle(e.target.value)}
                  placeholder="Ex. 2026-2027"
                  required
                  maxLength={30}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date de début
                  </label>
                  <input
                    type="date"
                    className={champ}
                    value={dateDebut}
                    onChange={(e) => setDateDebut(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date de clôture
                  </label>
                  <input
                    type="date"
                    className={champ}
                    value={dateFin}
                    onChange={(e) => setDateFin(e.target.value)}
                    min={dateDebut || undefined}
                    required
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={enregistrementAnnee}
                  className={boutonPrincipal}
                >
                  {enregistrementAnnee
                    ? 'Enregistrement…'
                    : anneeEnEdition
                      ? 'Enregistrer les modifications'
                      : 'Créer l’année académique'}
                </button>

                {anneeEnEdition && (
                  <button
                    type="button"
                    onClick={reinitialiserAnnee}
                    className={boutonSecondaire}
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-navy-800">
                  Années enregistrées
                </h3>
                <button
                  type="button"
                  onClick={() => void chargerPAR01()}
                  className={boutonSecondaire}
                >
                  Actualiser
                </button>
              </div>

              {chargementPAR01 ? (
                <p className="py-5 text-sm text-slate-500">
                  Chargement des années académiques…
                </p>
              ) : annees.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  Aucune année académique enregistrée.
                </p>
              ) : (
                <div className="space-y-3">
                  {annees.map((annee) => (
                    <div
                      key={annee.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-navy-800">
                            {annee.libelle}
                          </h4>
                          <p className="mt-1 text-xs text-slate-500">
                            Du {FORMAT_DATE(annee.date_debut)} au {FORMAT_DATE(annee.date_fin)}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {annee.est_active ? (
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">
                              Année active
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                              {annee.statut === 'cloturee' ? 'Clôturée' : 'Inactive'}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => preparerModificationAnnee(annee)}
                          className={boutonSecondaire}
                        >
                          Modifier
                        </button>

                        {!annee.est_active && annee.statut !== 'cloturee' && (
                          <button
                            type="button"
                            onClick={() => void activerAnnee(annee)}
                            className={boutonPrincipal}
                          >
                            Activer
                          </button>
                        )}

                        {annee.statut !== 'cloturee' && (
                          <button
                            type="button"
                            onClick={() => void cloturerAnnee(annee)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                          >
                            Clôturer
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="card space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold text-navy-800">
                Calendrier réglementaire
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Gestion des événements académiques, examens, réunions et échéances institutionnelles.
              </p>
            </div>

            <form onSubmit={enregistrerEvenement} className="space-y-4 rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-navy-800">
                {evenementEnEdition ? 'Modifier un événement' : 'Ajouter un événement'}
              </h3>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Intitulé
                </label>
                <input
                  className={champ}
                  value={titre}
                  onChange={(e) => setTitre(e.target.value)}
                  maxLength={200}
                  required
                  placeholder="Ex. Début des examens du premier semestre"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Type d'événement
                  </label>
                  <select
                    className={champ}
                    value={typeEvt}
                    onChange={(e) => setTypeEvt(e.target.value)}
                  >
                    {TYPES_EVENEMENTS.map((type) => (
                      <option key={type} value={type}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Portée
                  </label>
                  <select
                    className={champ}
                    value={portee}
                    onChange={(e) => setPortee(e.target.value as 'personnel' | 'direction')}
                  >
                    <option value="direction">Direction</option>
                    <option value="personnel">Personnel</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date de début
                  </label>
                  <input
                    type="date"
                    className={champ}
                    value={evenementDebut}
                    onChange={(e) => setEvenementDebut(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    className={champ}
                    value={evenementFin}
                    onChange={(e) => setEvenementFin(e.target.value)}
                    min={evenementDebut || undefined}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Heure de début
                  </label>
                  <input
                    type="time"
                    className={champ}
                    value={heureDebut}
                    onChange={(e) => setHeureDebut(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Lieu
                </label>
                <input
                  className={champ}
                  value={lieu}
                  onChange={(e) => setLieu(e.target.value)}
                  placeholder="Lieu de l'événement"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  className={champ}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Informations complémentaires…"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Motif d'annulation (facultatif)
                </label>
                <input
                  className={champ}
                  value={motifAnnulation}
                  onChange={(e) => setMotifAnnulation(e.target.value)}
                  placeholder="À compléter si nécessaire"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={enregistrementEvenement}
                  className={boutonPrincipal}
                >
                  {enregistrementEvenement
                    ? 'Enregistrement…'
                    : evenementEnEdition
                      ? 'Enregistrer les modifications'
                      : 'Ajouter au calendrier'}
                </button>

                {evenementEnEdition && (
                  <button
                    type="button"
                    onClick={reinitialiserEvenement}
                    className={boutonSecondaire}
                  >
                    Annuler
                  </button>
                )}
              </div>
            </form>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-navy-800">
                  Événements enregistrés
                </h3>
                <button
                  type="button"
                  onClick={() => void chargerPAR01()}
                  className={boutonSecondaire}
                >
                  Actualiser
                </button>
              </div>

              {chargementPAR01 ? (
                <p className="py-5 text-sm text-slate-500">
                  Chargement du calendrier…
                </p>
              ) : evenements.length === 0 ? (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  Aucun événement enregistré.
                </p>
              ) : (
                <div className="space-y-3">
                  {evenements.map((evt) => (
                    <div
                      key={evt.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-navy-800">
                            {evt.titre}
                          </h4>
                          <p className="mt-1 text-xs text-slate-500">
                            {evt.type_evt} · {evt.portee}
                          </p>
                          <p className="mt-1 text-sm text-slate-600">
                            Du {FORMAT_DATE(evt.date_debut)} au {FORMAT_DATE(evt.date_fin)}
                            {evt.heure_debut ? ` · ${evt.heure_debut.slice(0, 5)}` : ''}
                          </p>
                          {evt.lieu && (
                            <p className="mt-1 text-sm text-slate-600">
                              Lieu : {evt.lieu}
                            </p>
                          )}
                          {evt.description && (
                            <p className="mt-2 text-sm text-slate-600">
                              {evt.description}
                            </p>
                          )}
                          {evt.motif_annulation && (
                            <p className="mt-2 text-xs text-red-700">
                              Motif : {evt.motif_annulation}
                            </p>
                          )}
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            evt.statut === 'actif'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {evt.statut === 'actif' ? 'Actif' : 'Annulé'}
                        </span>
                      </div>

                      {evt.statut === 'actif' && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => preparerModificationEvenement(evt)}
                            className={boutonSecondaire}
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            onClick={() => void annulerEvenement(evt)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                          >
                            Annuler l'événement
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {onglet === 'PAR-02' && (
        <section className="space-y-4">
          <div className="card p-4">
            <h2 className="text-lg font-bold text-navy-800">
              PAR-02 — Structure institutionnelle
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Gestion des sections et des départements de l'Institut.
            </p>
          </div>

          {chargement ? (
            <div className="card p-5 text-sm text-slate-600">
              Chargement de la structure institutionnelle…
            </div>
          ) : (
            <>
              <NouvelleSection
                sections={sections}
                onChange={chargerSections}
              />
              <ListeSections
                sections={sections}
                onChange={chargerSections}
              />
            </>
          )}
        </section>
      )}

      {onglet === 'PAR-03' && (
        <section className="space-y-5">
          <div className="card p-5">
            <h2 className="text-lg font-bold text-navy-800">
              PAR-03 — Règles et barèmes
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Référentiel des règles académiques et financières
              actuellement définies dans le système.
            </p>
            <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
              Version initiale en consultation. Toute modification
              des normes devra être précédée d'une validation
              institutionnelle et d'un audit technique.
            </div>
          </div>

          {!baremeSelectionne ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {RUBRIQUES_BAREMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setBaremeSelectionne(item.id)}
                  className="card group flex w-full items-center justify-between gap-3 p-5 text-left transition hover:border-navy-600 hover:bg-navy-50"
                >
                  <div>
                    <span className="text-xs font-bold text-gold-600">
                      {item.id}
                    </span>
                    <h3 className="mt-1 font-bold text-navy-800">
                      {item.titre}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-xl text-navy-700 transition group-hover:translate-x-1">
                    →
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setBaremeSelectionne(null)}
                className={boutonSecondaire}
              >
                ← Retour aux rubriques
              </button>

              {baremeSelectionne === 'BAR-01' && (
                <div className="card space-y-4 p-5">
                  <span className="text-xs font-bold text-gold-600">BAR-01</span>
                  <h3 className="text-lg font-bold text-navy-800">
                    Barème de notation
                  </h3>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-slate-50 p-4">
                      <p className="text-xs text-slate-500">Note minimale</p>
                      <p className="mt-1 text-xl font-bold text-navy-800">0</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-4">
                      <p className="text-xs text-slate-500">Note maximale</p>
                      <p className="mt-1 text-xl font-bold text-navy-800">20</p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    Les fonctions de saisie et de correction limitent
                    actuellement les notes à une échelle de 0 à 20.
                  </p>
                  <p className="text-sm text-slate-600">
                    Le seuil de validation est défini individuellement
                    pour chaque cours dans le champ seuil_validation.
                  </p>
                </div>
              )}

              {baremeSelectionne === 'BAR-02' && (
                <div className="card space-y-4 p-5">
                  <span className="text-xs font-bold text-gold-600">BAR-02</span>
                  <h3 className="text-lg font-bold text-navy-800">
                    Crédits et unités d'enseignement
                  </h3>
                  <div className="rounded-lg bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">
                      Limite actuelle des crédits par UE
                    </p>
                    <p className="mt-1 text-xl font-bold text-navy-800">
                      0 à 30 crédits
                    </p>
                  </div>
                  <p className="text-sm text-slate-600">
                    Les crédits et les volumes horaires sont contrôlés
                    par les contraintes actuellement définies dans
                    la base de données.
                  </p>
                </div>
              )}

              {baremeSelectionne === 'BAR-03' && (
                <div className="card space-y-4 p-5">
                  <span className="text-xs font-bold text-gold-600">BAR-03</span>
                  <h3 className="text-lg font-bold text-navy-800">
                    Délibération et validation des notes
                  </h3>
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-navy-800">
                        Validation des notes
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        La validation des notes est réservée au président
                        du jury.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-navy-800">
                        Séparation des responsabilités
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Un utilisateur ne peut pas valider les notes
                        qu'il a lui-même saisies.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-navy-800">
                        Correction d'une note validée
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        La correction est réservée au président du jury.
                        Elle exige un motif et conserve une trace
                        de la correction.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {baremeSelectionne === 'BAR-04' && (
                <div className="card space-y-4 p-5">
                  <span className="text-xs font-bold text-gold-600">BAR-04</span>
                  <h3 className="text-lg font-bold text-navy-800">
                    Règles financières
                  </h3>
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">
                      Devises actuellement autorisées
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                        USD
                      </span>
                      <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                        CDF
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">
                      Modes de paiement
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {['Espèces', 'Banque', 'Mobile Money', 'Autre'].map((mode) => (
                        <span
                          key={mode}
                          className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                        >
                          {mode}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="font-semibold text-navy-800">
                      Contrôle des paiements
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      Le contrôle des paiements est réservé à
                      l'Administrateur du budget (AB). Le contrôleur
                      doit être différent de l'utilisateur ayant
                      enregistré le paiement.
                    </p>
                  </div>
                </div>
              )}

              {baremeSelectionne === 'BAR-05' && (
                <div className="card space-y-4 p-5">
                  <span className="text-xs font-bold text-gold-600">BAR-05</span>
                  <h3 className="text-lg font-bold text-navy-800">
                    Références réglementaires
                  </h3>
                  <p className="text-sm text-slate-600">
                    Cet espace est destiné à regrouper les textes officiels,
                    les instructions ministérielles, les décisions de
                    la Direction générale et les autres références
                    institutionnelles applicables à l'ISTM-Tshikapa.
                  </p>
                  <div className="rounded-lg border border-dashed border-slate-300 p-4 text-center">
                    <p className="text-sm font-medium text-slate-600">
                      Aucun référentiel réglementaire centralisé
                      n'a encore été configuré.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Cette fonctionnalité sera développée après
                      validation des documents de référence.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
