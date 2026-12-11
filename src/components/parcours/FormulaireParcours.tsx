import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_EVENEMENT,
  COULEUR_SITUATION,
  LIBELLE_SITUATION,
  LIBELLE_TYPE,
  TYPES_AVEC_ANNEE,
  TYPES_AVEC_PROMOTION,
  anneeAcademiqueCourante,
  aujourdhui,
  dateFr,
  messageParcours,
  situationDe,
  typesPossibles,
  type Cible,
  type EtudiantTrouve,
  type EvenementParcours,
  type TypeEvt,
} from './types';

type Props = { onChange: () => void; etudiantFixe?: Cible; onTermine?: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const nomEtudiant = (e: EtudiantTrouve): string => [e.prenom, e.nom].filter(Boolean).join(' ') || 'Étudiant';

export default function FormulaireParcours({ onChange, etudiantFixe, onTermine }: Props) {
  const [terme, setTerme] = useState('');
  const [trouves, setTrouves] = useState<EtudiantTrouve[]>([]);
  const [aCherche, setACherche] = useState(false);
  const [etudiant, setEtudiant] = useState<Cible | null>(etudiantFixe ?? null);
  const [dernier, setDernier] = useState<EvenementParcours | null | undefined>(undefined);
  const [rev, setRev] = useState(0);
  const [type, setType] = useState<TypeEvt | ''>('');
  const [annee, setAnnee] = useState(anneeAcademiqueCourante());
  const [promotion, setPromotion] = useState('');
  const [date, setDate] = useState(aujourdhui());
  const [motif, setMotif] = useState('');
  const [refDecision, setRefDecision] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const idEtudiant = etudiant ? etudiant.id : null;

  useEffect(() => {
    if (!idEtudiant) {
      setDernier(undefined);
      setType('');
      return;
    }
    let actif = true;
    supabase
      .from('parcours_evenements')
      .select(COLONNES_EVENEMENT)
      .eq('etudiant_id', idEtudiant)
      .eq('annule', false)
      .order('date_effet', { ascending: false })
      .order('cree_le', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (!actif) return;
        const d = ((data ?? []) as EvenementParcours[])[0] ?? null;
        setDernier(d);
        setType(typesPossibles(d ? d.type_evt : null)[0] ?? '');
      });
    return () => {
      actif = false;
    };
  }, [idEtudiant, rev]);

  const chercher = async () => {
    setErreur(null);
    if (terme.trim().length < 2) {
      setErreur('Saisissez au moins 2 caractères pour chercher un étudiant.');
      return;
    }
    const { data, error } = await supabase.rpc('chercher_etudiants_parcours', { p_terme: terme });
    setACherche(true);
    if (error) {
      setErreur(messageParcours(error.message));
      return;
    }
    setTrouves((data as EtudiantTrouve[] | null) ?? []);
  };

  const surEntree = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      void chercher();
    }
  };

  const possibles: TypeEvt[] = dernier === undefined ? [] : typesPossibles(dernier ? dernier.type_evt : null);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!etudiant || type === '') {
      setErreur('Choisissez un étudiant et un type d\u2019événement.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('enregistrer_evenement_parcours', {
      p_etudiant: etudiant.id,
      p_type: type,
      p_annee: TYPES_AVEC_ANNEE.includes(type) ? annee : null,
      p_promotion: TYPES_AVEC_PROMOTION.includes(type) ? promotion : null,
      p_date: date,
      p_motif: motif,
      p_ref: refDecision,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageParcours(error.message));
      return;
    }
    setMessage(`Événement enregistré : ${String(data)}`);
    setMotif('');
    setRefDecision('');
    setPromotion('');
    setDate(aujourdhui());
    setRev((r) => r + 1);
    onChange();
    if (etudiantFixe) {
      onTermine?.();
    } else {
      setEtudiant(null);
      setTrouves([]);
      setACherche(false);
      setTerme('');
    }
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Enregistrer un événement du parcours</h3>

      {etudiant ? (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-sky-50 px-3 py-2">
          <p className="text-sm font-semibold text-navy-800">
            {etudiant.nom}
            {etudiant.matricule && <span className="block text-xs font-normal text-slate-600">{etudiant.matricule}</span>}
          </p>
          {!etudiantFixe && (
            <button type="button" onClick={() => setEtudiant(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Changer
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input aria-label="Chercher un étudiant" placeholder="Nom, prénom ou matricule" value={terme} onChange={(ev) => setTerme(ev.target.value)} onKeyDown={surEntree} className={champ} />
            <button type="button" onClick={() => void chercher()} className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white">
              Chercher
            </button>
          </div>
          {aCherche && trouves.length === 0 && <p className="text-xs text-slate-500">Aucun étudiant trouvé.</p>}
          {trouves.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEtudiant({ id: t.id, nom: nomEtudiant(t), matricule: t.matricule })}
              className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-navy-50"
            >
              <span className="font-semibold text-navy-800">{nomEtudiant(t)}</span>
              <span className="block text-xs text-slate-500">{[t.matricule, t.promotion, t.statut].filter(Boolean).join(' · ')}</span>
            </button>
          ))}
        </div>
      )}

      {etudiant && dernier === undefined && <p className="text-xs text-slate-500">Chargement du parcours…</p>}

      {etudiant && dernier !== undefined && (
        <p className="text-xs text-slate-600">
          {dernier ? (
            <>
              Situation actuelle :{' '}
              <span className={`rounded-full px-2 py-0.5 font-semibold ${COULEUR_SITUATION[situationDe(dernier.type_evt)]}`}>
                {LIBELLE_SITUATION[situationDe(dernier.type_evt)]}
              </span>{' '}
              (dernier événement le {dateFr(dernier.date_effet)}
              {dernier.promotion ? `, promotion ${dernier.promotion}` : ''})
            </>
          ) : (
            'Aucun événement enregistré : le parcours commence par une inscription.'
          )}
        </p>
      )}

      {etudiant && dernier !== undefined && possibles.length === 0 && (
        <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
          Parcours terminé (transfert ou diplôme) : aucun nouvel événement n'est possible.
        </p>
      )}

      {etudiant && possibles.length > 0 && (
        <>
          <select aria-label="Type d'événement" value={type} onChange={(ev) => setType(ev.target.value as TypeEvt)} className={champ}>
            {possibles.map((t) => (
              <option key={t} value={t}>
                {LIBELLE_TYPE[t]}
              </option>
            ))}
          </select>

          {type !== '' && TYPES_AVEC_ANNEE.includes(type) && (
            <input aria-label="Année académique" placeholder="Année académique (ex. 2026-2027)" value={annee} onChange={(ev) => setAnnee(ev.target.value)} className={champ} />
          )}
          {type !== '' && TYPES_AVEC_PROMOTION.includes(type) && (
            <input aria-label="Promotion" placeholder="Promotion (ex. L2, G3, M1)" value={promotion} onChange={(ev) => setPromotion(ev.target.value)} className={champ} />
          )}
          {type !== '' && !TYPES_AVEC_PROMOTION.includes(type) && dernier?.promotion && (
            <p className="text-xs text-slate-500">La promotion reste : {dernier.promotion}</p>
          )}

          <label className="block text-xs text-slate-600">
            Date d'effet
            <input type="date" required max={aujourdhui()} min={dernier ? dernier.date_effet : undefined} value={date} onChange={(ev) => setDate(ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <input
            aria-label="Motif"
            placeholder={type === 'suspension' || type === 'abandon' || type === 'transfert' ? 'Motif (obligatoire)' : 'Motif ou observation (facultatif)'}
            value={motif}
            onChange={(ev) => setMotif(ev.target.value)}
            className={champ}
          />
          <input
            aria-label="Référence de la décision"
            placeholder={type === 'diplome' ? 'Référence du procès-verbal (obligatoire)' : 'Référence de la décision ou de la délibération (facultatif)'}
            value={refDecision}
            onChange={(ev) => setRefDecision(ev.target.value)}
            className={champ}
          />
          <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
            {envoi ? 'Enregistrement…' : "Enregistrer l'événement"}
          </button>
        </>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
    </form>
  );
    }
