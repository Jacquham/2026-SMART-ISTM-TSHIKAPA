import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import MouvementsArticle from './MouvementsArticle';
import { COLONNES_ARTICLE, LIBELLE_CATEGORIE_ARTICLE, normaliser, type Article } from './types';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = { code: '', designation: '', categorie: 'fournitures', unite: 'unité', seuil: '0' };

const enAlerte = (a: Article): boolean => a.actif && a.seuil_alerte > 0 && a.stock <= a.seuil_alerte;

export default function ArticlesStock({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Article[]>([]);
  const [recherche, setRecherche] = useState('');
  const [alerteSeule, setAlerteSeule] = useState(false);
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [ouvertId, setOuvertId] = useState<string | null>(null);
  const [seuilId, setSeuilId] = useState<string | null>(null);
  const [seuil, setSeuil] = useState('');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('articles_stock').select(COLONNES_ARTICLE).order('designation');
    setChargement(false);
    if (error) {
      setErreur('Stock indisponible : vérifiez vos droits.');
      return;
    }
    setListe((data ?? []) as Article[]);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const s = Number(v.seuil);
    if (!Number.isInteger(s) || s < 0) {
      setErreur("Le seuil d'alerte doit être un nombre entier positif ou nul.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('articles_stock').insert({
      code: v.code.trim().toUpperCase(),
      designation: v.designation.trim(),
      categorie: v.categorie,
      unite: v.unite.trim() || 'unité',
      seuil_alerte: s,
      stock: 0,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Ce code existe déjà : choisissez un autre code.'
          : 'Enregistrement refusé : réservé au secrétariat général administratif.',
      );
      return;
    }
    setMessage(`Article créé : ${v.designation.trim()}. Enregistrez une entrée pour alimenter le stock.`);
    setV(VIDE);
    void charger();
    onChange();
  };

  const modifier = async (id: string, valeurs: Partial<Article>, texte: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('articles_stock').update(valeurs).eq('id', id);
    if (error) {
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    setMessage(texte);
    void charger();
    onChange();
  };

  const sauverSeuil = async (id: string) => {
    const s = Number(seuil);
    if (!Number.isInteger(s) || s < 0) {
      setErreur("Le seuil d'alerte doit être un nombre entier positif ou nul.");
      return;
    }
    await modifier(id, { seuil_alerte: s }, "Seuil d'alerte modifié.");
    setSeuilId(null);
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const visibles = liste.filter((a) => {
    if (!peutGerer && !a.actif) return false;
    if (alerteSeule && !enAlerte(a)) return false;
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${a.code} ${a.designation}`).includes(m));
  });

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvel article'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvel article de stock</h3>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Code" placeholder="Code (ex. PAP-A4)" required value={v.code} onChange={(ev) => maj('code', ev.target.value)} className={champ} />
                <input aria-label="Unité" placeholder="Unité (ex. ramette)" value={v.unite} onChange={(ev) => maj('unite', ev.target.value)} className={champ} />
              </div>
              <input aria-label="Désignation" placeholder="Désignation" required value={v.designation} onChange={(ev) => maj('designation', ev.target.value)} className={champ} />
              <div className="grid grid-cols-2 gap-3">
                <select aria-label="Catégorie" value={v.categorie} onChange={(ev) => maj('categorie', ev.target.value)} className={champ}>
                  {Object.entries(LIBELLE_CATEGORIE_ARTICLE).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
                <input aria-label="Seuil d'alerte" inputMode="numeric" placeholder="Seuil d'alerte" value={v.seuil} onChange={(ev) => maj('seuil', ev.target.value)} className={champ} />
              </div>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Créer l'article"}
              </button>
            </form>
          )}
        </div>
      )}

      <input
        aria-label="Rechercher un article"
        placeholder="Code ou désignation…"
        value={recherche}
        onChange={(ev) => setRecherche(ev.target.value)}
        className={champ}
      />
      <button
        type="button"
        onClick={() => setAlerteSeule(!alerteSeule)}
        className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold ${
          alerteSeule ? 'bg-red-700 text-white' : 'border border-red-300 bg-white text-red-700'
        }`}
      >
        {alerteSeule ? 'Afficher tous les articles' : "Afficher seulement les articles sous le seuil d'alerte"}
      </button>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : visibles.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun article trouvé.</p>
      ) : (
        visibles.map((a) => (
          <div key={a.id} className={`card space-y-2 p-4 ${a.actif ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy-800">{a.designation}</p>
                <p className="text-xs text-slate-500">
                  {a.code} · {LIBELLE_CATEGORIE_ARTICLE[a.categorie] ?? a.categorie}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  enAlerte(a) ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
                }`}
              >
                {a.stock} {a.unite}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              Seuil d'alerte : {a.seuil_alerte}
              {enAlerte(a) ? ' · Stock bas' : ''}
              {!a.actif ? ' · Retiré du stock' : ''}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOuvertId(ouvertId === a.id ? null : a.id)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                {ouvertId === a.id ? 'Masquer les mouvements' : 'Mouvements'}
              </button>
              {peutGerer && a.actif && seuilId !== a.id && (
                <button
                  type="button"
                  onClick={() => {
                    setSeuilId(a.id);
                    setSeuil(String(a.seuil_alerte));
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                >
                  Modifier le seuil
                </button>
              )}
              {peutGerer && (
                <button
                  type="button"
                  onClick={() =>
                    void modifier(
                      a.id,
                      { actif: !a.actif },
                      a.actif ? 'Article retiré du stock.' : 'Article remis dans le stock.',
                    )
                  }
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    a.actif ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'
                  }`}
                >
                  {a.actif ? 'Retirer' : 'Remettre'}
                </button>
              )}
            </div>

            {peutGerer && seuilId === a.id && (
              <div className="flex gap-2">
                <input aria-label="Nouveau seuil" inputMode="numeric" value={seuil} onChange={(ev) => setSeuil(ev.target.value)} className={champ} />
                <button type="button" onClick={() => void sauverSeuil(a.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                  OK
                </button>
                <button type="button" onClick={() => setSeuilId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                  Annuler
                </button>
              </div>
            )}

            {ouvertId === a.id && <MouvementsArticle article={a} peutGerer={peutGerer && a.actif} onChange={onChange} />}
          </div>
        ))
      )}
    </section>
  );
}
