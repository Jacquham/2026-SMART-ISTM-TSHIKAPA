import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { MAX_PIECES, TAILLE_MAX, dateHeureFr, messageVisa, mimeDe, tailleLisible, type PieceVisa, type Visa } from './types';

type Props = { v: Visa; moi: string; onChange: () => void };

const BUCKET = 'visas';

export default function PiecesVisa({ v, moi, onChange }: Props) {
  const [pieces, setPieces] = useState<PieceVisa[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const peutAjouter = v.demandeur_id === moi && (v.statut === 'brouillon' || v.statut === 'a_completer');

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('visa_pieces')
      .select('id, chemin, nom_fichier, taille, ajoute_le')
      .eq('visa_id', v.id)
      .order('ajoute_le', { ascending: false });
    setPieces((data ?? []) as PieceVisa[]);
  }, [v.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyer = async (ev: ChangeEvent<HTMLInputElement>) => {
    const fichiers = Array.from(ev.target.files ?? []);
    ev.target.value = '';
    if (fichiers.length === 0) return;
    setErreur(null);
    setMessage(null);
    if (pieces.length + fichiers.length > MAX_PIECES) {
      setErreur(`Maximum ${MAX_PIECES} pièces par demande.`);
      return;
    }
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
      const chemin = `${v.id}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
      if (errUp) {
        ko += 1;
        continue;
      }
      const { error: errP } = await supabase.rpc('enregistrer_piece_visa', {
        p_visa: v.id,
        p_chemin: chemin,
        p_nom: f.name,
        p_mime: mimeDe(f),
        p_taille: f.size,
      });
      if (errP) {
        setErreur(messageVisa(errP.message));
        ko += 1;
      } else {
        ok += 1;
      }
    }
    setEnvoi(false);
    if (ok > 0) {
      setMessage(`${ok} fichier(s) ajouté(s).`);
      void charger();
      onChange();
    }
    if (ko > 0 && ok === 0) setErreur((e) => e ?? 'Fichier refusé : 10 Mo maximum, formats PDF, Word, Excel ou image.');
  };

  const ouvrir = async (p: PieceVisa, telecharger: boolean) => {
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
      <p className="text-sm font-semibold text-navy-800">Pièces à viser ({pieces.length})</p>
      {peutAjouter && (
        <div className="space-y-1 rounded-lg border border-slate-200 p-3">
          <p className="text-xs text-slate-600">Ajouter des fichiers à cette demande :</p>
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
            <p className="text-xs text-slate-500">{[tailleLisible(p.taille), dateHeureFr(p.ajoute_le)].filter(Boolean).join(' · ')}</p>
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
