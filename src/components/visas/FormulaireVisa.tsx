import { useState, type ChangeEvent, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  LIBELLE_TYPE_VISA,
  LIBELLE_URGENCE,
  MAX_PIECES,
  TAILLE_MAX,
  aujourdhui,
  messageVisa,
  mimeDe,
} from './types';

type Props = { onChange: () => void };

const BUCKET = 'visas';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireVisa({ onChange }: Props) {
  const [objet, setObjet] = useState('');
  const [type, setType] = useState('note');
  const [urgence, setUrgence] = useState('normale');
  const [dateLimite, setDateLimite] = useState('');
  const [description, setDescription] = useState('');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [cle, setCle] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const choisir = (ev: ChangeEvent<HTMLInputElement>) => setFichiers(Array.from(ev.target.files ?? []));

  const reinitialiser = () => {
    setObjet('');
    setType('note');
    setUrgence('normale');
    setDateLimite('');
    setDescription('');
    setFichiers([]);
    setCle((k) => k + 1);
  };

  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (fichiers.length === 0) {
      setErreur('Joignez au moins un fichier : le document à viser.');
      return;
    }
    if (fichiers.length > MAX_PIECES) {
      setErreur(`Maximum ${MAX_PIECES} fichiers par demande.`);
      return;
    }
    if (fichiers.some((f) => f.size > TAILLE_MAX)) {
      setErreur('Un fichier dépasse 10 Mo.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_visa', {
      p_objet: objet,
      p_type: type,
      p_description: description,
      p_urgence: urgence,
      p_date_limite: dateLimite || null,
    });
    if (error || !data) {
      setEnvoi(false);
      setErreur(messageVisa(error ? error.message : ''));
      return;
    }
    const { id, reference } = data as { id: string; reference: string };
    let ko = 0;
    for (let i = 0; i < fichiers.length; i += 1) {
      const f = fichiers[i];
      const sur = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const chemin = `${id}/${Date.now()}-${i}-${sur}`;
      const { error: errUp } = await supabase.storage.from(BUCKET).upload(chemin, f, { contentType: mimeDe(f) });
      if (errUp) {
        ko += 1;
        continue;
      }
      const { error: errP } = await supabase.rpc('enregistrer_piece_visa', {
        p_visa: id,
        p_chemin: chemin,
        p_nom: f.name,
        p_mime: mimeDe(f),
        p_taille: f.size,
      });
      if (errP) ko += 1;
    }
    if (ko > 0) {
      setEnvoi(false);
      setErreur(
        `La demande ${reference} est enregistrée en brouillon, mais ${ko} fichier(s) n'ont pas été envoyés. Ouvrez-la dans la liste pour ajouter les fichiers, puis soumettez-la.`,
      );
      reinitialiser();
      onChange();
      return;
    }
    const { error: errS } = await supabase.rpc('soumettre_visa', { p_id: id, p_note: null });
    setEnvoi(false);
    if (errS) {
      setErreur(`La demande ${reference} est enregistrée en brouillon : ${messageVisa(errS.message)} Ouvrez-la pour la soumettre.`);
      reinitialiser();
      onChange();
      return;
    }
    setMessage(`Demande soumise à la Direction générale : ${reference}`);
    reinitialiser();
    onChange();
  };

  return (
    <form onSubmit={envoyer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Demander un visa</h3>
      <input aria-label="Objet" placeholder="Objet de la demande" required value={objet} onChange={(ev) => setObjet(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Type de document" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_VISA).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <select aria-label="Urgence" value={urgence} onChange={(ev) => setUrgence(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_URGENCE).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <label className="block text-xs text-slate-600">
        Date limite souhaitée (facultatif)
        <input type="date" min={aujourdhui()} value={dateLimite} onChange={(ev) => setDateLimite(ev.target.value)} className={`${champ} mt-1`} />
      </label>
      <textarea aria-label="Description" placeholder="Contexte, points d'attention (facultatif)" rows={3} value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
      <div className="space-y-1">
        <input
          key={cle}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.doc,.docx,.xlsx"
          onChange={choisir}
          className="block w-full text-sm text-slate-700"
        />
        <p className="text-xs text-slate-500">
          De 1 à {MAX_PIECES} fichiers (PDF, Word, Excel ou image), 10 Mo maximum chacun.
          {fichiers.length > 0 ? ` ${fichiers.length} choisi(s).` : ''}
        </p>
      </div>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Envoi en cours…' : 'Soumettre la demande'}
      </button>
    </form>
  );
  }
