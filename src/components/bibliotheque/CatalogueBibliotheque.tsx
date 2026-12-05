import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_DOCUMENT,
  LIBELLE_ACCES,
  LIBELLE_TYPE_DOC,
  tailleLisible,
  type DocumentBiblio,
} from './types';

type Props = { peutGerer: boolean; version: number };

const BUCKET = 'bibliotheque';
const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const normaliser = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export default function CatalogueBibliotheque({ peutGerer, version }: Props) {
  const [docs, setDocs] = useState<DocumentBiblio[]>([]);
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('bibliotheque_documents')
      .select(COLONNES_DOCUMENT)
      .order('ajoute_le', { ascending: false });
    setChargement(false);
    if (error) {
      setErreur('Bibliothèque indisponible : vérifiez vos droits.');
      return;
    }
    setDocs((data ?? []) as DocumentBiblio[]);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const ouvrir = async (d: DocumentBiblio, telecharger: boolean) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(d.chemin, 60, telecharger ? { download: d.nom_fichier } : undefined);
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

  const basculerActif = async (d: DocumentBiblio) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('bibliotheque_documents').update({ actif: !d.actif }).eq('id', d.id);
    if (error) {
      setErreur('Modification refusée : réservée aux gestionnaires de la bibliothèque.');
      return;
    }
    setMessage(d.actif ? 'Document retiré de la bibliothèque.' : 'Document remis en ligne.');
    void charger();
  };

  const basculerAcces = async (d: DocumentBiblio) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase
      .from('bibliotheque_documents')
      .update({ niveau_acces: d.niveau_acces === 'tous' ? 'personnel' : 'tous' })
      .eq('id', d.id);
    if (error) {
      setErreur('Modification refusée : réservée aux gestionnaires de la bibliothèque.');
      return;
    }
    setMessage("Niveau d'accès modifié.");
    void charger();
  };

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = docs.filter((d) => {
    if (type && d.type_doc !== type) return false;
    if (mots.length === 0) return true;
    const texte = normaliser(
      [d.titre, d.auteur, d.domaine, d.mots_cles, d.description, d.annee ? String(d.annee) : ''].filter(Boolean).join(' '),
    );
    return mots.every((m) => texte.includes(m));
  });
  const visibles = filtres.slice(0, nb);

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher dans la bibliothèque"
        placeholder="Titre, auteur, mot-clé, domaine…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <select
        aria-label="Filtrer par type"
        value={type}
        onChange={(ev) => {
          setType(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      >
        <option value="">Tous les types</option>
        {Object.entries(LIBELLE_TYPE_DOC).map(([k, l]) => (
          <option key={k} value={k}>
            {l}
          </option>
        ))}
      </select>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun document trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} document(s)</p>
          {visibles.map((d) => (
            <div key={d.id} className={`card space-y-2 p-4 ${d.actif ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{d.titre}</p>
                  <p className="text-xs text-slate-500">
                    {[d.auteur, d.annee ? String(d.annee) : null, d.domaine].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                  {LIBELLE_TYPE_DOC[d.type_doc] ?? d.type_doc}
                </span>
              </div>
              {d.description && <p className="text-sm text-slate-700">{d.description}</p>}
              {d.mots_cles && <p className="text-xs text-slate-500">Mots-clés : {d.mots_cles}</p>}
              <p className="text-xs text-slate-500">
                {d.nom_fichier}
                {d.taille ? ` · ${tailleLisible(d.taille)}` : ''}
                {peutGerer ? ` · ${LIBELLE_ACCES[d.niveau_acces]}` : ''}
                {!d.actif ? ' · Retiré' : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void ouvrir(d, false)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                  Lire
                </button>
                <button type="button" onClick={() => void ouvrir(d, true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  Télécharger
                </button>
                {peutGerer && (
                  <>
                    <button type="button" onClick={() => void basculerAcces(d)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                      {d.niveau_acces === 'tous' ? 'Réserver au personnel' : 'Ouvrir à tous'}
                    </button>
                    <button type="button" onClick={() => void basculerActif(d)} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
                      {d.actif ? 'Retirer' : 'Remettre en ligne'}
                    </button>
                  </>
                )}
              </div>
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
