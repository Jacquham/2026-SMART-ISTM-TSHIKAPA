import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_PORTEE, LIBELLE_TYPE_EVT, aujourdhui, type Evenement } from './types';

type Props = { onChange: () => void; existant?: Evenement; onTermine?: () => void };

type Etat = {
  titre: string;
  type_evt: string;
  date_debut: string;
  date_fin: string;
  heure_debut: string;
  lieu: string;
  description: string;
  portee: string;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const depart = (e?: Evenement): Etat => ({
  titre: e?.titre ?? '',
  type_evt: e?.type_evt ?? 'evenement',
  date_debut: e?.date_debut ?? aujourdhui(),
  date_fin: e?.date_fin ?? aujourdhui(),
  heure_debut: e?.heure_debut ? e.heure_debut.slice(0, 5) : '',
  lieu: e?.lieu ?? '',
  description: e?.description ?? '',
  portee: e?.portee ?? 'personnel',
});

export default function FormulaireEvenement({ onChange, existant, onTermine }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState<Etat>(depart(existant));
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof Etat, valeur: string) => {
    const n = { ...v, [cle]: valeur };
    if (cle === 'date_debut' && n.date_fin < valeur) n.date_fin = valeur;
    setV(n);
  };

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (v.date_fin < v.date_debut) {
      setErreur('La date de fin ne peut pas précéder la date de début.');
      return;
    }
    const valeurs = {
      titre: v.titre.trim(),
      type_evt: v.type_evt,
      date_debut: v.date_debut,
      date_fin: v.date_fin,
      heure_debut: v.heure_debut || null,
      lieu: v.lieu.trim() || null,
      description: v.description.trim() || null,
      portee: v.portee,
    };
    setEnvoi(true);
    if (existant) {
      const { error } = await supabase.from('calendrier_evenements').update(valeurs).eq('id', existant.id);
      setEnvoi(false);
      if (error) {
        setErreur('Modification refusée : réservée à la Direction générale et aux secrétariats généraux.');
        return;
      }
      onChange();
      onTermine?.();
      return;
    }
    const { error } = await supabase
      .from('calendrier_evenements')
      .insert({ ...valeurs, statut: 'actif', cree_par: session?.user.id });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : réservé à la Direction générale et aux secrétariats généraux.');
      return;
    }
    setMessage(`Événement ajouté : ${v.titre.trim()}`);
    setV(depart());
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">{existant ? "Modifier l'événement" : 'Nouvel événement du calendrier'}</h3>
      <input aria-label="Titre" placeholder="Titre" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Type" value={v.type_evt} onChange={(ev) => maj('type_evt', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_EVT).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="Visible par" value={v.portee} onChange={(ev) => maj('portee', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_PORTEE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Début
          <input type="date" required value={v.date_debut} onChange={(ev) => maj('date_debut', ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Fin
          <input type="date" required min={v.date_debut} value={v.date_fin} onChange={(ev) => maj('date_fin', ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Heure (facultatif)
          <input type="time" value={v.heure_debut} onChange={(ev) => maj('heure_debut', ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Lieu (facultatif)
          <input value={v.lieu} onChange={(ev) => maj('lieu', ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      <textarea aria-label="Description" placeholder="Description (facultatif)" rows={3} value={v.description} onChange={(ev) => maj('description', ev.target.value)} className={champ} />
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={envoi} className="flex-1 rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
          {envoi ? 'Enregistrement…' : existant ? 'Enregistrer les modifications' : "Ajouter l'événement"}
        </button>
        {existant && onTermine && (
          <button type="button" onClick={onTermine} className="rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-700">
            Annuler
          </button>
        )}
      </div>
    </form>
  );
  }
