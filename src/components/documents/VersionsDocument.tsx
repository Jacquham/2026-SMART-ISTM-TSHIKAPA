import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_VERSION,
  TAILLE_MAX,
  dateHeureFr,
  messageDoc,
  mimeDe,
  tailleLisible,
  type Doc,
  type VersionDoc,
} from './types';

type Props = { d: Doc; peutAjouter: boolean; onChange: () => void };

const BUCKET = 'documents';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function VersionsDocument({ d, peutAjouter, onChange }: Props) {
  const [versions, setVersions] = useState<VersionDoc[]>([]);
  const [commentaire, setCommentaire] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('doc_versions')
      .select(COLONNES_VERSION)
      .eq('document_id', d.id)
      .order('numero', { ascending: false });
    setVersions((data ?? []) as VersionDoc[]);
  }, [d.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyer = async (ev: ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    setErreur(null);
    setMessage(null);
    if (f.size > TAILLE_MAX) {
      setErreur('Fichier trop lourd : 25 Mo maximum.');
      return;
    }
    setEnvoi(true);
    const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const chemin = `${d.id}/${Date.now()}-${sur}`;
    const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
    if (errUp) {
      setEnvoi(false);
      setErreur('Envoi refusé : formats PDF, Word, Excel, PowerPoint ou image, 25 Mo maximum.');
      return;
    }
    const { data, error } = await supabase.rpc('enregistrer_version', {
      p_document: d.id,
      p_chemin: chemin,
      p_nom: f.name,
      p_mime: mimeDe(f),
      p_taille: f.size,
      p_commentaire: commentaire,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageDoc(error.message));
      return;
    }
    setMessage(`Version ${String(data)} ajoutée.`);
    setCommentaire('');
    void charger();
    onChange();
  };

  const ouvrir = async (v: VersionDoc, telecharger: boolean) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(v.chemin, 60, telecharger ? { download: v.nom_fichier } : undefined);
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

  const detruit = d.statut === 'detruit';

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-navy-800">Fichiers et versions</p>

      {peutAjouter && (
        <div className="space-y-2 rounded-lg border border-slate-200 p-3">
          <p className="text-xs text-slate-600">Ajouter une nouvelle version du document :</p>
          <input aria-label="Commentaire de la version" placeholder="Commentaire (ex. version corrigée)" value={commentaire} onChange={(ev) => setCommentaire(ev.target.value)} className={champ} />
          <input
            type="file"
            disabled={envoi}
            accept="application/pdf,.pdf,.doc,.docx,.xlsx,.pptx,image/jpeg,image/png,image/webp"
            onChange={(ev) => void envoyer(ev)}
            className="block w-full text-sm text-slate-700"
          />
          {envoi && <p className="text-xs text-slate-500">Envoi en cours…</p>}
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      {detruit && <p className="text-xs text-red-700">Document détruit : ses fichiers ne sont plus accessibles.</p>}

      {versions.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun fichier.</p>
      ) : (
        versions.map((v, i) => (
          <div key={v.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-navy-800">Version {v.numero}</p>
              {i === 0 && <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">Actuelle</span>}
            </div>
            <p className="truncate text-sm text-slate-800">{v.nom_fichier}</p>
            <p className="text-xs text-slate-500">
              {[v.commentaire, tailleLisible(v.taille), dateHeureFr(v.ajoute_le)].filter(Boolean).join(' · ')}
            </p>
            {!detruit && (
              <div className="flex gap-2">
                <button type="button" onClick={() => void ouvrir(v, false)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                  Ouvrir
                </button>
                <button type="button" onClick={() => void ouvrir(v, true)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  Télécharger
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
                         }
