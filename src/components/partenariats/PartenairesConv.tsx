import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_TYPE_PARTENAIRE, normaliser, type Partenaire } from './types';

type Props = { liste: Partenaire[]; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  nom: '',
  type_partenaire: 'universite',
  pays: '',
  ville: '',
  contact_nom: '',
  contact_email: '',
  contact_telephone: '',
};

export default function PartenairesConv({ liste, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [recherche, setRecherche] = useState('');
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.from('partenaires').insert({
      nom: v.nom.trim(),
      type_partenaire: v.type_partenaire,
      pays: v.pays.trim() || null,
      ville: v.ville.trim() || null,
      contact_nom: v.contact_nom.trim() || null,
      contact_email: v.contact_email.trim() || null,
      contact_telephone: v.contact_telephone.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur(error.code === '23505' ? 'Un partenaire porte déjà ce nom.' : 'Enregistrement refusé : vérifiez vos droits.');
      return;
    }
    setMessage(`Partenaire ajouté : ${v.nom.trim()}`);
    setV(VIDE);
    onChange();
  };

  const basculer = async (p: Partenaire) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase
      .from('partenaires')
      .update({ statut: p.statut === 'actif' ? 'inactif' : 'actif' })
      .eq('id', p.id);
    if (error) {
      setErreur('Modification refusée : vérifiez vos droits.');
      return;
    }
    setMessage(p.statut === 'actif' ? 'Partenaire désactivé.' : 'Partenaire réactivé.');
    onChange();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((p) => {
    if (mots.length === 0) return true;
    return mots.every((m) => normaliser(`${p.nom} ${p.pays ?? ''} ${p.ville ?? ''} ${p.contact_nom ?? ''}`).includes(m));
  });

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau partenaire'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouveau partenaire</h3>
              <input aria-label="Nom" placeholder="Nom du partenaire" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
              <select aria-label="Type" value={v.type_partenaire} onChange={(ev) => maj('type_partenaire', ev.target.value)} className={champ}>
                {Object.entries(LIBELLE_TYPE_PARTENAIRE).map(([cle, texte]) => (
                  <option key={cle} value={cle}>
                    {texte}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Pays" placeholder="Pays" value={v.pays} onChange={(ev) => maj('pays', ev.target.value)} className={champ} />
                <input aria-label="Ville" placeholder="Ville" value={v.ville} onChange={(ev) => maj('ville', ev.target.value)} className={champ} />
              </div>
              <input aria-label="Personne à contacter" placeholder="Personne à contacter" value={v.contact_nom} onChange={(ev) => maj('contact_nom', ev.target.value)} className={champ} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="Adresse e-mail" type="email" placeholder="Adresse e-mail" value={v.contact_email} onChange={(ev) => maj('contact_email', ev.target.value)} className={champ} />
                <input aria-label="Téléphone" type="tel" placeholder="Téléphone" value={v.contact_telephone} onChange={(ev) => maj('contact_telephone', ev.target.value)} className={champ} />
              </div>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Ajouter le partenaire'}
              </button>
            </form>
          )}
        </div>
      )}

      <input aria-label="Rechercher un partenaire" placeholder="Nom, pays, ville ou contact…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun partenaire trouvé.</p>
      ) : (
        filtres.map((p) => (
          <div key={p.id} className={`card space-y-2 p-4 ${p.statut === 'actif' ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy-800">{p.nom}</p>
                <p className="text-xs text-slate-500">
                  {[LIBELLE_TYPE_PARTENAIRE[p.type_partenaire] ?? p.type_partenaire, p.ville, p.pays].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.statut === 'actif' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                {p.statut === 'actif' ? 'Actif' : 'Inactif'}
              </span>
            </div>
            {(p.contact_nom || p.contact_email || p.contact_telephone) && (
              <p className="text-xs text-slate-600">{[p.contact_nom, p.contact_email, p.contact_telephone].filter(Boolean).join(' · ')}</p>
            )}
            {peutGerer && (
              <button
                type="button"
                onClick={() => void basculer(p)}
                className={`rounded-lg border px-3 py-2 text-sm ${p.statut === 'actif' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'}`}
              >
                {p.statut === 'actif' ? 'Désactiver' : 'Réactiver'}
              </button>
            )}
          </div>
        ))
      )}
    </section>
  );
    }
