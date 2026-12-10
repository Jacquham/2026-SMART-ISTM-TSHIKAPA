import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsTache from './ActionsTache';
import {
  COULEUR_PRIORITE,
  COULEUR_STATUT_TACHE,
  LIBELLE_PRIORITE,
  LIBELLE_STATUT_TACHE,
  dateFr,
  dateHeureFr,
  enRetard,
  estOuverte,
  messageAgenda,
  type NoteTache,
  type Tache,
} from './types';

type Props = { t: Tache; moi: string; onChange: () => void; onFermer: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function DetailTache({ t, moi, onChange, onFermer }: Props) {
  const [notes, setNotes] = useState<NoteTache[]>([]);
  const [texte, setTexte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('tache_notes')
      .select('id, auteur_nom, texte, cree_le')
      .eq('tache_id', t.id)
      .order('cree_le', { ascending: false });
    setNotes((data ?? []) as NoteTache[]);
  }, [t.id]);

  useEffect(() => {
    void charger();
  }, [charger, t.statut, t.assigne_a]);

  const concerne = t.assigne_a === moi || t.cree_par === moi;
  const peutNoter = concerne && estOuverte(t);

  const recharger = () => {
    void charger();
    onChange();
  };

  const ajouter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('ajouter_note_tache', { p_id: t.id, p_texte: texte });
    setEnvoi(false);
    if (error) {
      setErreur(messageAgenda(error.message));
      return;
    }
    setTexte('');
    recharger();
  };

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{t.titre}</p>
          <p className="text-xs text-slate-500">{t.reference}</p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT_TACHE[t.statut]}`}>{LIBELLE_STATUT_TACHE[t.statut]}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_PRIORITE[t.priorite] ?? 'bg-slate-100 text-slate-600'}`}>
          {LIBELLE_PRIORITE[t.priorite] ?? t.priorite}
        </span>
        {enRetard(t) && <span className="text-xs font-semibold text-red-700">En retard</span>}
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        <p>Pour : {t.assigne_nom}</p>
        <p>De : {t.cree_par_nom}</p>
        {t.echeance && <p>Échéance : {dateFr(t.echeance)}</p>}
        {t.description && <p className="whitespace-pre-wrap text-xs text-slate-600">{t.description}</p>}
        {t.date_cloture && <p>Clôturée le {dateFr(t.date_cloture)}</p>}
        {t.note_cloture && <p className="text-xs text-slate-600">Remarque de clôture : {t.note_cloture}</p>}
        {t.motif_annulation && <p className="text-xs text-slate-600">Motif de l'annulation : {t.motif_annulation}</p>}
      </div>

      <ActionsTache t={t} moi={moi} onChange={recharger} />

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Suivi</p>
        {peutNoter && (
          <form onSubmit={ajouter} className="space-y-2">
            <textarea aria-label="Nouvelle note" placeholder="Ajouter une note d'avancement" required rows={2} value={texte} onChange={(ev) => setTexte(ev.target.value)} className={champ} />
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
