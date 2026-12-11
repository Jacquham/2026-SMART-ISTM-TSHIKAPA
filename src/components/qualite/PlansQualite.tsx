import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  COLONNES_PLAN,
  COULEUR_STATUT_PLAN,
  LIBELLE_SOURCE,
  LIBELLE_STATUT_PLAN,
  aujourdhui,
  dateFr,
  messageQualite,
  normaliser,
  planEnRetard,
  planOuvert,
  type Plan,
} from './types';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

function CartePlan({ p, peutGerer, onChange }: { p: Plan; peutGerer: boolean; onChange: () => void }) {
  const [abandon, setAbandon] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const changer = async (statut: string, texteMotif: string | null) => {
    setErreur(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('changer_statut_plan', { p_id: p.id, p_statut: statut, p_motif: texteMotif });
    setEnvoi(false);
    if (error) {
      setErreur(messageQualite(error.message));
      return;
    }
    setAbandon(false);
    setMotif('');
    onChange();
  };

  return (
    <div className="card space-y-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-navy-800">{p.action}</p>
          <p className="text-xs text-slate-500">
            {p.reference} · {LIBELLE_SOURCE[p.source] ?? p.source}
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEUR_STATUT_PLAN[p.statut]}`}>{LIBELLE_STATUT_PLAN[p.statut]}</span>
      </div>
      <p className="text-sm text-slate-700">Constat : {p.constat}</p>
      <p className="text-xs text-slate-600">
        {[p.responsable ? `Responsable : ${p.responsable}` : null, p.echeance ? `Échéance : ${dateFr(p.echeance)}` : null, p.date_realisation ? `Réalisé le ${dateFr(p.date_realisation)}` : null]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {planEnRetard(p) && <p className="text-xs font-semibold text-red-700">En retard</p>}
      {p.motif_abandon && <p className="text-xs text-slate-600">Motif de l'abandon : {p.motif_abandon}</p>}
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}

      {peutGerer && planOuvert(p) && !abandon && (
        <div className="flex flex-wrap gap-2">
          {p.statut === 'a_faire' && (
            <button type="button" disabled={envoi} onClick={() => void changer('en_cours', null)} className="rounded-lg bg-navy-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Démarrer
            </button>
          )}
          <button type="button" disabled={envoi} onClick={() => void changer('realise', null)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Marquer comme réalisé
          </button>
          <button type="button" onClick={() => setAbandon(true)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
            Abandonner
          </button>
        </div>
      )}

      {peutGerer && planOuvert(p) && abandon && (
        <div className="space-y-2">
          <input aria-label="Motif de l'abandon" placeholder="Motif de l'abandon (obligatoire)" value={motif} onChange={(ev) => setMotif(ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="button" disabled={envoi} onClick={() => void changer('abandonne', motif)} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
              Confirmer l'abandon
            </button>
            <button type="button" onClick={() => setAbandon(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
              Retour
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const VIDE = { constat: '', action: '', source: 'evaluation', responsable: '', echeance: '' };

export default function PlansQualite({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Plan[]>([]);
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState('ouverts');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('qualite_plans').select(COLONNES_PLAN).order('cree_le', { ascending: false }).limit(500);
    setChargement(false);
    if (error) {
      setErreur('Plans indisponibles : vérifiez vos droits.');
      return;
    }
    setListe((data as Plan[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const rafraichir = () => {
    void charger();
    onChange();
  };

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase
      .from('qualite_plans')
      .insert({
        constat: v.constat.trim(),
        action: v.action.trim(),
        source: v.source,
        responsable: v.responsable.trim() || null,
        echeance: v.echeance || null,
        statut: 'a_faire',
        cree_par: session?.user.id,
      })
      .select('reference')
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur('Enregistrement refusé : réservé à la cellule qualité.');
      return;
    }
    setMessage(`Plan enregistré : ${String(data.reference)}`);
    setV(VIDE);
    rafraichir();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((p) => {
    if (filtre === 'ouverts' && !planOuvert(p)) return false;
    if (filtre === 'retard' && !planEnRetard(p)) return false;
    if (filtre === 'realise' && p.statut !== 'realise') return false;
    if (filtre === 'abandonne' && p.statut !== 'abandonne') return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${p.reference} ${p.constat} ${p.action} ${p.responsable ?? ''}`).includes(m));
  });

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : "Nouveau plan d'amélioration"}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouveau plan d'amélioration</h3>
              <textarea aria-label="Constat" placeholder="Constat (le problème observé)" required rows={3} value={v.constat} onChange={(ev) => maj('constat', ev.target.value)} className={champ} />
              <textarea aria-label="Action" placeholder="Action d'amélioration à mener" required rows={3} value={v.action} onChange={(ev) => maj('action', ev.target.value)} className={champ} />
              <select aria-label="Source" value={v.source} onChange={(ev) => maj('source', ev.target.value)} className={champ}>
                {Object.entries(LIBELLE_SOURCE).map(([cle, texte]) => (
                  <option key={cle} value={cle}>
                    {texte}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Responsable" placeholder="Responsable" value={v.responsable} onChange={(ev) => maj('responsable', ev.target.value)} className={champ} />
                <label className="text-xs text-slate-600">
                  Échéance (facultatif)
                  <input type="date" min={aujourdhui()} value={v.echeance} onChange={(ev) => maj('echeance', ev.target.value)} className={`${champ} mt-1`} />
                </label>
              </div>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Enregistrer le plan'}
              </button>
            </form>
          )}
        </div>
      )}

      <input aria-label="Rechercher un plan" placeholder="Référence, constat, action ou responsable…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
      <select aria-label="Filtrer" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
        <option value="ouverts">Plans ouverts</option>
        <option value="retard">En retard</option>
        <option value="realise">Réalisés</option>
        <option value="abandonne">Abandonnés</option>
        <option value="tous">Tous</option>
      </select>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun plan.</p>
      ) : (
        filtres.map((p) => <CartePlan key={p.id} p={p} peutGerer={peutGerer} onChange={rafraichir} />)
      )}
    </section>
  );
      }
