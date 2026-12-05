import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

type Piece = {
  id: string;
  chemin: string;
  nom_fichier: string;
  description: string | null;
  taille: number | null;
};

type Props = { depenseId: string; peutAjouter: boolean };

const BUCKET = 'justificatifs-depenses';
const TAILLE_MAX = 10 * 1024 * 1024;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const ko = (n: number | null): string => (n ? `${Math.max(1, Math.round(n / 1024))} Ko` : '');

export default function JustificatifsDepense({ depenseId, peutAjouter }: Props) {
  const { session } = useAuth();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [description, setDescription] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('depenses_pieces')
      .select('id, chemin, nom_fichier, description, taille')
      .eq('depense_id', depenseId)
      .order('ajoute_le', { ascending: false });
    setPieces((data ?? []) as Piece[]);
  }, [depenseId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyer = async (e: ChangeEvent<HTMLInputElement>) => {
    const fichiers = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fichiers.length === 0) return;
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    let reussis = 0;
    let echecs = 0;
    for (let i = 0; i < fichiers.length; i += 1) {
      const f = fichiers[i];
      if (f.size > TAILLE_MAX) {
        echecs += 1;
        continue;
      }
      const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const chemin = `${depenseId}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: f.type });
      if (errUp) {
        echecs += 1;
        continue;
      }
      const { error: errIns } = await supabase.from('depenses_pieces').insert({
        depense_id: depenseId,
        chemin,
        nom_fichier: f.name,
        type_mime: f.type || null,
        taille: f.size,
        description: description.trim() || null,
        ajoute_par: session?.user.id,
      });
      if (errIns) echecs += 1;
      else reussis += 1;
    }
    setEnvoi(false);
    if (reussis > 0) {
      setMessage(`${reussis} fichier(s) ajouté(s).`);
      setDescription('');
      void charger();
    }
    if (echecs > 0) {
      setErreur(`${echecs} fichier(s) refusé(s) : 10 Mo maximum, formats image, PDF, Word ou Excel.`);
    }
  };

  const telecharger = async (p: Piece) => {
    setErreur(null);
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(p.chemin, 60, {
      download: p.nom_fichier,
    });
    if (error || !data) {
      setErreur('Téléchargement impossible : vérifiez vos droits.');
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
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-semibold text-navy-800">Pièces justificatives</p>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutAjouter && (
        <div className="space-y-2">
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
            accept="image/jpeg,image/png,image/webp,application/pdf,.doc,.docx,.xlsx"
            onChange={(ev) => void envoyer(ev)}
            className="block w-full text-sm text-slate-700"
          />
          {envoi && <p className="text-xs text-slate-500">Envoi en cours…</p>}
        </div>
      )}

      {pieces.length === 0 ? (
        <p className="text-xs text-slate-500">Aucune pièce.</p>
      ) : (
        pieces.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm text-slate-800">{p.nom_fichier}</p>
              <p className="text-xs text-slate-500">
                {[p.description, ko(p.taille)].filter(Boolean).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void telecharger(p)}
              className="shrink-0 rounded-lg border border-navy-300 px-3 py-1.5 text-sm font-semibold text-navy-700"
            >
              Télécharger
            </button>
          </div>
        ))
      )}
    </div>
  );
                         }
