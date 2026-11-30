import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireDecision({ onChange }: Props) {
  const [objet, setObjet] = useState('');
  const [description, setDescription] = useState('');
  const [responsable, setResponsable] = useState('');
  const [echeance, setEcheance] = useState('');
  const [dateDecision, setDateDecision] = useState(new Date().toISOString().slice(0, 10));
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_decision_comite', {
      p_objet: objet,
      p_description: description,
      p_responsable: responsable,
      p_echeance: echeance || null,
      p_date: dateDecision,
    });
    setEnvoi(false);
    if (error) {
      setErreur(error.message);
      return;
    }
    setMessage(`Décision enregistrée : ${String(data)}`);
    setObjet('');
    setDescription('');
    setResponsable('');
    setEcheance('');
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Enregistrer une décision du comité de gestion</h2>
      <input aria-label="Objet" placeholder="Objet de la décision" required value={objet} onChange={(ev) => setObjet(ev.target.value)} className={champ} />
      <textarea aria-label="Description" placeholder="Description (facultatif)" rows={3} value={description} onChange={(ev) => setDescription(ev.target.value)} className={champ} />
      <input aria-label="Responsable" placeholder="Responsable de l'exécution" required value={responsable} onChange={(ev) => setResponsable(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-navy-800">Date de la décision</label>
          <input type="date" required value={dateDecision} onChange={(ev) => setDateDecision(ev.target.value)} className={champ} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-navy-800">Échéance</label>
          <input type="date" value={echeance} onChange={(ev) => setEcheance(ev.target.value)} className={champ} />
        </div>
      </div>
      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
      {message && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="btn-primary w-full py-3">
        {envoi ? 'Enregistrement…' : 'Enregistrer la décision'}
      </button>
    </form>
  );
}
