import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_TYPE_CONVENTION, aujourdhui, messageConv, type Partenaire } from './types';

type Props = { partenaires: Partenaire[]; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireConvention({ partenaires, onChange }: Props) {
  const [partenaireId, setPartenaireId] = useState('');
  const [type, setType] = useState('cadre');
  const [titre, setTitre] = useState('');
  const [objet, setObjet] = useState('');
  const [debut, setDebut] = useState(aujourdhui());
  const [fin, setFin] = useState('');
  const [indeterminee, setIndeterminee] = useState(false);
  const [tacite, setTacite] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const actifs = partenaires.filter((p) => p.statut === 'actif');

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!indeterminee && fin === '') {
      setErreur('Indiquez la date de fin, ou cochez « durée indéterminée ».');
      return;
    }
    if (!indeterminee && fin < debut) {
      setErreur('La date de fin ne peut pas précéder la date de début.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_convention', {
      p_partenaire: partenaireId,
      p_type: type,
      p_titre: titre,
      p_objet: objet,
      p_debut: debut,
      p_fin: indeterminee ? null : fin,
      p_tacite: tacite,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageConv(error.message));
      return;
    }
    setMessage(`Convention proposée : ${String(data)}. Elle attend la décision de la Direction générale.`);
    setTitre('');
    setObjet('');
    setFin('');
    setIndeterminee(false);
    setTacite(false);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Proposer une convention</h3>
      <select aria-label="Partenaire" required value={partenaireId} onChange={(ev) => setPartenaireId(ev.target.value)} className={champ}>
        <option value="">Partenaire…</option>
        {actifs.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nom}
          </option>
        ))}
      </select>
      <select aria-label="Type de convention" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
        {Object.entries(LIBELLE_TYPE_CONVENTION).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>
      <input aria-label="Titre" placeholder="Titre de la convention" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <textarea aria-label="Objet" placeholder="Objet de la convention (facultatif)" rows={3} value={objet} onChange={(ev) => setObjet(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Début
          <input type="date" required value={debut} onChange={(ev) => setDebut(ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Fin
          <input type="date" min={debut} disabled={indeterminee} required={!indeterminee} value={fin} onChange={(ev) => setFin(ev.target.value)} className={`${champ} mt-1 disabled:opacity-50`} />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={indeterminee} onChange={(ev) => setIndeterminee(ev.target.checked)} />
        Durée indéterminée
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={tacite} onChange={(ev) => setTacite(ev.target.checked)} />
        Reconduction tacite
      </label>
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Proposer la convention'}
      </button>
    </form>
  );
      }
