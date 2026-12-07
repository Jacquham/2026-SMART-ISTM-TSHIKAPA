import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_AUDIENCE, LIBELLE_TYPE_COM, aujourdhui, type Communication } from './types';

type Props = {
  onChange: () => void;
  // Si une communication est fournie, le formulaire la modifie au lieu d'en créer une.
  existante?: Communication;
  onTermine?: () => void;
};

type Etat = {
  type_com: string;
  titre: string;
  contenu: string;
  audience: string;
  date_evenement: string;
  heure: string;
  lieu: string;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const depart = (c?: Communication): Etat => ({
  type_com: c?.type_com ?? 'annonce',
  titre: c?.titre ?? '',
  contenu: c?.contenu ?? '',
  audience: c?.audience ?? 'personnel',
  date_evenement: c?.date_evenement ?? '',
  heure: c?.heure ? c.heure.slice(0, 5) : '',
  lieu: c?.lieu ?? '',
});

export default function FormulaireCommunication({ onChange, existante, onTermine }: Props) {
  const { session } = useAuth();
  const [v, setV] = useState<Etat>(depart(existante));
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const maj = (cle: keyof Etat, valeur: string) => setV({ ...v, [cle]: valeur });
  const evenement = v.type_com === 'evenement';

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (v.titre.trim() === '' || v.contenu.trim() === '') {
      setErreur('Le titre et le contenu sont obligatoires.');
      return;
    }
    if (evenement && v.date_evenement === '') {
      setErreur("Indiquez la date de l'événement.");
      return;
    }
    const valeurs = {
      type_com: v.type_com,
      titre: v.titre.trim(),
      contenu: v.contenu.trim(),
      audience: v.audience,
      date_evenement: evenement ? v.date_evenement || null : null,
      heure: evenement ? v.heure || null : null,
      lieu: evenement ? v.lieu.trim() || null : null,
    };
    setEnvoi(true);
    if (existante) {
      const { error } = await supabase.from('communications').update(valeurs).eq('id', existante.id);
      setEnvoi(false);
      if (error) {
        setErreur('Modification refusée : seule la cellule communication peut corriger un brouillon ou une communication refusée.');
        return;
      }
      setMessage('Modifications enregistrées.');
      onChange();
      onTermine?.();
      return;
    }
    const { data, error } = await supabase
      .from('communications')
      .insert({ ...valeurs, statut: 'brouillon', cree_par: session?.user.id })
      .select('reference')
      .single();
    setEnvoi(false);
    if (error || !data) {
      setErreur('Enregistrement refusé : réservé à la cellule communication.');
      return;
    }
    setMessage(`Brouillon enregistré : ${String(data.reference)}. Ouvrez-le pour le soumettre à la validation.`);
    setV(depart());
    onChange();
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">
        {existante ? 'Modifier la communication' : 'Rédiger une communication'}
      </h2>
      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Type" value={v.type_com} onChange={(ev) => maj('type_com', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_COM).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select aria-label="Destinataires" value={v.audience} onChange={(ev) => maj('audience', ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_AUDIENCE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <input aria-label="Titre" placeholder="Titre" required value={v.titre} onChange={(ev) => maj('titre', ev.target.value)} className={champ} />
      <textarea aria-label="Contenu" placeholder="Contenu" required rows={6} value={v.contenu} onChange={(ev) => maj('contenu', ev.target.value)} className={champ} />

      {evenement && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-3">
          <p className="text-sm font-semibold text-navy-800">Détails de l'événement</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-600">
              Date
              <input
                type="date"
                required
                min={existante ? undefined : aujourdhui()}
                value={v.date_evenement}
                onChange={(ev) => maj('date_evenement', ev.target.value)}
                className={`${champ} mt-1`}
              />
            </label>
            <label className="text-xs text-slate-600">
              Heure (facultatif)
              <input type="time" value={v.heure} onChange={(ev) => maj('heure', ev.target.value)} className={`${champ} mt-1`} />
            </label>
          </div>
          <input aria-label="Lieu" placeholder="Lieu" value={v.lieu} onChange={(ev) => maj('lieu', ev.target.value)} className={champ} />
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={envoi} className="flex-1 rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
          {envoi ? 'Enregistrement…' : existante ? 'Enregistrer les modifications' : 'Enregistrer le brouillon'}
        </button>
        {existante && onTermine && (
          <button type="button" onClick={onTermine} className="rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-700">
            Annuler
          </button>
        )}
      </div>
    </form>
  );
        }
