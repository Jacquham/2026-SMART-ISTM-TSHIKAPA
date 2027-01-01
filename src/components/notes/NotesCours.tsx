import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { telechargerCsv } from '../../lib/csv';
import LigneNote from './LigneNote';
import { LIBELLE_RESULTAT, type CoursRef, type LigneNoteCours } from './types';

type Props = { cours: CoursRef; peutSaisir: boolean; estJury: boolean; onFermer: () => void; onNotesChange?: () => void };

export default function NotesCours({ cours, peutSaisir, estJury, onFermer, onNotesChange }: Props) {
  const [lignes, setLignes] = useState<LigneNoteCours[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data, error } = await supabase.rpc('notes_du_cours', { p_cours: cours.id });
    if (error) {
      setErreur(error.message);
      return;
    }
    setLignes((data as LigneNoteCours[] | null) ?? []);
  }, [cours.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const aValider = lignes.filter((l) => l.statut === 'saisie').length;
  const nbValides = lignes.filter((l) => l.resultat === 'valide').length;
  const nbNonValides = lignes.filter((l) => l.resultat === 'non_valide').length;
  const nbNonSaisies = lignes.filter((l) => l.resultat === 'non_saisie').length;

  const valider = async () => {
    if (!window.confirm(`Valider définitivement les ${aValider} note(s) saisie(s) de ce cours ?`)) return;
    setErreur(null);
    setMessage(null);
    const { data, error } = await supabase.rpc('valider_notes_cours', { p_cours: cours.id });
    if (error) {
      setErreur(error.message);
      return;
    }
    setMessage(`${String(data)} note(s) validée(s).`);
    await charger();
    onNotesChange?.();
  };

  const exporter = () => {
    telechargerCsv(
      `notes-${cours.code}.csv`,
      ['Matricule', 'Nom', 'Prénom', 'Note /20', 'Statut de la note', 'Résultat'],
      lignes.map((l) => [
        l.matricule,
        l.nom,
        l.prenom,
        l.note ?? '',
        l.statut === 'validee' ? 'Validée' : l.statut === 'saisie' ? 'Provisoire' : 'Non saisie',
        LIBELLE_RESULTAT[l.resultat],
      ]),
    );
  };

  return (
    <section className="space-y-3">
      <div className="card border-l-4 border-l-gold-500 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-navy-700">{cours.code}</p>
            <h2 className="text-lg font-bold text-navy-800">{cours.intitule}</h2>
            <p className="text-xs text-slate-500">
              {cours.promotion} · {cours.semestre} · {cours.annee_academique} · seuil {cours.seuil_validation} / 20
            </p>
          </div>
          <button type="button" onClick={onFermer} className="btn-secondary shrink-0">
            Fermer
          </button>
        </div>
        <p className="mt-3 flex flex-wrap gap-2">
          <span className="badge-ok">{nbValides} validé(s)</span>
          <span className="badge-alerte">{nbNonValides} non validé(s)</span>
          <span className="badge-attente">{nbNonSaisies} non saisie(s)</span>
        </p>
        <div className="mt-3 flex gap-2">
          {estJury && aValider > 0 && (
            <button type="button" onClick={valider} className="btn-gold flex-1">
              Valider les notes ({aValider})
            </button>
          )}
          <button type="button" onClick={exporter} disabled={lignes.length === 0} className="btn-secondary flex-1">
            Exporter Excel
          </button>
        </div>
      </div>

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
      {message && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}

      <ul className="space-y-2">
        {lignes.length === 0 && !erreur && (
          <li className="text-sm text-slate-500">
            Aucun étudiant ne correspond à ce cours (même section, promotion et année académique).
          </li>
        )}
        {lignes.map((l) => (
          <LigneNote key={`${l.etudiant_id}-${l.statut}-${l.note ?? ''}`} ligne={l} coursId={cours.id} peutSaisir={peutSaisir} estJury={estJury} onChange={async () => {
              await charger();
              onNotesChange?.();
            }} />
        ))}
      </ul>
    </section>
  );
                                  }
