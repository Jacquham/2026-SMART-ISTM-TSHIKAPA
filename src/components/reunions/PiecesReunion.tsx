import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { TAILLE_MAX, mimeDe, tailleLisible, type PieceReunion } from './types';

type Props = { reunionId: string; peutGerer: boolean };

const BUCKET = 'pieces-reunions';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function PiecesReunion({ reunionId, peutGerer }: Props) {
  const { session } = useAuth();
  const [pieces, setPieces] = useState<PieceReunion[]>([]);
  const [description, setDescription] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('reunion_pieces')
      .select('id, chemin, nom_fichier, type_mime, taille, description')
      .eq('reunion_id', reunionId)
      .order('ajoute_le', { ascending: false });
    setPieces((data ?? []) as PieceReunion[]);
  }, [reunionId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyer = async (ev: ChangeEvent<HTMLInputElement>) => {
    const fichiers = Array.from(ev.target.files ?? []);
    ev.target.value = '';
    if (fichiers.length === 0) return;
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    let ok = 0;
    let ko = 0;
    for (let i = 0; i < fichiers.length; i += 1) {
      const f = fichiers[i];
      if (f.size > TAILLE_MAX) {
        ko += 1;
        continue;
      }
      const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const chemin = `${reunionId}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
      if (errUp) {
        ko += 1;
        continue;
      }
      const { error: errIns } = await supabase.from('reunion_pieces').insert({
        reunion_id: reunionId,
        chemin,
        nom_fichier: f.name,
        type_mime: mimeDe(f),
        taille: f.size,
        description: description.trim() || null,
        ajoute_par: session?.user.id,
      });
      if (errIns) ko += 1;
      else ok += 1;
    }
    setEnvoi(false);
    if (ok > 0) {
      setMessage(`${ok} fichier(s) ajouté(s).`);
      setDescription('');
      void charger();
    }
    if (ko > 0) setErreur(`${ko} fichier(s) refusé(s) : 10 Mo maximum, formats image, PDF, Word ou Excel.`);
  };

  const ouvrir = async (p: PieceReunion, telecharger: boolean) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(p.chemin, 60, telecharger ? { download: p.nom_fichier } : undefined);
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
      {peutGerer && (
        <div className="space-y-2 rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Ajouter une convocation ou un procès-verbal</p>
          <input
            aria-label="Description des pièces"
            placeholder="Description (facultatif)"
            value={description}
            onChange={(ev) => setDescription(ev.target.value)}
            className={champ}
          />
          <input
            type="file"
            multiple
            disabled={envoi}
            accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.doc,.docx,.xlsx"
            onChange={(ev) => void envoyer(ev)}
            className="block w-full text-sm text-slate-700"
          />
          {envoi && <p className="text-xs text-slate-500">Envoi en cours…</p>}
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {pieces.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune pièce.</p>
      ) : (
        pieces.map((p) => (
          <div key={p.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <p className="truncate text-sm text-slate-800">{p.nom_fichier}</p>
            <p className="text-xs text-slate-500">{[p.description, tailleLisible(p.taille)].filter(Boolean).join(' · ')}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => void ouvrir(p, false)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                Ouvrir
              </button>
              <button type="button" onClick={() => void ouvrir(p, true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                Télécharger
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
