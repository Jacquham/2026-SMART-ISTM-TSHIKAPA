import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  COLONNES_EXEMPLAIRE,
  COLONNES_OUVRAGE,
  LIBELLE_ETAT,
  LIBELLE_STATUT_EX,
  normaliser,
  type Exemplaire,
  type Ouvrage,
} from './types-prets';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

type DocLien = { id: string; titre: string; chemin: string; nom_fichier: string };

const BUCKET = 'bibliotheque';
const PAR_PAGE = 15;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  titre: '',
  auteur: '',
  editeur: '',
  annee: '',
  isbn: '',
  domaine: '',
  cote: '',
  resume: '',
  document_id: '',
};

const couleurStatut: Record<string, string> = {
  disponible: 'bg-green-50 text-green-700',
  emprunte: 'bg-gold-100 text-navy-900',
  perdu: 'bg-red-50 text-red-700',
  hors_service: 'bg-slate-100 text-slate-600',
};

export default function CatalogueOuvrages({ peutGerer, version, onChange }: Props) {
  const { session } = useAuth();
  const [ouvrages, setOuvrages] = useState<Ouvrage[]>([]);
  const [exemplaires, setExemplaires] = useState<Exemplaire[]>([]);
  const [docs, setDocs] = useState<DocLien[]>([]);
  const [recherche, setRecherche] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);
  const [chargement, setChargement] = useState(true);
  const [nouveau, setNouveau] = useState(false);
  const [v, setV] = useState(VIDE);
  const [ouvertId, setOuvertId] = useState<string | null>(null);
  const [codeEx, setCodeEx] = useState('');
  const [etatEx, setEtatEx] = useState('bon');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const [o, e, d] = await Promise.all([
      supabase.from('biblio_ouvrages').select(COLONNES_OUVRAGE).order('titre'),
      supabase.from('biblio_exemplaires').select(COLONNES_EXEMPLAIRE).order('code'),
      supabase.from('bibliotheque_documents').select('id, titre, chemin, nom_fichier').eq('actif', true).order('titre'),
    ]);
    setChargement(false);
    if (o.error || e.error) {
      setErreur('Catalogue indisponible : vérifiez vos droits.');
      return;
    }
    setOuvrages((o.data ?? []) as Ouvrage[]);
    setExemplaires((e.data ?? []) as Exemplaire[]);
    setDocs((d.data ?? []) as DocLien[]);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const annee = v.annee.trim() === '' ? null : Number(v.annee);
    if (annee !== null && (!Number.isInteger(annee) || annee < 1800 || annee > 2100)) {
      setErreur("L'année doit être comprise entre 1800 et 2100.");
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('biblio_ouvrages').insert({
      titre: v.titre.trim(),
      auteur: v.auteur.trim() || null,
      editeur: v.editeur.trim() || null,
      annee,
      isbn: v.isbn.trim() || null,
      domaine: v.domaine.trim() || null,
      cote: v.cote.trim() || null,
      resume: v.resume.trim() || null,
      document_id: v.document_id || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé au responsable de la bibliothèque.');
      return;
    }
    setMessage(`Ouvrage ajouté : ${v.titre.trim()}`);
    setV(VIDE);
    void charger();
    onChange();
  };

  const parOuvrage = exemplaires.reduce<Record<string, Exemplaire[]>>((acc, x) => {
    (acc[x.ouvrage_id] ??= []).push(x);
    return acc;
  }, {});

  const ouvrirExemplaires = (o: Ouvrage) => {
    if (ouvertId === o.id) {
      setOuvertId(null);
      return;
    }
    const n = (parOuvrage[o.id] ?? []).length + 1;
    const prefixe = (o.cote?.trim() || 'LIV').replace(/\s+/g, '-');
    setCodeEx(`${prefixe}-${String(n).padStart(2, '0')}`);
    setEtatEx('bon');
    setOuvertId(o.id);
  };

  const ajouterExemplaire = async (ouvrageId: string) => {
    setErreur(null);
    setMessage(null);
    if (codeEx.trim() === '') {
      setErreur("Indiquez le code de l'exemplaire.");
      return;
    }
    const { error } = await supabase.from('biblio_exemplaires').insert({
      ouvrage_id: ouvrageId,
      code: codeEx.trim(),
      etat: etatEx,
      statut: 'disponible',
      cree_par: session?.user.id,
    });
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Ce code existe déjà : choisissez un autre code pour cet exemplaire.'
          : 'Enregistrement refusé : réservé au responsable de la bibliothèque.',
      );
      return;
    }
    setMessage(`Exemplaire ${codeEx.trim()} ajouté.`);
    setOuvertId(null);
    void charger();
    onChange();
  };

  const changerStatut = async (x: Exemplaire, statut: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.rpc('changer_statut_exemplaire', { p_id: x.id, p_statut: statut });
    if (error) {
      setErreur(
        error.message.includes('emprunté')
          ? "Exemplaire actuellement emprunté : enregistrez d'abord le retour."
          : 'Modification refusée : réservée au responsable de la bibliothèque.',
      );
      return;
    }
    setMessage('Statut modifié.');
    void charger();
    onChange();
  };

  const basculerActif = async (o: Ouvrage) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('biblio_ouvrages').update({ actif: !o.actif }).eq('id', o.id);
    if (error) {
      setErreur('Modification refusée : réservée au responsable de la bibliothèque.');
      return;
    }
    setMessage(o.actif ? 'Ouvrage retiré du catalogue.' : 'Ouvrage remis au catalogue.');
    void charger();
  };

  const lireNumerique = async (docId: string) => {
    setErreur(null);
    const doc = docs.find((d) => d.id === docId);
    if (!doc) {
      setErreur('Version numérique indisponible.');
      return;
    }
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(doc.chemin, 60);
    if (error || !data) {
      setErreur('Ouverture impossible : vérifiez vos droits.');
      return;
    }
    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = ouvrages.filter((o) => {
    if (mots.length === 0) return true;
    const texte = normaliser(
      [o.titre, o.auteur, o.editeur, o.isbn, o.domaine, o.cote, o.resume, o.annee ? String(o.annee) : '']
        .filter(Boolean)
        .join(' '),
    );
    return mots.every((m) => texte.includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Ajouter un ouvrage au catalogue'}
          </button>
          {nouveau && (
            <form onSubmit={creer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvel ouvrage</h3>
              <input aria-label="Titre" placeholder="Titre" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
              <div className="grid gap-3 sm:grid-cols-2">
                <input aria-label="Auteur" placeholder="Auteur" value={v.auteur} onChange={(ev) => maj('auteur', ev.target.value)} className={champ} />
                <input aria-label="Éditeur" placeholder="Éditeur" value={v.editeur} onChange={(ev) => maj('editeur', ev.target.value)} className={champ} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Année" inputMode="numeric" placeholder="Année" value={v.annee} onChange={(ev) => maj('annee', ev.target.value)} className={champ} />
                <input aria-label="ISBN" placeholder="ISBN" value={v.isbn} onChange={(ev) => maj('isbn', ev.target.value)} className={champ} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input aria-label="Domaine" placeholder="Domaine ou section" value={v.domaine} onChange={(ev) => maj('domaine', ev.target.value)} className={champ} />
                <input aria-label="Cote" placeholder="Cote de rangement" value={v.cote} onChange={(ev) => maj('cote', ev.target.value)} className={champ} />
              </div>
              <textarea aria-label="Résumé" placeholder="Résumé (facultatif)" rows={3} value={v.resume} onChange={(ev) => maj('resume', ev.target.value)} className={champ} />
              <select aria-label="Version numérique" value={v.document_id} onChange={(ev) => maj('document_id', ev.target.value)} className={champ}>
                <option value="">Aucune version numérique</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.titre}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : "Ajouter l'ouvrage"}
              </button>
            </form>
          )}
        </div>
      )}

      <input
        aria-label="Rechercher dans le catalogue"
        placeholder="Titre, auteur, ISBN, cote, domaine…"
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
        <p className="text-sm text-slate-500">Aucun ouvrage trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} ouvrage(s)</p>
          {visibles.map((o) => {
            const exs = parOuvrage[o.id] ?? [];
            const utiles = exs.filter((x) => x.statut !== 'hors_service' && x.statut !== 'perdu');
            const dispos = exs.filter((x) => x.statut === 'disponible');
            return (
              <div key={o.id} className={`card space-y-2 p-4 ${o.actif ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-800">{o.titre}</p>
                    <p className="text-xs text-slate-500">
                      {[o.auteur, o.editeur, o.annee ? String(o.annee) : null].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[o.cote ? `Cote ${o.cote}` : null, o.isbn ? `ISBN ${o.isbn}` : null, o.domaine]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      dispos.length > 0 ? 'bg-green-50 text-green-700' : 'bg-gold-100 text-navy-900'
                    }`}
                  >
                    {dispos.length} sur {utiles.length}
                  </span>
                </div>
                {o.resume && <p className="text-sm text-slate-700">{o.resume}</p>}
                {!o.actif && <p className="text-xs text-red-700">Retiré du catalogue</p>}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => ouvrirExemplaires(o)}
                    className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
                  >
                    {ouvertId === o.id ? 'Masquer les exemplaires' : `Exemplaires (${exs.length})`}
                  </button>
                  {o.document_id && (
                    <button
                      type="button"
                      onClick={() => void lireNumerique(o.document_id as string)}
                      className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white"
                    >
                      Lire la version numérique
                    </button>
                  )}
                  {peutGerer && (
                    <button
                      type="button"
                      onClick={() => void basculerActif(o)}
                      className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                    >
                      {o.actif ? 'Retirer' : 'Remettre'}
                    </button>
                  )}
                </div>

                {ouvertId === o.id && (
                  <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                    {exs.length === 0 ? (
                      <p className="text-xs text-slate-500">Aucun exemplaire enregistré.</p>
                    ) : (
                      exs.map((x) => (
                        <div key={x.id} className="space-y-1 rounded-lg bg-slate-50 p-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-navy-800">{x.code}</p>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${couleurStatut[x.statut]}`}>
                              {LIBELLE_STATUT_EX[x.statut]}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">{LIBELLE_ETAT[x.etat]}</p>
                          {peutGerer && x.statut !== 'emprunte' && (
                            <div className="flex flex-wrap gap-2">
                              {x.statut === 'disponible' && (
                                <button type="button" onClick={() => void changerStatut(x, 'hors_service')} className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700">
                                  Mettre hors service
                                </button>
                              )}
                              {x.statut === 'disponible' && (
                                <button type="button" onClick={() => void changerStatut(x, 'perdu')} className="rounded-lg border border-red-300 px-2 py-1 text-xs text-red-700">
                                  Déclarer perdu
                                </button>
                              )}
                              {(x.statut === 'hors_service' || x.statut === 'perdu') && (
                                <button type="button" onClick={() => void changerStatut(x, 'disponible')} className="rounded-lg border border-green-300 px-2 py-1 text-xs text-green-700">
                                  Remettre disponible
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                    {peutGerer && (
                      <div className="space-y-2 border-t border-slate-200 pt-2">
                        <p className="text-xs font-semibold text-navy-800">Ajouter un exemplaire</p>
                        <div className="grid grid-cols-2 gap-2">
                          <input aria-label="Code de l'exemplaire" value={codeEx} onChange={(ev) => setCodeEx(ev.target.value)} className={champ} />
                          <select aria-label="État" value={etatEx} onChange={(ev) => setEtatEx(ev.target.value)} className={champ}>
                            {Object.entries(LIBELLE_ETAT).map(([k, l]) => (
                              <option key={k} value={k}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button type="button" onClick={() => void ajouterExemplaire(o.id)} className="w-full rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white">
                          Ajouter cet exemplaire
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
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
