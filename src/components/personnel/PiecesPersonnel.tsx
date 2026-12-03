import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

type Piece = { id: string; chemin: string; nom_fichier: string; taille: number | null; description: string | null };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const nettoyer = (nom: string): string =>
  nom
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-80);
const taille = (octets: number | null): string =>
  !octets ? '' : octets >= 1048576 ? `${(octets / 1048576).toFixed(1)} Mo` : `${Math.max(1, Math.round(octets / 1024))} Ko`;

export default function PiecesPersonnel({ personnelId, peutGerer }: { personnelId: string; peutGerer: boolean }) {
  const { session } = useAuth();
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('personnel_pieces')
      .select('id, chemin, nom_fichier, taille, description')
      .eq('personnel_id', personnelId)
      .order('ajoute_le', { ascending: false });
    setPieces((data as Piece[] | null) ?? []);
  }, [personnelId]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const choisir = (ev: ChangeEvent<HTMLInputElement>) => setFichiers(Array.from(ev.target.files ?? []));

  const envoyer = async () => {
    if (fichiers.length === 0) return;
    setErreur(null);
    setEnvoi(true);
    const resultats = await Promise.all(
      fichiers.map(async (f): Promise<string | null> => {
        const chemin = `${personnelId}/${crypto.randomUUID()}-${nettoyer(f.name)}`;
        const { error } = await supabase.storage
          .from('pieces-personnel')
          .upload(chemin, f, { contentType: f.type || undefined });
        if (error) return `Envoi impossible pour « ${f.name} » (10 Mo maximum ; images, PDF, Word ou Excel).`;
        const { error: erreurLigne } = await supabase.from('personnel_pieces').insert({
          personnel_id: personnelId,
          chemin,
          nom_fichier: f.name,
          type_mime: f.type || null,
          taille: f.size,
          description: description.trim() || null,
          ajoute_par: session?.user.id,
        });
        return erreurLigne ? `Enregistrement impossible pour « ${f.name} ».` : null;
      }),
    );
    setEnvoi(false);
    const echec = resultats.find((r) => r !== null);
    if (echec) setErreur(echec);
    setFichiers([]);
    setDescription('');
    await charger();
  };

  const telecharger = async (p: Piece) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from('pieces-personnel')
      .createSignedUrl(p.chemin, 600, { download: p.nom_fichier });
    if (error || !data) {
      setErreur('Téléchargement impossible.');
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  return (
    <div className="mt-4 rounded-lg bg-navy-50 p-3">
      <p className="text-sm font-semibold text-navy-800">Pièces du dossier ({pieces.length})</p>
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
      {peutGerer && (
        <div className="mt-3 space-y-2">
          <label className="btn-secondary cursor-pointer">
            Choisir des documents ou des photos
            <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={choisir} />
          </label>
          {fichiers.length > 0 && (
            <ul className="space-y-1 text-xs text-slate-600">
              {fichiers.map((f) => (
                <li key={`${f.name}-${f.size}`}>{f.name}</li>
              ))}
            </ul>
          )}
          <textarea aria-label="Description" placeholder="Description (facultatif)" rows={2} value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
          <button type="button" onClick={envoyer} disabled={envoi || fichiers.length === 0} className="btn-primary w-full">
            {envoi ? 'Envoi…' : `Envoyer ${fichiers.length || ''} fichier(s) en même temps`}
          </button>
        </div>
      )}
      {erreur && <p className="mt-2 text-xs text-red-600">{erreur}</p>}
    </div>
  );
}
