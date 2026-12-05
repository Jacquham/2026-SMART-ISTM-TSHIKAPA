import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  COLONNES_ABONNE,
  LIBELLE_CATEGORIE_ABONNE,
  normaliser,
  type Abonne,
} from './types-prets';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  nom: '',
  prenom: '',
  categorie: 'etudiant',
  identifiant: '',
  telephone: '',
  email: '',
};

export default function AbonnesBiblio({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [abonnes, setAbonnes] = useState<Abonne[]>([]);
  const [recherche, setRecherche] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('biblio_abonnes').select(COLONNES_ABONNE).order('nom');
    setChargement(false);
    if (error) {
      setErreur('Abonnés indisponibles : vérifiez vos droits.');
      return;
    }
    setAbonnes((data ?? []) as Abonne[]);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase
      .from('biblio_abonnes')
      .insert({
        nom: v.nom.trim(),
        prenom: v.prenom.trim(),
        categorie: v.categorie,
        identifiant: v.identifiant.trim() || null,
        telephone: v.telephone.trim() || null,
        email: v.email.trim() || null,
        cree_par: session?.user.id,
      })
      .select('numero')
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur('Enregistrement refusé : réservé au responsable de la bibliothèque.');
      return;
    }
    setMessage(`Abonné créé : ${String(data.numero)}`);
    setV(VIDE);
    void charger();
    onChange();
  };

  const basculerStatut = async (a: Abonne) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase
      .from('biblio_abonnes')
      .update({ statut: a.statut === 'actif' ? 'suspendu' : 'actif' })
      .eq('id', a.id);
    if (error) {
      setErreur('Modification refusée : réservée au responsable de la bibliothèque.');
      return;
    }
    setMessage(a.statut === 'actif' ? 'Abonné suspendu.' : 'Abonné réactivé.');
    void charger();
    onChange();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = abonnes.filter((a) => {
    if (mots.length === 0) return true;
    const texte = normaliser([a.nom, a.prenom, a.numero, a.identifiant, a.telephone].filter(Boolean).join(' '));
    return mots.every((m) => texte.includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvel abonné'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvel abonné</h3>
              <p className="text-xs text-slate-500">Données fictives uniquement pendant la phase de test.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="Nom" placeholder="Nom" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
                <input aria-label="Prénom" placeholder="Prénom" required value={v.prenom} onChange={(ev) => maj('prenom', ev.target.value)} className={champ} />
              </div>
              <select aria-label="Catégorie" value={v.categorie} onChange={(ev) => maj('categorie', ev.target.value)} className={champ}>
                {Object.entries(LIBELLE_CATEGORIE_ABONNE).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              <input aria-label="Identifiant" placeholder="Matricule étudiant, n° d'agent… (facultatif)" value={v.identifiant} onChange={(ev) => maj('identifiant', ev.target.value)} className={champ} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="Téléphone" type="tel" placeholder="Téléphone" value={v.telephone} onChange={(ev) => maj('telephone', ev.target.value)} className={champ} />
                <input aria-label="Adresse e-mail" type="email" placeholder="Adresse e-mail" value={v.email} onChange={(ev) => maj('email', ev.target.value)} className={champ} />
              </div>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Créer l'abonné"}
              </button>
            </form>
          )}
        </div>
      )}

      <input
        aria-label="Rechercher un abonné"
        placeholder="Nom, numéro, identifiant, téléphone…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun abonné trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} abonné(s)</p>
          {visibles.map((a) => (
            <div key={a.id} className="card space-y-1 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">
                    {a.nom} {a.prenom}
                  </p>
                  <p className="text-xs text-slate-500">
                    {a.numero} · {LIBELLE_CATEGORIE_ABONNE[a.categorie]}
                    {a.identifiant ? ` · ${a.identifiant}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    a.statut === 'actif' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {a.statut === 'actif' ? 'Actif' : 'Suspendu'}
                </span>
              </div>
              {(a.telephone || a.email) && (
                <p className="text-xs text-slate-600">{[a.telephone, a.email].filter(Boolean).join(' · ')}</p>
              )}
              {peutGerer && (
                <button
                  type="button"
                  onClick={() => void basculerStatut(a)}
                  className={`rounded-lg border px-3 py-2 text-sm ${
                    a.statut === 'actif' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'
                  }`}
                >
                  {a.statut === 'actif' ? 'Suspendre' : 'Réactiver'}
                </button>
              )}
            </div>
          ))}
          {filtres.length > nb && (
            <button
              type="button"
              onClick={() => setNb(nb + PAR_PAGE)}
              className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
            >
              Afficher plus
            </button>
          )}
        </>
      )}
    </section>
  );
    }
