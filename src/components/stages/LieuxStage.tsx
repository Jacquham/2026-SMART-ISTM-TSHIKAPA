import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_TYPE_LIEU, aujourdhui, etatConvention, type Lieu } from './types';

type Props = { liste: Lieu[]; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  nom: '',
  type_lieu: 'hopital',
  ville: '',
  contact: '',
  telephone: '',
  capacite: '1',
  convention_ref: '',
  convention_fin: '',
};

export default function LieuxStage({ liste, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [editId, setEditId] = useState<string | null>(null);
  const [convRef, setConvRef] = useState('');
  const [convFin, setConvFin] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });
  const refus = () => setErreur('Modification refusée : réservée au responsable des stages.');

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const capacite = Number(v.capacite);
    if (!Number.isInteger(capacite) || capacite < 1) {
      setErreur("La capacité d'accueil doit être un nombre entier supérieur à zéro.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('stage_lieux').insert({
      nom: v.nom.trim(),
      type_lieu: v.type_lieu,
      ville: v.ville.trim() || null,
      contact: v.contact.trim() || null,
      telephone: v.telephone.trim() || null,
      capacite,
      convention_ref: v.convention_ref.trim() || null,
      convention_fin: v.convention_fin || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      if (error.code === '23505') setErreur('Ce lieu existe déjà dans cette ville.');
      else refus();
      return;
    }
    setMessage(`Lieu ajouté : ${v.nom.trim()}`);
    setV(VIDE);
    onChange();
  };

  const modifier = async (id: string, valeurs: Partial<Lieu>, texte: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('stage_lieux').update(valeurs).eq('id', id);
    if (error) {
      refus();
      return;
    }
    setMessage(texte);
    onChange();
  };

  const sauverConvention = async (id: string) => {
    if (convFin === '') {
      setErreur('Indiquez la date de fin de la convention.');
      return;
    }
    await modifier(id, { convention_ref: convRef.trim() || null, convention_fin: convFin }, 'Convention mise à jour.');
    setEditId(null);
  };

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouveau lieu de stage'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouveau lieu de stage</h3>
              <input aria-label="Nom" placeholder="Nom du lieu" required value={v.nom} onChange={(ev) => maj('nom', ev.target.value)} className={champ} />
              <div className="grid grid-cols-2 gap-3">
                <select aria-label="Type" value={v.type_lieu} onChange={(ev) => maj('type_lieu', ev.target.value)} className={champ}>
                  {Object.entries(LIBELLE_TYPE_LIEU).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
                <input aria-label="Ville" placeholder="Ville" value={v.ville} onChange={(ev) => maj('ville', ev.target.value)} className={champ} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Contact" placeholder="Personne à contacter" value={v.contact} onChange={(ev) => maj('contact', ev.target.value)} className={champ} />
                <input aria-label="Téléphone" type="tel" placeholder="Téléphone" value={v.telephone} onChange={(ev) => maj('telephone', ev.target.value)} className={champ} />
              </div>
              <input aria-label="Capacité d'accueil" inputMode="numeric" placeholder="Capacité d'accueil (étudiants en même temps)" required value={v.capacite} onChange={(ev) => maj('capacite', ev.target.value)} className={champ} />
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Référence de la convention" placeholder="Réf. convention" value={v.convention_ref} onChange={(ev) => maj('convention_ref', ev.target.value)} className={champ} />
                <label className="text-xs text-slate-600">
                  Fin de la convention
                  <input type="date" min={aujourdhui()} value={v.convention_fin} onChange={(ev) => maj('convention_fin', ev.target.value)} className={`${champ} mt-1`} />
                </label>
              </div>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Ajouter le lieu'}
              </button>
            </form>
          )}
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {liste.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun lieu de stage enregistré.</p>
      ) : (
        liste.map((l) => {
          const conv = etatConvention(l);
          return (
            <div key={l.id} className={`card space-y-2 p-4 ${l.statut === 'actif' ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{l.nom}</p>
                  <p className="text-xs text-slate-500">
                    {[LIBELLE_TYPE_LIEU[l.type_lieu] ?? l.type_lieu, l.ville, `Capacité : ${l.capacite}`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${l.statut === 'actif' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                  {l.statut === 'actif' ? 'Actif' : 'Inactif'}
                </span>
              </div>
              {(l.contact || l.telephone) && <p className="text-xs text-slate-600">{[l.contact, l.telephone].filter(Boolean).join(' · ')}</p>}
              <p className={`rounded-lg px-3 py-2 text-xs font-semibold ${conv.classe}`}>
                {conv.texte}
                {l.convention_ref ? ` · Réf. ${l.convention_ref}` : ''}
              </p>

              {peutGerer && editId === l.id && (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <input aria-label="Référence de la convention" placeholder="Réf. convention" value={convRef} onChange={(ev) => setConvRef(ev.target.value)} className={champ} />
                  <label className="block text-xs text-slate-600">
                    Nouvelle date de fin
                    <input type="date" value={convFin} onChange={(ev) => setConvFin(ev.target.value)} className={`${champ} mt-1`} />
                  </label>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void sauverConvention(l.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                      Enregistrer
                    </button>
                    <button type="button" onClick={() => setEditId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                      Annuler
                    </button>
                  </div>
                </div>
              )}

              {peutGerer && editId !== l.id && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(l.id);
                      setConvRef(l.convention_ref ?? '');
                      setConvFin(l.convention_fin ?? '');
                    }}
                    className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
                  >
                    Renouveler la convention
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void modifier(l.id, { statut: l.statut === 'actif' ? 'inactif' : 'actif' }, l.statut === 'actif' ? 'Lieu désactivé.' : 'Lieu réactivé.')
                    }
                    className={`rounded-lg border px-3 py-2 text-sm ${l.statut === 'actif' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'}`}
                  >
                    {l.statut === 'actif' ? 'Désactiver' : 'Réactiver'}
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
      }
