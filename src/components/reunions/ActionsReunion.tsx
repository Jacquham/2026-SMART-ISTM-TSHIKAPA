import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { COLONNES_ACTION, LIBELLE_ACTION, aujourdhui, dateFr, type ActionReunion, type StatutAction } from './types';

type Props = { reunionId: string; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<StatutAction, string> = {
  a_faire: 'bg-gold-100 text-navy-900',
  en_cours: 'bg-sky-50 text-sky-600',
  faite: 'bg-green-50 text-green-700',
  annulee: 'bg-slate-100 text-slate-600',
};

const ORDRE: Record<StatutAction, number> = { a_faire: 0, en_cours: 1, faite: 2, annulee: 3 };

export default function ActionsReunion({ reunionId, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<ActionReunion[]>([]);
  const [description, setDescription] = useState('');
  const [responsable, setResponsable] = useState('');
  const [echeance, setEcheance] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('reunion_actions')
      .select(COLONNES_ACTION)
      .eq('reunion_id', reunionId)
      .order('cree_le');
    setListe((data ?? []) as ActionReunion[]);
  }, [reunionId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const ajouter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.from('reunion_actions').insert({
      reunion_id: reunionId,
      description: description.trim(),
      responsable: responsable.trim() || null,
      echeance: echeance || null,
      statut: 'a_faire',
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    setMessage('Action enregistrée.');
    setDescription('');
    setResponsable('');
    setEcheance('');
    void charger();
    onChange();
  };

  const changerStatut = async (id: string, statut: StatutAction) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('reunion_actions').update({ statut }).eq('id', id);
    if (error) {
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    void charger();
    onChange();
  };

  const aujourd = aujourdhui();
  const triees = [...liste].sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut]);

  return (
    <div className="space-y-3">
      {peutGerer && (
        <form onSubmit={ajouter} className="space-y-3 rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Ajouter une décision ou une action</p>
          <textarea aria-label="Description" placeholder="Décision ou action à mener" required rows={2} value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input aria-label="Responsable" placeholder="Responsable" value={responsable} onChange={(ev) => setResponsable(ev.target.value)} className={champ} />
            <label className="text-xs text-slate-600">
              Échéance (facultatif)
              <input type="date" value={echeance} onChange={(ev) => setEcheance(ev.target.value)} className={`${champ} mt-1`} />
            </label>
          </div>
          <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
            {envoi ? 'Enregistrement…' : "Enregistrer l'action"}
          </button>
        </form>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {triees.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune décision ni action enregistrée.</p>
      ) : (
        triees.map((a) => {
          const ouverte = a.statut === 'a_faire' || a.statut === 'en_cours';
          const enRetard = ouverte && a.echeance !== null && a.echeance < aujourd;
          return (
            <div key={a.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-navy-800">{a.description}</p>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[a.statut]}`}>
                  {LIBELLE_ACTION[a.statut]}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {[
                  a.responsable ? `Responsable : ${a.responsable}` : null,
                  a.echeance ? `Échéance : ${dateFr(a.echeance)}` : null,
                  a.date_realisation ? `Faite le ${dateFr(a.date_realisation)}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {enRetard && <p className="text-xs font-semibold text-red-700">En retard</p>}
              {peutGerer && (
                <select
                  aria-label={`Statut de l'action : ${a.description}`}
                  value={a.statut}
                  onChange={(ev) => void changerStatut(a.id, ev.target.value as StatutAction)}
                  className={champ}
                >
                  {Object.entries(LIBELLE_ACTION).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
              )}
            </div>
          );
        })
      )}
    </div>
  );
            }
