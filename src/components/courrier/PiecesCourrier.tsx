import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { televerserFichiers } from '../../lib/televerser';

type Piece = { id: string; chemin: string; nom_fichier: string; taille: number | null; description: string | null };

const taille = (octets: number | null): string =>
  !octets ? '' : octets >= 1048576 ? `${(octets / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1024))} Ko`;

export default function PiecesCourrier({ courrierId, peutAjouter }: { courrierId: string; peutAjouter: boolean }) {
  const { session } = useAuth();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('courrier_pieces')
      .select('id, chemin, nom_fichier, taille, description')
      .eq('courrier_id', courrierId)
      .order('ajoute_le');
    setPieces((data as Piece[] | null) ?? []);
  }, [courrierId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const choisir = (ev: ChangeEvent<HTMLInputElement>) => setFichiers(Array.from(ev.target.files ?? []));

  const envoyer = async () => {
    setErreur(null);
    setEnvoi(true);
    const echec = await televerserFichiers({
      bucket: 'pieces-courrier',
      table: 'courrier_pieces',
      colonne: 'courrier_id',
      id: courrierId,
      fichiers,
      description: '',
      userId: session?.user.id,
    });
    setEnvoi(false);
    if (echec) setErreur(echec);
    setFichiers([]);
    await charger();
  };

  const telecharger = async (p: Piece) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from('pieces-courrier')
      .createSignedUrl(p.chemin, 600, { download: p.nom_fichier });
    if (error || !data) {
      setErreur('Téléchargement impossible.');
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  return (
    <div className="mt-3 rounded-lg bg-navy-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-navy-700">Pièces ({pieces.length})</p>
      <ul className="mt-2 space-y-2">
        {pieces.length === 0 && <li className="text-sm text-slate-500">Aucune pièce.</li>}
        {pieces.map((p) => (
          <li key={p.id} className="rounded-lg bg-white p-2">
            <p className="break-all text-sm font-medium text-navy-800">{p.nom_fichier}</p>
            <p className="text-xs text-slate-500">{taille(p.taille)}</p>
            {p.description && <p className="text-xs text-slate-600">{p.description}</p>}
            <button type="button" onClick={() => telecharger(p)} className="btn-secondary mt-2">
              Télécharger
            </button>
          </li>
        ))}
      </ul>
      {peutAjouter && (
        <div className="mt-2 space-y-2">
          <label className="btn-secondary cursor-pointer">
            Ajouter des pièces
            <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={choisir} />
          </label>
          {fichiers.length > 0 && (
            <button type="button" onClick={envoyer} disabled={envoi} className="btn-primary w-full">
              {envoi ? 'Envoi…' : `Envoyer ${fichiers.length} fichier(s) en même temps`}
            </button>
          )}
        </div>
      )}
      {erreur && <p className="mt-2 text-xs text-red-600">{erreur}</p>}
    </div>
  );
                              }
