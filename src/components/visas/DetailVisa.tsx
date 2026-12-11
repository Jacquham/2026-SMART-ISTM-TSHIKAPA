import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsVisa from './ActionsVisa';
import PiecesVisa from './PiecesVisa';
import {
  COULEUR_STATUT,
  COULEUR_URGENCE,
  LIBELLE_ACTION,
  LIBELLE_STATUT,
  LIBELLE_TYPE_VISA,
  LIBELLE_URGENCE,
  dateFr,
  dateHeureFr,
  type EvenementVisa,
  type Visa,
} from './types';

type Props = { v: Visa; moi: string; estDG: boolean; onChange: () => void; onFermer: () => void };

export default function DetailVisa({ v, moi, estDG, onChange, onFermer }: Props) {
  const [historique, setHistorique] = useState<EvenementVisa[]>([]);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('visa_historique')
      .select('id, action, auteur_nom, texte, cree_le')
      .eq('visa_id', v.id)
      .order('cree_le', { ascending: false });
    setHistorique((data ?? []) as EvenementVisa[]);
  }, [v.id]);

  useEffect(() => {
    void charger();
  }, [charger, v.statut]);

  const recharger = () => {
    void charger();
    onChange();
  };

  const decide = v.statut === 'vise' || v.statut === 'vise_reserves' || v.statut === 'refuse' || v.statut === 'a_completer';

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{v.objet}</p>
          <p className="text-xs text-slate-500">
            {v.reference} · {LIBELLE_TYPE_VISA[v.type_visa] ?? v.type_visa}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT[v.statut]}`}>{LIBELLE_STATUT[v.statut]}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_URGENCE[v.urgence] ?? 'bg-slate-100 text-slate-600'}`}>
          Urgence {LIBELLE_URGENCE[v.urgence]?.toLowerCase() ?? v.urgence}
        </span>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>Demandeur : {v.demandeur_nom}</p>
        <p className="text-xs text-slate-500">Créée le {dateHeureFr(v.cree_le)}</p>
        {v.date_limite && <p>Date limite souhaitée : {dateFr(v.date_limite)}</p>}
        {v.description && <p className="whitespace-pre-wrap text-xs text-slate-600">{v.description}</p>}
        {v.motif_retrait && <p className="text-xs text-slate-600">Motif du retrait : {v.motif_retrait}</p>}
      </div>

      {decide && (
        <div className={`rounded-lg p-3 ${v.statut === 'refuse' ? 'bg-red-50' : v.statut === 'a_completer' ? 'bg-sky-50' : 'bg-green-50'}`}>
          <p className="text-xs font-semibold text-slate-700">
            {LIBELLE_STATUT[v.statut]}
            {v.decide_nom ? ` par ${v.decide_nom}` : ''}
            {v.decide_le ? ` le ${dateHeureFr(v.decide_le)}` : ''}
          </p>
          {v.decision_texte && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{v.decision_texte}</p>}
        </div>
      )}

      <PiecesVisa v={v} moi={moi} onChange={recharger} />

      <ActionsVisa v={v} moi={moi} estDG={estDG} onChange={recharger} />

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Historique</p>
        {historique.length === 0 ? (
          <p className="text-xs text-slate-500">Aucun événement.</p>
        ) : (
          historique.map((h) => (
            <div key={h.id} className="rounded-lg bg-slate-50 p-2">
              <p className="text-xs text-slate-500">
                {LIBELLE_ACTION[h.action] ?? h.action} · {h.auteur_nom} · {dateHeureFr(h.cree_le)}
              </p>
              {h.texte && <p className="whitespace-pre-wrap text-sm text-slate-700">{h.texte}</p>}
            </div>
          ))
        )}
      </div>
    </section>
  );
      }
