import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { telechargerCsv } from '../../lib/csv';
import { LIBELLE_DECISION, type DecisionComite } from './types';

type Props = { decisions: DecisionComite[]; peutGerer: boolean; onChange: () => void };

const classes = { a_faire: 'badge-attente', en_cours: 'badge-attente', executee: 'badge-ok' };

export default function ListeDecisions({ decisions, peutGerer, onChange }: Props) {
  const [filtre, setFiltre] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const enRetard = (d: DecisionComite) => d.statut !== 'executee' && d.echeance !== null && d.echeance < aujourdhui;
  const affichees = decisions.filter((d) => {
    if (filtre === 'retard') return enRetard(d);
    return !filtre || d.statut === filtre;
  });

  const changer = async (id: string, statut: string) => {
    setErreur(null);
    const { error } = await supabase.rpc('changer_statut_decision', { p_id: id, p_statut: statut });
    if (error) {
      setErreur(error.message);
      return;
    }
    onChange();
  };

  const exporter = () => {
    telechargerCsv(
      'decisions-comite-de-gestion.csv',
      ['Référence', 'Date', 'Objet', 'Responsable', 'Échéance', 'Statut', 'En retard'],
      affichees.map((d) => [
        d.reference,
        d.date_decision,
        d.objet,
        d.responsable,
        d.echeance ?? '',
        LIBELLE_DECISION[d.statut],
        enRetard(d) ? 'Oui' : 'Non',
      ]),
    );
  };

  return (
    <section className="space-y-3">
      <div className="flex gap-2">
        <select
          aria-label="Filtrer les décisions"
          value={filtre}
          onChange={(ev) => setFiltre(ev.target.value)}
          className="w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900"
        >
          <option value="">Toutes les décisions</option>
          <option value="a_faire">À faire</option>
          <option value="en_cours">En cours</option>
          <option value="executee">Exécutées</option>
          <option value="retard">En retard</option>
        </select>
        <button type="button" onClick={exporter} disabled={affichees.length === 0} className="btn-gold shrink-0">
          Excel
        </button>
      </div>

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}

      <ul className="space-y-3">
        {affichees.length === 0 && <li className="text-sm text-slate-500">Aucune décision.</li>}
        {affichees.map((d) => (
          <li key={d.id} className={`card border-l-4 p-3 ${enRetard(d) ? 'border-l-red-600' : 'border-l-navy-700'}`}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-xs text-navy-700">{d.reference}</p>
              <span className="flex gap-1">
                {enRetard(d) && <span className="badge-alerte">En retard</span>}
                <span className={classes[d.statut]}>{LIBELLE_DECISION[d.statut]}</span>
              </span>
            </div>
            <p className="mt-1 font-semibold text-navy-800">{d.objet}</p>
            {d.description && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{d.description}</p>}
            <p className="mt-2 text-xs text-slate-500">
              Responsable : {d.responsable} · Décision du {new Date(d.date_decision).toLocaleDateString('fr-FR')}
              {d.echeance ? ` · Échéance : ${new Date(d.echeance).toLocaleDateString('fr-FR')}` : ''}
            </p>
            {peutGerer && (
              <select
                aria-label="Statut de la décision"
                value={d.statut}
                onChange={(ev) => changer(d.id, ev.target.value)}
                className="mt-2 rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-sm"
              >
                <option value="a_faire">À faire</option>
                <option value="en_cours">En cours</option>
                <option value="executee">Exécutée</option>
              </select>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
        }
