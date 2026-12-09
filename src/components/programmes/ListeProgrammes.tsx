import { useMemo, useState } from 'react';
import {
  LIBELLE_GRADE,
  LIBELLE_STATUT_PROGRAMME,
  normaliser,
} from './types';
import type { Programme, SectionCourte, StatutProgramme } from './types';

type Props = {
  programmes: Programme[];
  sections: SectionCourte[];
  selectionId: string | null;
  onSelect: (id: string) => void;
  // Seul le SGAC voit les brouillons : le filtre de statut n'a de sens que pour lui.
  detail: boolean;
};

const COULEUR_STATUT: Record<StatutProgramme, string> = {
  brouillon: 'bg-amber-100 text-amber-800',
  valide: 'bg-green-100 text-green-800',
  archive: 'bg-slate-200 text-slate-700',
};

const champ =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none';

export default function ListeProgrammes({ programmes, sections, selectionId, onSelect, detail }: Props) {
  const [recherche, setRecherche] = useState('');
  const [grade, setGrade] = useState('');
  const [statut, setStatut] = useState('');

  const sectionDe = useMemo(() => {
    const m = new Map<string, SectionCourte>();
    sections.forEach((s) => m.set(s.id, s));
    return m;
  }, [sections]);

  const filtres = useMemo(() => {
    const q = normaliser(recherche.trim());
    return programmes.filter((p) => {
      if (grade && p.grade !== grade) return false;
      if (statut && p.statut !== statut) return false;
      if (!q) return true;
      const section = sectionDe.get(p.section_id);
      const texte = normaliser(`${p.code} ${p.intitule} ${section?.code ?? ''} ${section?.intitule ?? ''}`);
      return texte.includes(q);
    });
  }, [programmes, recherche, grade, statut, sectionDe]);

  return (
    <div className="space-y-3">
      <input
        className={champ}
        type="search"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        placeholder="Rechercher un programme ou une section"
      />

      <div className="grid grid-cols-2 gap-2">
        <select className={champ} value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">Tous les grades</option>
          {Object.entries(LIBELLE_GRADE).map(([valeur, libelle]) => (
            <option key={valeur} value={valeur}>
              {libelle}
            </option>
          ))}
        </select>

        <select className={champ} value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          {(Object.keys(LIBELLE_STATUT_PROGRAMME) as StatutProgramme[])
            .filter((s) => detail || s !== 'brouillon')
            .map((s) => (
              <option key={s} value={s}>
                {LIBELLE_STATUT_PROGRAMME[s]}
              </option>
            ))}
        </select>
      </div>

      {filtres.length === 0 ? (
        <p className="card p-4 text-center text-sm text-slate-500">Aucun programme ne correspond.</p>
      ) : (
        <ul className="space-y-2">
          {filtres.map((p) => {
            const section = sectionDe.get(p.section_id);
            const actif = p.id === selectionId;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect(p.id)}
                  className={`card w-full p-3 text-left ${actif ? 'ring-2 ring-navy-700' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-500">{p.code}</p>
                      <p className="truncate text-sm font-semibold text-navy-700">{p.intitule}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${COULEUR_STATUT[p.statut]}`}
                    >
                      {LIBELLE_STATUT_PROGRAMME[p.statut]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {LIBELLE_GRADE[p.grade] ?? p.grade} · {p.duree_semestres} semestres · dès {p.annee_debut}
                    {section ? ` · ${section.code}` : ''}
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
                         }
