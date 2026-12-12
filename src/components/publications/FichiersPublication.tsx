import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { TAILLE_MAX, dateFr, messagePub, mimeDe, tailleLisible, type Fichier, type Publication } from './types';

type Props = { p: Publication; peutGerer: boolean };

const BUCKET = 'publications';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FichiersPublication({ p, peutGerer }: Props) {
  const [fichiers, setFichiers] = useState<Fichier[]>([]);
  const [description, setDescription] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('publication_fichiers')
      .select('id, chemin, nom_fichier, taille, description, ajoute_le')
      .eq('publication_id', p.id)
      .order('ajoute_le', { ascending: false });
    setFichiers((data ?? []) as Fichier[]);
  }, [p.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyer = async (ev: ChangeEvent<HTMLInputElement>) => {
    const liste = Array.from(ev.target.files ?? []);
    ev.target.value = '';
    if (liste.length === 0) return;
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    let ok = 0;
    for (let i = 0; i < liste.length; i += 1) {
      const f = liste[i];
      if (f.size > TAILLE_MAX) {
        setErreur('Un fichier dépasse 25 Mo.');
        continue;
      }
      const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const chemin = `${p.id}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
      if (errUp) {
        setErreur('Envoi refusé : formats PDF ou Word, 25 Mo maximum.');
        continue;
      }
      const { error } = await supabase.rpc('enregistrer_fichier_publication', {
        p_pub: p.id,
        p_chemin: chemin,
        p_nom: f.name,
        p_mime: mimeDe(f),
        p_taille: f.size,
        p_description: description,
      });
      if (error) setErreur(messagePub(error.message));
      else ok += 1;
    }
    setEnvoi(false);
    if (ok > 0) {
      setMessage(`${ok} fichier(s) ajouté(s).`);
      setDescription('');
      void charger();
    }
  };

  const ouvrir = async (f: Fichier, telecharger: boolean) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(f.chemin, 60, telecharger ? { download: f.nom_fichier } : undefined);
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

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-navy-800">Fichiers ({fichiers.length})</p>
      {peutGerer && (
        <div className="space-y-2 rounded-lg border border-slate-200 p-3">
          <p className="text-xs text-slate-600">
            Ne déposez que des textes dont l'Institut a le droit de diffusion (version acceptée, prépublication ou accord de l'éditeur).
          </p>
          <input aria-label="Description du fichier" placeholder="Description (ex. version acceptée)" value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
          <input type="file" multiple disabled={envoi} accept="application/pdf,.pdf,.doc,.docx" onChange={(ev) => void envoyer(ev)} className="block w-full text-sm text-slate-700" />
          {envoi && <p className="text-xs text-slate-500">Envoi en cours…</p>}
        </div>
      )}
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      {fichiers.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun fichier.</p>
      ) : (
        fichiers.map((f) => (
          <div key={f.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <p className="truncate text-sm text-slate-800">{f.nom_fichier}</p>
            <p className="text-xs text-slate-500">
              {[f.description, tailleLisible(f.taille), dateFr(f.ajoute_le.slice(0, 10))].filter(Boolean).join(' · ')}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void ouvrir(f, false)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                Ouvrir
              </button>
              <button type="button" onClick={() => void ouvrir(f, true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Télécharger
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
      }
