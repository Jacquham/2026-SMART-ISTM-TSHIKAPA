import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_ROLE_JURY, aujourdhui, messageMemoire, type Memoire, type MembreJury } from './types';

type Props = { m: Memoire; jury: MembreJury[]; onChange: () => void };

type Ligne = { cle: number; nom: string; role: string };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const depart = (jury: MembreJury[]): Ligne[] =>
  jury.length > 0
    ? jury.map((j, i) => ({ cle: i + 1, nom: j.nom, role: j.role }))
    : [
        { cle: 1, nom: '', role: 'president' },
        { cle: 2, nom: '', role: 'rapporteur' },
        { cle: 3, nom: '', role: 'membre' },
      ];

export default function SoutenanceMemoire({ m, jury, onChange }: Props) {
  const [date, setDate] = useState(m.date_soutenance ?? '');
  const [heure, setHeure] = useState(m.heure ? m.heure.slice(0, 5) : '');
  const [lieu, setLieu] = useState(m.lieu ?? '');
  const [lignes, setLignes] = useState<Ligne[]>(depart(jury));
  const [prochaine, setProchaine] = useState(100);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const majLigne = (cle: number, valeurs: Partial<Ligne>) =>
    setLignes(lignes.map((l) => (l.cle === cle ? { ...l, ...valeurs } : l)));

  const programmer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('programmer_soutenance', {
      p_id: m.id,
      p_date: date,
      p_heure: heure || null,
      p_lieu: lieu,
      p_jury: lignes.map((l) => ({ nom: l.nom.trim(), role: l.role })),
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageMemoire(error.message));
      return;
    }
    setMessage('Soutenance planifiée.');
    onChange();
  };

  return (
    <form onSubmit={programmer} className="space-y-3 rounded-lg border border-slate-200 p-3">
      <p className="text-sm font-semibold text-navy-800">
        {m.statut === 'soutenance_planifiee' ? 'Modifier la soutenance et le jury' : 'Planifier la soutenance'}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Date
          <input type="date" required min={aujourdhui()} value={date} onChange={(ev) => setDate(ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Heure (facultatif)
          <input type="time" value={heure} onChange={(ev) => setHeure(ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      <input aria-label="Lieu" placeholder="Lieu de la soutenance" value={lieu} onChange={(ev) => setLieu(ev.target.value)} className={champ} />

      <p className="text-xs font-semibold text-navy-800">Jury (3 à 7 membres, un président, au moins un rapporteur)</p>
      {lignes.map((l, i) => (
        <div key={l.cle} className="space-y-2 rounded-lg bg-slate-50 p-2">
          <input aria-label={`Nom du membre ${i + 1}`} placeholder="Nom du membre" required value={l.nom} onChange={(ev) => majLigne(l.cle, { nom: ev.target.value })} className={champ} />
          <div className="flex gap-2">
            <select aria-label={`Rôle du membre ${i + 1}`} value={l.role} onChange={(ev) => majLigne(l.cle, { role: ev.target.value })} className={champ}>
              {Object.entries(LIBELLE_ROLE_JURY).map(([cle, texte]) => (
                <option key={cle} value={cle}>
                  {texte}
                </option>
              ))}
            </select>
            {lignes.length > 3 && (
              <button type="button" onClick={() => setLignes(lignes.filter((x) => x.cle !== l.cle))} className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
                Retirer
              </button>
            )}
          </div>
        </div>
      ))}
      {lignes.length < 7 && (
        <button
          type="button"
          onClick={() => {
            setLignes([...lignes, { cle: prochaine, nom: '', role: 'membre' }]);
            setProchaine(prochaine + 1);
          }}
          className="w-full rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700"
        >
          Ajouter un membre
        </button>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Enregistrer la soutenance'}
      </button>
    </form>
  );
    }
