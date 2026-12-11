import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_CIBLE, MODELES_CRITERES, aujourdhui, messageQualite, plusJours, type CibleCampagne } from './types';

type Props = { onChange: () => void };

type Critere = { cle: number; texte: string };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireCampagne({ onChange }: Props) {
  const [titre, setTitre] = useState('');
  const [cible, setCible] = useState<CibleCampagne>('enseignement');
  const [debut, setDebut] = useState(aujourdhui());
  const [fin, setFin] = useState(plusJours(aujourdhui(), 30));
  const [criteres, setCriteres] = useState<Critere[]>([{ cle: 1, texte: '' }]);
  const [prochaine, setProchaine] = useState(2);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const majCritere = (cle: number, texte: string) =>
    setCriteres(criteres.map((c) => (c.cle === cle ? { ...c, texte } : c)));

  const modele = () => {
    setCriteres(MODELES_CRITERES[cible].map((texte, i) => ({ cle: 1000 + i, texte })));
    setProchaine(2000);
  };

  const changerDebut = (v: string) => {
    setDebut(v);
    if (fin < v) setFin(v);
  };

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const textes = criteres.map((c) => c.texte.trim()).filter((t) => t !== '');
    if (textes.length < 1 || textes.length > 10) {
      setErreur('Indiquez entre 1 et 10 critères.');
      return;
    }
    if (textes.some((t) => t.length > 120)) {
      setErreur('Chaque critère doit contenir au plus 120 caractères.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_campagne', {
      p_titre: titre,
      p_cible: cible,
      p_criteres: textes,
      p_debut: debut,
      p_fin: fin,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageQualite(error.message));
      return;
    }
    setMessage(`Campagne créée : ${String(data)}. Ouvrez-la pour saisir les fiches.`);
    setTitre('');
    setCriteres([{ cle: prochaine, texte: '' }]);
    setProchaine(prochaine + 1);
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Nouvelle campagne d'évaluation</h3>
      <input aria-label="Titre" placeholder="Titre (ex. Évaluation des enseignements, semestre 1)" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <select aria-label="Cible" value={cible} onChange={(ev) => setCible(ev.target.value as CibleCampagne)} className={champ}>
        {Object.entries(LIBELLE_CIBLE).map(([cle, texte]) => (
          <option key={cle} value={cle}>
            {texte}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Début
          <input type="date" required value={debut} onChange={(ev) => changerDebut(ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Fin
          <input type="date" required min={debut} value={fin} onChange={(ev) => setFin(ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-navy-800">Critères (de 1 à 10, notés de 1 à 5)</p>
        <button type="button" onClick={modele} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
          Utiliser les critères types
        </button>
        {criteres.map((c, i) => (
          <div key={c.cle} className="flex gap-2">
            <input aria-label={`Critère ${i + 1}`} placeholder={`Critère ${i + 1}`} value={c.texte} onChange={(ev) => majCritere(c.cle, ev.target.value)} className={champ} />
            {criteres.length > 1 && (
              <button type="button" onClick={() => setCriteres(criteres.filter((x) => x.cle !== c.cle))} className="shrink-0 rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
                Retirer
              </button>
            )}
          </div>
        ))}
        {criteres.length < 10 && (
          <button
            type="button"
            onClick={() => {
              setCriteres([...criteres, { cle: prochaine, texte: '' }]);
              setProchaine(prochaine + 1);
            }}
            className="w-full rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700"
          >
            Ajouter un critère
          </button>
        )}
      </div>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Créer la campagne'}
      </button>
    </form>
  );
        }
