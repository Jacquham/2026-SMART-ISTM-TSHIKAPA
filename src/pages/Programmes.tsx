import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import DossierProgramme from '../components/programmes/DossierProgramme';
import FormulaireProgramme from '../components/programmes/FormulaireProgramme';
import ListeProgrammes from '../components/programmes/ListeProgrammes';
import StatsProgrammes from '../components/programmes/StatsProgrammes';
import { COLONNES_PROGRAMME } from '../components/programmes/types';
import type { Programme, SectionCourte } from '../components/programmes/types';

export default function Programmes() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [sections, setSections] = useState<SectionCourte[]>([]);
  const [estSgac, setEstSgac] = useState(false);
  const [selectionId, setSelectionId] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  const [version, setVersion] = useState(0);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const [prog, sect, droit] = await Promise.all([
      supabase.from('programmes').select(COLONNES_PROGRAMME).order('cree_le', { ascending: false }),
      supabase.from('sections').select('id, code, intitule').order('code'),
      supabase.rpc('peut_gerer_programmes'),
    ]);
    if (prog.error) {
      setErreur('Chargement des programmes impossible.');
    } else {
      setErreur(null);
      setProgrammes((prog.data ?? []) as Programme[]);
    }
    if (!sect.error) setSections((sect.data ?? []) as SectionCourte[]);
    setEstSgac(droit.data === true);
    setVersion((v) => v + 1);
    setChargement(false);
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  if (chargement) return <p className="p-4 text-sm text-slate-500">Chargement…</p>;

  const selection = programmes.find((p) => p.id === selectionId);

  if (selection) {
    return (
      <div className="space-y-4">
        <DossierProgramme
          programme={selection}
          section={sections.find((s) => s.id === selection.section_id)}
          estSgac={estSgac}
          onRetour={() => setSelectionId(null)}
          onChange={charger}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-navy-700">Programmes LMD</h1>
        <p className="text-sm text-slate-500">Maquettes des filières : unités d'enseignement, crédits et supports.</p>
      </div>

      <StatsProgrammes version={version} detail={estSgac} />

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      {estSgac && !creation && (
        <button
          type="button"
          onClick={() => setCreation(true)}
          className="w-full rounded-md bg-navy-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Nouveau programme
        </button>
      )}

      {estSgac && creation && (
        <FormulaireProgramme
          sections={sections}
          onAnnuler={() => setCreation(false)}
          onCree={async (p) => {
            setCreation(false);
            await charger();
            setSelectionId(p.id);
          }}
        />
      )}

      <ListeProgrammes
        programmes={programmes}
        sections={sections}
        selectionId={selectionId}
        onSelect={setSelectionId}
        detail={estSgac}
      />
    </div>
  );
        }
