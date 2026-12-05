import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_ACCES, LIBELLE_TYPE_DOC, TAILLE_MAX, mimeDe, tailleLisible } from './types';

type Props = { onChange: () => void };

const BUCKET = 'bibliotheque';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const VIDE = {
  titre: '',
  auteur: '',
  annee: '',
  type_doc: 'ouvrage',
  domaine: '',
  mots_cles: '',
  description: '',
  niveau_acces: 'tous',
};

export default function DepotDocument({ onChange }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState(VIDE);
  const [fichier, setFichier] = useState<File | null>(null);
  const [cleFichier, setCleFichier] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof typeof VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const deposer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!fichier) {
      setErreur('Choisissez un fichier à déposer.');
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      setErreur('Fichier trop lourd : 25 Mo maximum.');
      return;
    }
    const annee = v.annee.trim() === '' ? null : Number(v.annee);
    if (annee !== null && (!Number.isInteger(annee) || annee < 1800 || annee > 2100)) {
      setErreur("L'année doit être comprise entre 1800 et 2100.");
      return;
    }
    setEnvoi(true);
    const sur = fichier.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const chemin = `${Date.now()}-${sur}`;
    const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, fichier, {
      contentType: mimeDe(fichier),
    });
    if (errUp) {
      setEnvoi(false);
      setErreur('Envoi refusé : formats PDF, Word, Excel ou PowerPoint, 25 Mo maximum, et droits de gestion requis.');
      return;
    }
    const { error: errIns } = await supabase.from('bibliotheque_documents').insert({
      titre: v.titre.trim(),
      auteur: v.auteur.trim() || null,
      annee,
      type_doc: v.type_doc,
      domaine: v.domaine.trim() || null,
      mots_cles: v.mots_cles.trim() || null,
      description: v.description.trim() || null,
      niveau_acces: v.niveau_acces,
      chemin,
      nom_fichier: fichier.name,
      type_mime: mimeDe(fichier),
      taille: fichier.size,
      ajoute_par: session?.user.id,
    });
    setEnvoi(false);
    if (errIns) {
      setErreur('Enregistrement du document refusé : vérifiez vos droits et les champs.');
      return;
    }
    setMessage(`Document ajouté : ${v.titre.trim()}`);
    setV(VIDE);
    setFichier(null);
    setCleFichier((k) => k + 1);
    onChange();
  };

  return (
    <form onSubmit={deposer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Ajouter un document</h2>
      <p className="text-xs text-slate-500">
        Ne déposez que des documents dont l'Institut a les droits de diffusion. 25 Mo maximum par fichier.
      </p>
      <input aria-label="Titre" placeholder="Titre" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input aria-label="Auteur" placeholder="Auteur" value={v.auteur} onChange={(ev) => maj('auteur', ev.target.value)} className={champ} />
        <input aria-label="Année" inputMode="numeric" placeholder="Année" value={v.annee} onChange={(ev) => maj('annee', ev.target.value)} className={champ} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <select aria-label="Type de document" value={v.type_doc} onChange={(ev) => maj('type_doc', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_DOC).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <select aria-label="Niveau d'accès" value={v.niveau_acces} onChange={(ev) => maj('niveau_acces', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_ACCES).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <input aria-label="Domaine ou section" placeholder="Domaine ou section (ex. Sage-femme)" value={v.domaine} onChange={(ev) => maj('domaine', ev.target.value)} className={champ} />
      <input aria-label="Mots-clés" placeholder="Mots-clés, séparés par des virgules" value={v.mots_cles} onChange={(ev) => maj('mots_cles', ev.target.value)} className={champ} />
      <textarea aria-label="Description" placeholder="Description (facultatif)" rows={3} value={v.description} onChange={(ev) => maj('description', ev.target.value)} className={champ} />
      <div className="space-y-1">
        <input
          key={cleFichier}
          type="file"
          accept="application/pdf,.pdf,.doc,.docx,.xlsx,.pptx"
          onChange={(ev) => setFichier(ev.target.files?.[0] ?? null)}
          className="block w-full text-sm text-slate-700"
        />
        {fichier && (
          <p className="text-xs text-slate-500">
            {fichier.name} · {tailleLisible(fichier.size)}
          </p>
        )}
      </div>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Envoi en cours…' : 'Ajouter à la bibliothèque'}
      </button>
    </form>
  );
    }
