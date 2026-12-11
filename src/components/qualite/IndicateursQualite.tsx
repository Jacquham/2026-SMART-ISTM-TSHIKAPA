import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import MesuresIndicateur from './MesuresIndicateur';
import { LIBELLE_SENS, dateFr, evolution, fmtNombre, type Indicateur } from './types';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = { code: '', nom: '', unite: '%', sens: 'hausse', cible: '' };

export default function IndicateursQualite({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Indicateur[]>([]);
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [ouvertId, setOuvertId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [cibleEdit, setCibleEdit] = useState('');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('situation_indicateurs');
    setChargement(false);
    if (error) {
      setErreur('Indicateurs indisponibles : vérifiez vos droits.');
      return;
    }
    setListe((data as Indicateur[] | null) ?? []);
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
    const cible = Number(v.cible.replace(',', '.'));
    if (v.cible.trim() === '' || !Number.isFinite(cible)) {
      setErreur('La cible doit être un nombre.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('qualite_indicateurs').insert({
      code: v.code.trim().toUpperCase(),
      nom: v.nom.trim(),
      unite: v.unite.trim() || '%',
      sens: v.sens,
      cible,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(error.code === '23505' ? 'Ce code existe déjà.' : 'Enregistrement refusé : réservé à la cellule qualité.');
      return;
    }
    setMessage(`Indicateur créé : ${v.nom.trim()}`);
    setV(VIDE);
    rafraichir();
  };

  const modifier = async (id: string, valeurs: Record<string, unknown>, texte: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('qualite_indicateurs').update(valeurs).eq('id', id);
    if (error) {
      setErreur('Modification refusée : réservée à la cellule qualité.');
      return;
    }
    setMessage(texte);
    rafraichir();
  };

  const sauverCible = async (id: string) => {
    const n = Number(cibleEdit.replace(',', '.'));
    if (cibleEdit.trim() === '' || !Number.isFinite(n)) {
      setErreur('La cible doit être un nombre.');
      return;
    }
    await modifier(id, { cible: n }, 'Cible modifiée.');
    setEditId(null);
  };

  const visibles = liste.filter((i) => peutGerer || i.actif);

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvel indicateur'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvel indicateur de qualité</h3>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Code" placeholder="Code (ex. IND-01)" required value={v.code} onChange={(ev) => maj('code', ev.target.value)} className={champ} />
                <input aria-label="Unité" placeholder="Unité (ex. %)" value={v.unite} onChange={(ev) => maj('unite', ev.target.value)} className={champ} />
              </div>
              <input aria-label="Nom" placeholder="Nom (ex. Taux de réussite en première session)" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
              <select aria-label="Sens" value={v.sens} onChange={(ev) => maj('sens', ev.target.value)} className={champ}>
                {Object.entries(LIBELLE_SENS).map(([cle, texte]) => (
                  <option key={cle} value={cle}>
                    {texte}
                  </option>
                ))}
              </select>
              <input aria-label="Cible" inputMode="decimal" placeholder="Cible à atteindre" required value={v.cible} onChange={(ev) => maj('cible', ev.target.value)} className={champ} />
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Créer l'indicateur"}
              </button>
            </form>
          )}
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : visibles.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun indicateur.</p>
      ) : (
        visibles.map((i) => {
          const evo = evolution(i);
          return (
            <div key={i.id} className={`card space-y-2 p-4 ${i.actif ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{i.nom}</p>
                  <p className="text-xs text-slate-500">{i.code}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    i.atteint === null ? 'bg-slate-100 text-slate-600' : i.atteint ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {i.atteint === null ? 'Pas de mesure' : i.atteint ? 'Cible atteinte' : 'Hors cible'}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                {i.valeur !== null ? (
                  <>
                    Dernière valeur : <b>{fmtNombre(i.valeur)} {i.unite}</b>
                    {i.libelle_periode ? ` (${i.libelle_periode}` : ''}
                    {i.date_mesure ? `, ${dateFr(i.date_mesure)})` : i.libelle_periode ? ')' : ''}
                  </>
                ) : (
                  'Aucune mesure enregistrée.'
                )}
              </p>
              <p className="text-xs text-slate-600">
                Cible : {fmtNombre(i.cible)} {i.unite} · {LIBELLE_SENS[i.sens]}
                {!i.actif ? ' · Désactivé' : ''}
              </p>
              {evo !== null && (
                <p className={`text-xs font-semibold ${evo === 'mieux' ? 'text-green-700' : evo === 'moins_bien' ? 'text-red-700' : 'text-slate-600'}`}>
                  {evo === 'mieux' ? 'En amélioration' : evo === 'moins_bien' ? 'En dégradation' : 'Stable'} depuis la mesure précédente ({fmtNombre(i.precedente)})
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setOuvertId(ouvertId === i.id ? null : i.id)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  {ouvertId === i.id ? 'Masquer les mesures' : 'Mesures'}
                </button>
                {peutGerer && editId !== i.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(i.id);
                      setCibleEdit(String(i.cible));
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                  >
                    Modifier la cible
                  </button>
                )}
                {peutGerer && (
                  <button
                    type="button"
                    onClick={() => void modifier(i.id, { actif: !i.actif }, i.actif ? 'Indicateur désactivé.' : 'Indicateur réactivé.')}
                    className={`rounded-lg border px-3 py-2 text-sm ${i.actif ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'}`}
                  >
                    {i.actif ? 'Désactiver' : 'Réactiver'}
                  </button>
                )}
              </div>

              {peutGerer && editId === i.id && (
                <div className="flex gap-2">
                  <input aria-label="Nouvelle cible" inputMode="decimal" value={cibleEdit} onChange={(ev) => setCibleEdit(ev.target.value)} className={champ} />
                  <button type="button" onClick={() => void sauverCible(i.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                    OK
                  </button>
                  <button type="button" onClick={() => setEditId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                    Annuler
                  </button>
                </div>
              )}

              {ouvertId === i.id && <MesuresIndicateur i={i} peutAjouter={peutGerer && i.actif} onChange={rafraichir} />}
            </div>
          );
        })
      )}
    </section>
  );
              }
