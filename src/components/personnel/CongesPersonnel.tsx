import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_CONGE, LIBELLE_TYPE_CONGE, nombreJours, type Conge } from './types';

type Props = { personnelId: string; peutGerer: boolean; peutDecider: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const classes = { demande: 'badge-attente', approuve: 'badge-ok', refuse: 'badge-alerte' };

export default function CongesPersonnel({ personnelId, peutGerer, peutDecider, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Conge[]>([]);
  const [type, setType] = useState('conge_annuel');
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [motif, setMotif] = useState('');
  const [refusId, setRefusId] = useState<string | null>(null);
  const [motifRefus, setMotifRefus] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('conges_absences')
      .select('id, personnel_id, type_conge, date_debut, date_fin, motif, statut, motif_decision')
      .eq('personnel_id', personnelId)
      .order('date_debut', { ascending: false });
    setListe((data as Conge[] | null) ?? []);
  }, [personnelId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const demander = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const { error } = await supabase.from('conges_absences').insert({
      personnel_id: personnelId,
      type_conge: type,
      date_debut: debut,
      date_fin: fin,
      motif: motif.trim() || null,
      cree_par: session?.user.id,
    });
    if (error) {
      setErreur('Enregistrement refusé : vérifiez les dates et vos droits.');
      return;
    }
    setDebut('');
    setFin('');
    setMotif('');
    await charger();
    onChange();
  };

  const decider = async (id: string, decision: 'approuve' | 'refuse') => {
    setErreur(null);
    const { error } = await supabase.rpc('decider_conge', {
      p_id: id,
      p_decision: decision,
      p_motif: decision === 'refuse' ? motifRefus : null,
    });
    if (error) {
      setErreur(error.message);
      return;
    }
    setRefusId(null);
    setMotifRefus('');
    await charger();
    onChange();
  };

  return (
    <div className="mt-4 rounded-lg bg-navy-50 p-3">
      <p className="text-sm font-semibold text-navy-800">Congés et absences</p>
      <ul className="mt-2 space-y-2">
        {liste.length === 0 && <li className="text-sm text-slate-500">Aucune demande enregistrée.</li>}
        {liste.map((c) => (
          <li key={c.id} className="rounded-lg bg-white px-3 py-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-navy-800">{LIBELLE_TYPE_CONGE[c.type_conge] ?? c.type_conge}</p>
              <span className={classes[c.statut]}>{LIBELLE_CONGE[c.statut]}</span>
            </div>
            <p className="text-xs text-slate-500">
              Du {new Date(c.date_debut).toLocaleDateString('fr-FR')} au {new Date(c.date_fin).toLocaleDateString('fr-FR')} ·{' '}
              {nombreJours(c.date_debut, c.date_fin)} jour(s)
            </p>
            {c.motif && <p className="text-xs text-slate-600">Motif : {c.motif}</p>}
            {c.motif_decision && <p className="text-xs text-red-600">Motif du refus : {c.motif_decision}</p>}
            {peutDecider && c.statut === 'demande' && (
              <div className="mt-2 space-y-2">
                {refusId === c.id ? (
                  <>
                    <input aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" value={motifRefus} onChange={(ev) => setMotifRefus(ev.target.value)} className={champ} />
                    <button type="button" onClick={() => decider(c.id, 'refuse')} className="btn-secondary w-full">
                      Confirmer le refus
                    </button>
                  </>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => decider(c.id, 'approuve')} className="btn-gold flex-1">
                      Approuver
                    </button>
                    <button type="button" onClick={() => setRefusId(c.id)} className="btn-secondary flex-1">
                      Refuser
                    </button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {peutGerer && (
        <form onSubmit={demander} className="mt-3 space-y-2">
          <select aria-label="Type" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
            {Object.entries(LIBELLE_TYPE_CONGE).map(([cle, texte]) => (
              <option key={cle} value={cle}>
                {texte}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Début" type="date" required value={debut} onChange={(ev) => setDebut(ev.target.value)} className={champ} />
            <input aria-label="Fin" type="date" required value={fin} onChange={(ev) => setFin(ev.target.value)} className={champ} />
          </div>
          <input aria-label="Motif" placeholder="Motif (facultatif)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          {erreur && <p className="text-xs text-red-600">{erreur}</p>}
          <button type="submit" className="btn-primary w-full">
            Enregistrer la demande
          </button>
        </form>
      )}
      {!peutGerer && erreur && <p className="mt-2 text-xs text-red-600">{erreur}</p>}
    </div>
  );
}
