import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { COLONNES_PARTICIPANT, LIBELLE_PRESENCE, type Participant, type PresenceParticipant } from './types';

type Props = { reunionId: string; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<PresenceParticipant, string> = {
  convoque: 'bg-slate-100 text-slate-600',
  present: 'bg-green-50 text-green-700',
  absent: 'bg-red-50 text-red-700',
  excuse: 'bg-gold-100 text-navy-900',
};

export default function ParticipantsReunion({ reunionId, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Participant[]>([]);
  const [nom, setNom] = useState('');
  const [fonction, setFonction] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('reunion_participants')
      .select(COLONNES_PARTICIPANT)
      .eq('reunion_id', reunionId)
      .order('nom');
    setListe((data ?? []) as Participant[]);
  }, [reunionId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const ajouter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.from('reunion_participants').insert({
      reunion_id: reunionId,
      nom: nom.trim(),
      fonction: fonction.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    setMessage(`Participant ajouté : ${nom.trim()}`);
    setNom('');
    setFonction('');
    void charger();
    onChange();
  };

  const modifier = async (id: string, valeurs: Partial<Participant>) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('reunion_participants').update(valeurs).eq('id', id);
    if (error) {
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    void charger();
    onChange();
  };

  const visibles = peutGerer ? liste : liste.filter((p) => p.actif);
  const presents = visibles.filter((p) => p.actif && p.presence === 'present').length;

  return (
    <div className="space-y-3">
      {peutGerer && (
        <form onSubmit={ajouter} className="space-y-3 rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Ajouter un participant</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input aria-label="Nom" placeholder="Nom" required value={nom} onChange={(ev) => setNom(ev.target.value)} className={champ} />
            <input aria-label="Fonction" placeholder="Fonction" value={fonction} onChange={(ev) => setFonction(ev.target.value)} className={champ} />
          </div>
          <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
            {envoi ? 'Enregistrement…' : 'Ajouter le participant'}
          </button>
        </form>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {visibles.length > 0 && (
        <p className="text-xs text-slate-500">
          {visibles.filter((p) => p.actif).length} participant(s) · {presents} présent(s)
        </p>
      )}

      {visibles.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun participant enregistré.</p>
      ) : (
        visibles.map((p) => (
          <div key={p.id} className={`space-y-2 rounded-lg border border-slate-200 p-3 ${p.actif ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-800">{p.nom}</p>
                {p.fonction && <p className="text-xs text-slate-500">{p.fonction}</p>}
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[p.presence]}`}>
                {LIBELLE_PRESENCE[p.presence]}
              </span>
            </div>
            {!p.actif && <p className="text-xs text-red-700">Retiré de la liste</p>}
            {peutGerer && p.actif && (
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label={`Présence de ${p.nom}`}
                  value={p.presence}
                  onChange={(ev) => void modifier(p.id, { presence: ev.target.value as PresenceParticipant })}
                  className={champ}
                >
                  {Object.entries(LIBELLE_PRESENCE).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void modifier(p.id, { actif: false })}
                  className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                >
                  Retirer
                </button>
              </div>
            )}
            {peutGerer && !p.actif && (
              <button
                type="button"
                onClick={() => void modifier(p.id, { actif: true })}
                className="rounded-lg border border-green-300 px-3 py-2 text-sm text-green-700"
              >
                Remettre dans la liste
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
    }
