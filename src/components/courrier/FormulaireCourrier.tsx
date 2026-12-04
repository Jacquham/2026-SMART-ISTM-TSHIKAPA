import { useState, type ChangeEvent, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { televerserFichiers } from '../../lib/televerser';
import { LIBELLE_PRIORITE, LIBELLE_SERVICE } from './types';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireCourrier({ onChange }: Props) {
  const { session } = useAuth();
  const [sens, setSens] = useState('entrant');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [correspondant, setCorrespondant] = useState('');
  const [objet, setObjet] = useState('');
  const [reference, setReference] = useState('');
  const [service, setService] = useState('sgac');
  const [priorite, setPriorite] = useState('normale');
  const [echeance, setEcheance] = useState('');
  const [fichiers, setFichiers] = useState<File[]>([]);
  const [description, setDescription] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const choisir = (ev: ChangeEvent<HTMLInputElement>) => setFichiers(Array.from(ev.target.files ?? []));

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase.rpc('enregistrer_courrier', {
      p_sens: sens,
      p_date: date,
      p_correspondant: correspondant,
      p_objet: objet,
      p_reference: reference,
      p_service: service,
      p_priorite: priorite,
      p_echeance: echeance || null,
    });
    if (error || !data) {
      setEnvoi(false);
      setErreur(error ? error.message : 'Enregistrement impossible.');
      return;
    }
    const cree = data as { id: string; numero: string };
    let resultat = `Courrier enregistré : ${cree.numero}`;
    if (fichiers.length > 0) {
      const echec = await televerserFichiers({
        bucket: 'pieces-courrier',
        table: 'courrier_pieces',
        colonne: 'courrier_id',
        id: cree.id,
        fichiers,
        description,
        userId: session?.user.id,
      });
      if (echec) resultat = `${resultat}. Pièces : ${echec}`;
    }
    setEnvoi(false);
    setMessage(resultat);
    setCorrespondant('');
    setObjet('');
    setReference('');
    setEcheance('');
    setFichiers([]);
    setDescription('');
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Enregistrer un courrier</h2>
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Sens" value={sens} onChange={(ev) => setSens(ev.target.value)} className={champ}>
          <option value="entrant">Entrant</option>
          <option value="sortant">Sortant</option>
        </select>
        <input aria-label="Date" type="date" required value={date} onChange={(ev) => setDate(ev.target.value)} className={champ} />
      </div>
      <input
        aria-label="Correspondant"
        placeholder={sens === 'entrant' ? 'Expéditeur' : 'Destinataire'}
        required
        value={correspondant}
        onChange={(ev) => setCorrespondant(ev.target.value)}
        className={champ}
      />
      <input aria-label="Objet" placeholder="Objet" required value={objet} onChange={(ev) => setObjet(ev.target.value)} className={champ} />
      <input aria-label="Référence externe" placeholder="Référence du courrier (facultatif)" value={reference} onChange={(ev) => setReference(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Service concerné" value={service} onChange={(ev) => setService(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_SERVICE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="Priorité" value={priorite} onChange={(ev) => setPriorite(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_PRIORITE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-navy-800">Échéance de traitement (facultatif)</label>
        <input type="date" value={echeance} onChange={(ev) => setEcheance(ev.target.value)} className={champ} />
      </div>
      <div className="rounded-lg border border-dashed border-navy-300 p-3">
        <label className="btn-secondary cursor-pointer">
          Joindre un scan ou des photos
          <input type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={choisir} />
        </label>
        {fichiers.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            {fichiers.map((f) => (
              <li key={`${f.name}-${f.size}`}>{f.name}</li>
            ))}
          </ul>
        )}
        <textarea aria-label="Description des pièces" placeholder="Description des pièces (facultatif)" rows={2} value={description} onChange={(ev) => setDescription(ev.target.value)} className={`${champ} mt-2`} />
        <p className="mt-1 text-xs text-slate-500">10 Mo maximum par fichier. Tous les fichiers sont envoyés en même temps.</p>
      </div>
      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
      {message && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="btn-primary w-full py-3">
        {envoi ? 'Enregistrement…' : 'Enregistrer le courrier'}
      </button>
    </form>
  );
    }
