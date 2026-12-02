import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_TFC, type StatutTfc, type Tfc } from './types';

type Props = { t: Tfc; peutGerer: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const classes = { sujet_propose: 'badge-attente', en_cours: 'badge-attente', depose: 'badge-attente', soutenu: 'badge-ok' };

export default function LigneTfc({ t, peutGerer, onChange }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [date, setDate] = useState(t.date_soutenance ?? '');
  const [jury, setJury] = useState(t.jury ?? '');
  const [erreur, setErreur] = useState<string | null>(null);

  const changerStatut = async (statut: StatutTfc) => {
    setErreur(null);
    const { error } = await supabase.from('travaux_fin_cycle').update({ statut }).eq('id', t.id);
    if (error) {
      setErreur('Modification refusée.');
      return;
    }
    onChange();
  };

  const enregistrerSoutenance = async () => {
    setErreur(null);
    const { error } = await supabase
      .from('travaux_fin_cycle')
      .update({ date_soutenance: date || null, jury: jury.trim() || null })
      .eq('id', t.id);
    if (error) {
      setErreur('Modification refusée.');
      return;
    }
    setOuvert(false);
    onChange();
  };

  return (
    <li className="card border-l-4 border-l-gold-500 p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-xs text-navy-700">{t.reference}</p>
        <span className={classes[t.statut]}>{LIBELLE_TFC[t.statut]}</span>
      </div>
      <p className="mt-1 font-semibold text-navy-800">{t.sujet}</p>
      <p className="text-sm text-slate-600">
        {t.etudiant_nom} ({t.matricule}) · {t.annee_academique}
      </p>
      <p className="text-xs text-slate-500">Encadreur : {t.encadreur_nom ?? 'non désigné'}</p>
      {(t.date_soutenance || t.jury) && (
        <p className="text-xs text-slate-500">
          Soutenance : {t.date_soutenance ? new Date(t.date_soutenance).toLocaleDateString('fr-FR') : 'date à fixer'}
          {t.jury ? ` · Jury : ${t.jury}` : ''}
        </p>
      )}

      {peutGerer && (
        <div className="mt-2 space-y-2">
          <div className="flex gap-2">
            <select aria-label="Statut" value={t.statut} onChange={(ev) => changerStatut(ev.target.value as StatutTfc)} className="rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-sm">
              <option value="sujet_propose">Sujet proposé</option>
              <option value="en_cours">En cours</option>
              <option value="depose">Déposé</option>
              <option value="soutenu">Soutenu</option>
            </select>
            <button type="button" onClick={() => setOuvert(!ouvert)} className="btn-secondary">
              Soutenance
            </button>
          </div>
          {ouvert && (
            <div className="space-y-2">
              <input aria-label="Date de soutenance" type="date" value={date} onChange={(ev) => setDate(ev.target.value)} className={champ} />
              <input aria-label="Jury" placeholder="Membres du jury" value={jury} onChange={(ev) => setJury(ev.target.value)} className={champ} />
              <button type="button" onClick={enregistrerSoutenance} className="btn-primary w-full">
                Enregistrer la soutenance
              </button>
            </div>
          )}
        </div>
      )}
      {erreur && <p className="mt-2 text-xs text-red-600">{erreur}</p>}
    </li>
  );
}
