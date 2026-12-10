import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  LIBELLE_CATEGORIE_DOC,
  LIBELLE_CONFIDENTIALITE,
  TAILLE_MAX,
  aujourdhui,
  messageDoc,
  mimeDe,
  type Doc,
} from './types';

type Props = { onChange: () => void; existant?: Doc; onTermine?: () => void };

type Etat = {
  titre: string;
  categorie: string;
  confidentialite: string;
  service: string;
  date_document: string;
  description: string;
  mots_cles: string;
};

const BUCKET = 'documents';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const depart = (d?: Doc): Etat => ({
  titre: d?.titre ?? '',
  categorie: d?.categorie ?? 'administratif',
  confidentialite: d?.confidentialite ?? 'interne',
  service: d?.service ?? '',
  date_document: d?.date_document ?? '',
  description: d?.description ?? '',
  mots_cles: d?.mots_cles ?? '',
});

export default function FormulaireDocument({ onChange, existant, onTermine }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState<Etat>(depart(existant));
  const [fichier, setFichier] = useState<File | null>(null);
  const [cleFichier, setCleFichier] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof Etat, valeur: string) => setV({ ...v, [cle]: valeur });

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const valeurs = {
      titre: v.titre.trim(),
      categorie: v.categorie,
      confidentialite: v.confidentialite,
      service: v.service.trim() || null,
      date_document: v.date_document || null,
      description: v.description.trim() || null,
      mots_cles: v.mots_cles.trim() || null,
    };

    if (existant) {
      setEnvoi(true);
      const { error } = await supabase.from('documents').update(valeurs).eq('id', existant.id);
      setEnvoi(false);
      if (error) {
        setErreur('Modification refusée : seul le SGAD peut corriger un document actif.');
        return;
      }
      setMessage('Modifications enregistrées.');
      onChange();
      onTermine?.();
      return;
    }

    if (!fichier) {
      setErreur('Choisissez le fichier du document.');
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      setErreur('Fichier trop lourd : 25 Mo maximum.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase
      .from('documents')
      .insert({ ...valeurs, statut: 'actif', cree_par: session?.user.id })
      .select('id, reference')
      .single();
    if (error || !data) {
      setEnvoi(false);
      setErreur('Enregistrement refusé : réservé au secrétariat général administratif.');
      return;
    }
    const id = String(data.id);
    const reference = String(data.reference);
    const sur = fichier.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const chemin = `${id}/${Date.now()}-${sur}`;
    const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, fichier, {
      contentType: mimeDe(fichier),
    });
    if (errUp) {
      setEnvoi(false);
      setErreur(`Document créé (${reference}), mais le fichier n'a pas été envoyé. Ouvrez le document pour l'ajouter.`);
      onChange();
      return;
    }
    const { error: errV } = await supabase.rpc('enregistrer_version', {
      p_document: id,
      p_chemin: chemin,
      p_nom: fichier.name,
      p_mime: mimeDe(fichier),
      p_taille: fichier.size,
      p_commentaire: 'Version initiale',
    });
    setEnvoi(false);
    if (errV) {
      setErreur(`Document créé (${reference}) : ${messageDoc(errV.message)} Ouvrez le document pour ajouter le fichier.`);
      onChange();
      return;
    }
    setMessage(`Document enregistré : ${reference}`);
    setV(depart());
    setFichier(null);
    setCleFichier((k) => k + 1);
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">{existant ? 'Modifier le document' : 'Nouveau document'}</h3>
      <input aria-label="Titre" placeholder="Titre du document" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Catégorie" value={v.categorie} onChange={(ev) => maj('categorie', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_CATEGORIE_DOC).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="Confidentialité" value={v.confidentialite} onChange={(ev) => maj('confidentialite', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_CONFIDENTIALITE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input aria-label="Service" placeholder="Service d'origine" value={v.service} onChange={(ev) => maj('service', ev.target.value)} className={champ} />
        <label className="text-xs text-slate-600">
          Date du document
          <input type="date" max={aujourdhui()} value={v.date_document} onChange={(ev) => maj('date_document', ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      <textarea aria-label="Description" placeholder="Description (facultatif)" rows={3} value={v.description} onChange={(ev) => maj('description', ev.target.value)} className={champ} />
      <input aria-label="Mots-clés" placeholder="Mots-clés, séparés par des virgules" value={v.mots_cles} onChange={(ev) => maj('mots_cles', ev.target.value)} className={champ} />

      {!existant && (
        <div className="space-y-1">
          <input
            key={cleFichier}
            type="file"
            accept="application/pdf,.pdf,.doc,.docx,.xlsx,.pptx,image/jpeg,image/png,image/webp"
            onChange={(ev) => setFichier(ev.target.files?.[0] ?? null)}
            className="block w-full text-sm text-slate-700"
          />
          <p className="text-xs text-slate-500">PDF, Word, Excel, PowerPoint ou image, 25 Mo maximum.</p>
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={envoi} className="flex-1 rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
          {envoi ? 'Enregistrement…' : existant ? 'Enregistrer les modifications' : 'Enregistrer le document'}
        </button>
        {existant && onTermine && (
          <button type="button" onClick={onTermine} className="rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-700">
            Annuler
          </button>
        )}
      </div>
    </form>
  );
}
