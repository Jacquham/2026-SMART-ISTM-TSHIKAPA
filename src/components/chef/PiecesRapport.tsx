import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Piece = {
  id: string;
  chemin: string;
  nom_fichier: string;
  type_mime: string | null;
  taille: number | null;
  description: string | null;
};

const taille = (octets: number | null): string => {
  if (!octets) return '';
  return octets >= 1048576 ? `${(octets / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1024))} Ko`;
};

export default function PiecesRapport({ rapportId }: { rapportId: string }) {
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [apercus, setApercus] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    (async () => {
      const { data } = await supabase
        .from('rapport_pieces')
        .select('id, chemin, nom_fichier, type_mime, taille, description')
        .eq('rapport_id', rapportId)
        .order('ajoute_le');
      const liste = (data as Piece[] | null) ?? [];
      if (!actif) return;
      setPieces(liste);
      const images = liste.filter((p) => p.type_mime?.startsWith('image/'));
      if (images.length === 0) return;
      const { data: urls } = await supabase.storage
        .from('pieces-rapports')
        .createSignedUrls(images.map((p) => p.chemin), 3600);
      if (!actif || !urls) return;
      const m: Record<string, string> = {};
      urls.forEach((u) => {
        if (u.path && u.signedUrl) m[u.path] = u.signedUrl;
      });
      setApercus(m);
    })();
    return () => {
      actif = false;
    };
  }, [rapportId]);

  const telecharger = async (p: Piece) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from('pieces-rapports')
      .createSignedUrl(p.chemin, 600, { download: p.nom_fichier });
    if (error || !data) {
      setErreur('Téléchargement impossible.');
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  if (pieces.length === 0) return null;

  return (
    <div className="mt-3 rounded-lg bg-navy-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-navy-700">Pièces jointes ({pieces.length})</p>
      {erreur && <p className="mt-1 text-xs text-red-600">{erreur}</p>}
      <ul className="mt-2 space-y-2">
        {pieces.map((p) => (
          <li key={p.id} className="rounded-lg bg-white p-2">
            {apercus[p.chemin] && (
              <img src={apercus[p.chemin]} alt={p.nom_fichier} className="mb-2 max-h-48 w-auto rounded-lg" />
            )}
            <p className="break-all text-sm font-medium text-navy-800">{p.nom_fichier}</p>
            <p className="text-xs text-slate-500">{taille(p.taille)}</p>
            {p.description && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{p.description}</p>}
            <button type="button" onClick={() => telecharger(p)} className="btn-secondary mt-2">
              Télécharger
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
     }
