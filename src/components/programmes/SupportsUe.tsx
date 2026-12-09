import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_SUPPORT,
  LIBELLE_ACCES_SUPPORT,
  LIBELLE_TYPE_SUPPORT,
  TAILLE_MAX,
  dateFr,
  mimeDe,
  normaliser,
  tailleLisible,
} from './types';
import type { SupportCours, UniteEnseignement } from './types';

type Props = {
  ue: UniteEnseignement;
  // Vrai seulement pour le SGAC.
  estSgac: boolean;
};

const MIMES_AUTORISES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

const champ =
  'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none';

export default function SupportsUe({ ue, estSgac }: Props) {
  const [supports, setSupports] = useState<SupportCours[]>([]);
  const [chargement, setChargement] = useState(true);
  const [formulaire, setFormulaire] = useState(false);
  const [titre, setTitre] = useState('');
  const [type, setType] = useState('cours');
  const [acces, setAcces] = useState<'personnel' | 'ouvert'>('personnel');
  const [fichier, setFichier] = useState<File | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const champFichier = useRef<HTMLInputElement>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('supports_cours')
      .select(COLONNES_SUPPORT)
      .eq('ue_id', ue.id)
      .eq('actif', true)
      .order('ajoute_le', { ascending: false });
    if (!error) setSupports((data ?? []) as SupportCours[]);
    setChargement(false);
  }, [ue.id]);

  useEffect(() => {
    setChargement(true);
    charger();
  }, [charger]);

  const telecharger = async (s: SupportCours) => {
    setErreur(null);
    const { data, error } = await supabase.storage
      .from('supports-cours')
      .createSignedUrl(s.chemin, 60, { download: s.nom_fichier });
    if (error || !data) {
      setErreur('Téléchargement impossible.');
      return;
    }
    window.location.href = data.signedUrl;
  };

  const deposer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);

    if (!titre.trim()) {
      setErreur('Donnez un titre au support.');
      return;
    }
    if (!fichier) {
      setErreur('Choisissez un fichier.');
      return;
    }
    if (fichier.size > TAILLE_MAX) {
      setErreur('Fichier trop volumineux (25 Mo maximum).');
      return;
    }
    const mime = mimeDe(fichier);
    if (!MIMES_AUTORISES.includes(mime)) {
      setErreur('Formats acceptés : PDF, Word, Excel, PowerPoint.');
      return;
    }

    setEnCours(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setEnCours(false);
      setErreur('Session expirée : reconnectez-vous.');
      return;
    }

    const nomSur = normaliser(fichier.name).replace(/[^a-z0-9._-]+/g, '-');
    const chemin = `${ue.programme_id}/${ue.id}/${crypto.randomUUID()}-${nomSur}`;

    const { error: errEnvoi } = await supabase.storage
      .from('supports-cours')
      .upload(chemin, fichier, { contentType: mime, upsert: false });
    if (errEnvoi) {
      setEnCours(false);
      setErreur(errEnvoi.message);
      return;
    }

    const { error: errBase } = await supabase.from('supports_cours').insert({
      ue_id: ue.id,
      titre: titre.trim(),
      type_support: type,
      niveau_acces: acces,
      chemin,
      nom_fichier: fichier.name,
      type_mime: mime,
      taille: fichier.size,
      ajoute_par: auth.user.id,
    });

    setEnCours(false);
    if (errBase) {
      setErreur(errBase.message);
      return;
    }

    setTitre('');
    setType('cours');
    setAcces('personnel');
    setFichier(null);
    if (champFichier.current) champFichier.current.value = '';
    setFormulaire(false);
    await charger();
  };

  const basculerAcces = async (s: SupportCours) => {
    setErreur(null);
    const { error } = await supabase
      .from('supports_cours')
      .update({ niveau_acces: s.niveau_acces === 'ouvert' ? 'personnel' : 'ouvert' })
      .eq('id', s.id);
    if (error) {
      setErreur(error.message);
      return;
    }
    await charger();
  };

  const retirer = async (s: SupportCours) => {
    if (!window.confirm(`Retirer « ${s.titre} » ? Il restera dans le journal d'audit.`)) return;
    setErreur(null);
    const { error } = await supabase.from('supports_cours').update({ actif: false }).eq('id', s.id);
    if (error) {
      setErreur(error.message);
      return;
    }
    await charger();
  };

  if (chargement) return <p className="text-xs text-slate-500">Chargement…</p>;

  return (
    <div className="space-y-2">
      {supports.length === 0 ? (
        <p className="text-xs text-slate-500">Aucun support pour cette UE.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {supports.map((s) => (
            <li key={s.id} className="py-2">
              <p className="text-sm font-medium text-slate-800">{s.titre}</p>
              <p className="text-xs text-slate-500">
                {LIBELLE_TYPE_SUPPORT[s.type_support] ?? s.type_support} ·{' '}
                {LIBELLE_ACCES_SUPPORT[s.niveau_acces]} · {tailleLisible(s.taille)} · {dateFr(s.ajoute_le)}
              </p>
              <div className="mt-1 flex flex-wrap gap-3 text-xs font-medium">
                <button type="button" className="text-navy-700" onClick={() => telecharger(s)}>
                  Télécharger
                </button>
                {estSgac && (
                  <>
                    <button type="button" className="text-navy-700" onClick={() => basculerAcces(s)}>
                      {s.niveau_acces === 'ouvert' ? 'Rendre personnel' : 'Ouvrir aux lecteurs'}
                    </button>
                    <button type="button" className="text-red-600" onClick={() => retirer(s)}>
                      Retirer
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {erreur && !formulaire && <p className="text-sm text-red-600">{erreur}</p>}

      {estSgac && !formulaire && (
        <button
          type="button"
          className="text-sm font-medium text-navy-700"
          onClick={() => {
            setErreur(null);
            setFormulaire(true);
          }}
        >
          + Déposer un support
        </button>
      )}

      {estSgac && formulaire && (
        <form onSubmit={deposer} className="space-y-3 rounded-md bg-slate-50 p-3">
          <label className="block text-sm font-medium text-slate-700">
            Titre
            <input className={champ} value={titre} onChange={(e) => setTitre(e.target.value)} />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-slate-700">
              Type
              <select className={champ} value={type} onChange={(e) => setType(e.target.value)}>
                {Object.entries(LIBELLE_TYPE_SUPPORT).map(([valeur, libelle]) => (
                  <option key={valeur} value={valeur}>
                    {libelle}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Accès
              <select
                className={champ}
                value={acces}
                onChange={(e) => setAcces(e.target.value as 'personnel' | 'ouvert')}
              >
                {Object.entries(LIBELLE_ACCES_SUPPORT).map(([valeur, libelle]) => (
                  <option key={valeur} value={valeur}>
                    {libelle}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Fichier (25 Mo maximum)
            <input
              ref={champFichier}
              type="file"
              accept=".pdf,.doc,.docx,.xlsx,.pptx"
              className="mt-1 block w-full text-sm"
              onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
            />
          </label>

          {erreur && <p className="text-sm text-red-600">{erreur}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={enCours}
              className="flex-1 rounded-md bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {enCours ? 'Envoi…' : 'Déposer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormulaire(false);
                setErreur(null);
              }}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Annuler
            </button>
          </div>
        </form>
      )}
    </div>
  );
      }
