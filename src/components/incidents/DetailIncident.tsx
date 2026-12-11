import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsIncident from './ActionsIncident';
import {
  COULEUR_PRIORITE,
  COULEUR_STATUT,
  LIBELLE_CATEGORIE,
  LIBELLE_PRIORITE,
  LIBELLE_STATUT,
  dateHeureFr,
  estActif,
  messageIncident,
  type Incident,
  type NoteIncident,
} from './types';

type Props = { i: Incident; moi: string; gestionnaire: boolean; onChange: () => void; onFermer: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function DetailIncident({ i, moi, gestionnaire, onChange, onFermer }: Props) {
  const [notes, setNotes] = useState<NoteIncident[]>([]);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('incident_notes')
      .select('id, auteur_nom, texte, cree_le')
      .eq('incident_id', i.id)
      .order('cree_le', { ascending: false });
    setNotes((data ?? []) as NoteIncident[]);
  }, [i.id]);

  useEffect(() => {
    void charger();
  }, [charger, i.statut, i.assigne_a]);

  const concerne = i.signale_par === moi || gestionnaire;
  const peutNoter = concerne && estActif(i);

  const recharger = () => {
    void charger();
    onChange();
  };

  const ajouter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('ajouter_note_incident', { p_id: i.id, p_texte: texte });
    setEnvoi(false);
    if (error) {
      setErreur(messageIncident(error.message));
      return;
    }
    setTexte('');
    recharger();
  };

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{i.titre}</p>
          <p className="text-xs text-slate-500">
            {i.reference} · {LIBELLE_CATEGORIE[i.categorie] ?? i.categorie}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT[i.statut]}`}>{LIBELLE_STATUT[i.statut]}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_PRIORITE[i.priorite] ?? 'bg-slate-100 text-slate-600'}`}>
          {LIBELLE_PRIORITE[i.priorite] ?? i.priorite}
        </span>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>Signalé par : {i.signale_nom}</p>
        <p className="text-xs text-slate-500">Le {dateHeureFr(i.cree_le)}</p>
        {i.assigne_nom && <p>Pris en charge par : {i.assigne_nom}</p>}
        <p className="whitespace-pre-wrap text-sm text-slate-800">{i.description}</p>
        {i.resolution && (
          <div className="rounded-lg bg-green-50 p-3">
            <p className="text-xs font-semibold text-green-700">
              Résolution{i.date_resolution ? ` du ${dateHeureFr(i.date_resolution)}` : ''}
            </p>
            <p className="whitespace-pre-wrap text-sm text-slate-800">{i.resolution}</p>
          </div>
        )}
        {i.motif && <p className="text-xs text-slate-600">Motif de l'annulation : {i.motif}</p>}
      </div>

      <ActionsIncident i={i} moi={moi} gestionnaire={gestionnaire} onChange={recharger} />

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Suivi</p>
        {peutNoter && (
          <form onSubmit={ajouter} className="space-y-2">
            <textarea aria-label="Nouvelle note" placeholder="Ajouter une précision ou une note de suivi" required rows={2} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
            {erreur && <p className="text-sm text-red-700">{erreur}</p>}
            <button type="submit" disabled={envoi} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Ajouter la note
            </button>
          </form>
        )}
        {notes.length === 0 ? (
          <p className="text-xs text-slate-500">Aucune note.</p>
        ) : (
          notes.map((n) => (
            <div key={n.id} className="rounded-lg bg-slate-50 p-2">
              <p className="text-xs text-slate-500">
                {n.auteur_nom} · {dateHeureFr(n.cree_le)}
              </p>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{n.texte}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
    }
