import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { COLONNES_FOURNISSEUR, normaliser, type Fournisseur } from './types';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = { nom: '', contact: '', telephone: '', email: '', adresse: '' };

export default function FournisseursAchats({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Fournisseur[]>([]);
  const [recherche, setRecherche] = useState('');
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.from('fournisseurs').select(COLONNES_FOURNISSEUR).order('nom');
    setChargement(false);
    if (error) {
      setErreur('Fournisseurs indisponibles : vérifiez vos droits.');
      return;
    }
    setListe((data ?? []) as Fournisseur[]);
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
    const { error } = await supabase.from('fournisseurs').insert({
      nom: v.nom.trim(),
      contact: v.contact.trim() || null,
      telephone: v.telephone.trim() || null,
      email: v.email.trim() || null,
      adresse: v.adresse.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Un fournisseur porte déjà ce nom.'
          : 'Enregistrement refusé : réservé au secrétariat général administratif.',
      );
      return;
    }
    setMessage(`Fournisseur ajouté : ${v.nom.trim()}`);
    setV(VIDE);
    void charger();
    onChange();
  };

  const basculer = async (f: Fournisseur) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase
      .from('fournisseurs')
      .update({ statut: f.statut === 'actif' ? 'inactif' : 'actif' })
      .eq('id', f.id);
    if (error) {
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    setMessage(f.statut === 'actif' ? 'Fournisseur désactivé.' : 'Fournisseur réactivé.');
    void charger();
    onChange();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((f) => {
    if (mots.length === 0) return true;
    const texte = normaliser([f.nom, f.contact, f.telephone, f.email, f.adresse].filter(Boolean).join(' '));
    return mots.every((m) => texte.includes(m));
  });

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau fournisseur'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouveau fournisseur</h3>
              <input aria-label="Nom" placeholder="Nom du fournisseur" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
              <input aria-label="Contact" placeholder="Personne à contacter" value={v.contact} onChange={(ev) => maj('contact', ev.target.value)} className={champ} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="Téléphone" type="tel" placeholder="Téléphone" value={v.telephone} onChange={(ev) => maj('telephone', ev.target.value)} className={champ} />
                <input aria-label="Adresse e-mail" type="email" placeholder="Adresse e-mail" value={v.email} onChange={(ev) => maj('email', ev.target.value)} className={champ} />
              </div>
              <input aria-label="Adresse" placeholder="Adresse" value={v.adresse} onChange={(ev) => maj('adresse', ev.target.value)} className={champ} />
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Ajouter le fournisseur'}
              </button>
            </form>
          )}
        </div>
      )}

      <input
        aria-label="Rechercher un fournisseur"
        placeholder="Nom, contact, téléphone…"
        value={recherche}
        onChange={(ev) => setRecherche(ev.target.value)}
        className={champ}
      />

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun fournisseur trouvé.</p>
      ) : (
        filtres.map((f) => (
          <div key={f.id} className={`card space-y-2 p-4 ${f.statut === 'actif' ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy-800">{f.nom}</p>
                {f.contact && <p className="text-xs text-slate-500">{f.contact}</p>}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  f.statut === 'actif' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {f.statut === 'actif' ? 'Actif' : 'Inactif'}
              </span>
            </div>
            {(f.telephone || f.email || f.adresse) && (
              <p className="text-xs text-slate-600">{[f.telephone, f.email, f.adresse].filter(Boolean).join(' · ')}</p>
            )}
            {peutGerer && (
              <button
                type="button"
                onClick={() => void basculer(f)}
                className={`rounded-lg border px-3 py-2 text-sm ${
                  f.statut === 'actif' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'
                }`}
              >
                {f.statut === 'actif' ? 'Désactiver' : 'Réactiver'}
              </button>
            )}
          </div>
        ))
      )}
    </section>
  );
      }
