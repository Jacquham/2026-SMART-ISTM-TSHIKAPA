import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_ENGAGEMENT, fmt, num, type Engagement, type LigneSituation } from './types';

type Props = {
  lignes: LigneSituation[];
  peutProposer: boolean;
  peutDecider: boolean;
  onChange: () => void;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = { ligne_id: '', objet: '', beneficiaire: '', montant: '' };

const couleur: Record<string, string> = {
  propose: 'bg-gold-100 text-navy-900',
  approuve: 'bg-green-50 text-green-700',
  refuse: 'bg-red-50 text-red-700',
};

export default function EngagementsBudget({ lignes, peutProposer, peutDecider, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Engagement[]>([]);
  const [filtre, setFiltre] = useState('');
  const [v, setV] = useState(VIDE);
  const [nouveau, setNouveau] = useState(false);
  const [refusId, setRefusId] = useState<string | null>(null);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const cle = lignes.map((l) => l.id).join(',');

  const charger = useCallback(async () => {
    if (!cle) {
      setListe([]);
      return;
    }
    const { data } = await supabase
      .from('engagements_budget')
      .select(
        'id, reference, ligne_id, objet, beneficiaire, montant, statut, motif_decision, lignes_budget(code, libelle, devise)',
      )
      .in('ligne_id', cle.split(','))
      .order('cree_le', { ascending: false });
    setListe((data ?? []) as unknown as Engagement[]);
  }, [cle]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const maj = (k: keyof typeof VIDE, valeur: string) => setV({ ...v, [k]: valeur });

  const ligneChoisie = lignes.find((l) => l.id === v.ligne_id) ?? null;

  const proposer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const montant = num(v.montant);
    if (montant <= 0) {
      setErreur('Le montant doit être supérieur à zéro.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase
      .from('engagements_budget')
      .insert({
        ligne_id: v.ligne_id,
        objet: v.objet.trim(),
        beneficiaire: v.beneficiaire.trim() || null,
        montant,
        statut: 'propose',
        cree_par: session?.user.id,
      })
      .select('reference')
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur('Enregistrement refusé : vérifiez vos droits et les champs.');
      return;
    }
    setMessage(`Engagement proposé : ${String(data.reference)}`);
    setV(VIDE);
    void charger();
    onChange();
  };

  const decider = async (id: string, decision: 'approuve' | 'refuse') => {
    setErreur(null);
    setMessage(null);
    if (decision === 'refuse' && motif.trim().length === 0) {
      setErreur('Un motif est obligatoire pour refuser.');
      return;
    }
    const { error } = await supabase.rpc('decider_engagement', {
      p_id: id,
      p_decision: decision,
      p_motif: decision === 'refuse' ? motif.trim() : null,
    });
    if (error) {
      setErreur(
        error.message.includes('Crédit insuffisant')
          ? 'Crédit insuffisant sur cette ligne budgétaire : approbation impossible.'
          : 'Décision refusée : réservée à la Direction générale, ou engagement déjà traité.',
      );
      return;
    }
    setMessage(decision === 'approuve' ? 'Engagement approuvé.' : 'Engagement refusé.');
    setRefusId(null);
    setMotif('');
    void charger();
    onChange();
  };

  const affiche = liste.filter((x) => !filtre || x.statut === filtre);
  const jointDe = (x: Engagement) => (Array.isArray(x.lignes_budget) ? (x.lignes_budget[0] ?? null) : x.lignes_budget);

  return (
    <section className="space-y-4">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutProposer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Proposer un engagement'}
          </button>
          {nouveau && (
            <form onSubmit={proposer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvel engagement</h3>
              <select aria-label="Ligne budgétaire" required value={v.ligne_id} onChange={(ev) => maj('ligne_id', ev.target.value)} className={champ}>
                <option value="">Ligne budgétaire…</option>
                {lignes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.code} · {l.libelle} ({l.devise})
                  </option>
                ))}
              </select>
              {ligneChoisie && (
                <p className="text-xs text-slate-600">
                  Disponible sur cette ligne : {fmt(ligneChoisie.disponible, ligneChoisie.devise)}
                </p>
              )}
              <input aria-label="Objet" placeholder="Objet de la dépense" required value={v.objet} onChange={(ev) => maj('objet', ev.target.value)} className={champ} />
              <input aria-label="Bénéficiaire" placeholder="Bénéficiaire (facultatif)" value={v.beneficiaire} onChange={(ev) => maj('beneficiaire', ev.target.value)} className={champ} />
              <input
                aria-label="Montant"
                inputMode="decimal"
                placeholder={ligneChoisie ? `Montant en ${ligneChoisie.devise}` : 'Montant'}
                required
                value={v.montant}
                onChange={(ev) => maj('montant', ev.target.value)}
                className={champ}
              />
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Proposer à la Direction générale'}
              </button>
            </form>
          )}
        </div>
      )}

      <select aria-label="Filtrer par statut" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
        <option value="">Tous les statuts</option>
        <option value="propose">En attente</option>
        <option value="approuve">Approuvés</option>
        <option value="refuse">Refusés</option>
      </select>

      {affiche.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun engagement.</p>
      ) : (
        affiche.map((x) => {
          const j = jointDe(x);
          const devise = j?.devise ?? '';
          return (
            <div key={x.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{x.objet}</p>
                  <p className="text-xs text-slate-500">
                    {x.reference} · {j ? `${j.code} ${j.libelle}` : ''}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[x.statut]}`}>
                  {LIBELLE_ENGAGEMENT[x.statut]}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                <b>{fmt(x.montant, devise)}</b>
                {x.beneficiaire ? ` · ${x.beneficiaire}` : ''}
              </p>
              {x.motif_decision && <p className="text-xs text-slate-600">Motif : {x.motif_decision}</p>}
              {peutDecider && x.statut === 'propose' && (
                <div className="space-y-2">
                  {refusId === x.id ? (
                    <>
                      <input aria-label="Motif du refus" placeholder="Motif du refus (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => void decider(x.id, 'refuse')} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white">
                          Confirmer le refus
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRefusId(null);
                            setMotif('');
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                        >
                          Annuler
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void decider(x.id, 'approuve')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                        Approuver
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRefusId(x.id);
                          setMotif('');
                        }}
                        className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                      >
                        Refuser
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
