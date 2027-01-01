import { useState } from 'react';
import { supabase } from '../../lib/supabase';

type UeImport = {
  semestre: number;
  code: string;
  intitule: string;
  credits: number;
  ecs?: { code: string; intitule: string; credits: number }[];
};

type MaquetteImport = {
  ues: UeImport[];
  intitule_officiel?: string;
  parcours_officiel?: string;
  reference_maquette?: string;
  version_maquette?: string;
  source_maquette_url?: string;
  annee_application_debut?: number;
  annee_application_fin?: number;
};

type Props = {
  programmeId: string;
  onImport: () => void | Promise<void>;
};

export default function ImportMaquette({ programmeId, onImport }: Props) {
  const [fichier, setFichier] = useState('');
  const [maquette, setMaquette] = useState<MaquetteImport | null>(null);
  const [nombreEc, setNombreEc] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const lireFichier = async (file?: File) => {
    setErreur(null);
    setMessage(null);
    setMaquette(null);
    setNombreEc(0);
    setFichier('');
    if (!file) return;

    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as MaquetteImport).ues)) {
        throw new Error('Le fichier doit contenir un tableau "ues".');
      }
      const contenu = parsed as MaquetteImport;
      if (contenu.ues.length === 0) throw new Error('Le fichier ne contient aucune UE.');
      let totalEc = 0;
      contenu.ues.forEach((ue, index) => {
        if (!ue || !Number.isInteger(ue.semestre) || !ue.code || !ue.intitule || !Number.isFinite(ue.credits)) {
          throw new Error('UE n°' + (index + 1) + ' : semestre, code, intitulé et crédits sont obligatoires.');
        }
        if (ue.ecs !== undefined && !Array.isArray(ue.ecs)) {
          throw new Error('La liste des EC de l’UE ' + ue.code + ' doit être un tableau.');
        }
        (ue.ecs ?? []).forEach((ec, ecIndex) => {
          if (!ec.code || !ec.intitule || !Number.isFinite(ec.credits)) {
            throw new Error('EC n°' + (ecIndex + 1) + ' de l’UE ' + ue.code + ' : code, intitulé et crédits sont obligatoires.');
          }
        });
        totalEc += (ue.ecs ?? []).length;
      });
      setMaquette(contenu);
      setNombreEc(totalEc);
      setFichier(file.name);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : 'Lecture du fichier JSON impossible.');
    }
  };

  const importer = async () => {
    if (!maquette) return;
    if (!window.confirm('Importer ' + maquette.ues.length + ' UE et ' + nombreEc + ' EC dans ce programme ? Les données seront ajoutées en une seule transaction. Les codes déjà présents provoqueront l’annulation complète de cet import.')) return;

    setEnCours(true);
    setErreur(null);
    setMessage(null);
    const { data, error } = await supabase.rpc('importer_maquette_lmd', {
      p_programme_id: programmeId,
      p_maquette: maquette,
    });
    setEnCours(false);

    if (error) {
      setErreur(error.message);
      return;
    }

    const resultat = data as { ues_importees?: number; ecs_importes?: number } | null;
    setMessage((resultat?.ues_importees ?? maquette.ues.length) + ' UE et ' + (resultat?.ecs_importes ?? nombreEc) + ' EC importés.');
    setMaquette(null);
    setFichier('');
    await onImport();
  };

  return (
    <section className="card space-y-3 border border-dashed border-navy-300 p-4">
      <div>
        <h3 className="text-sm font-semibold text-navy-700">Importer une maquette officielle (JSON)</h3>
        <p className="mt-1 text-xs text-slate-600">
          Import par lots, sans doublons : les UE et EC sont enregistrés ensemble. Une erreur annule tout le lot.
        </p>
      </div>
      <input
        type="file"
        accept=".json,application/json"
        className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium"
        onChange={(e) => void lireFichier(e.target.files?.[0])}
      />
      {fichier && maquette && (
        <div className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">
          <p className="font-medium">{fichier}</p>
          <p>{maquette.ues.length} UE · {nombreEc} EC prêts à importer.</p>
          <p className="text-xs text-slate-500">Les crédits et heures décimaux sont acceptés. Les TPE non indiqués restent non renseignés.</p>
        </div>
      )}
      {erreur && <p role="alert" className="text-sm text-red-600">{erreur}</p>}
      {message && <p role="status" className="text-sm font-medium text-green-700">{message}</p>}
      {maquette && (
        <button
          type="button"
          disabled={enCours}
          onClick={() => void importer()}
          className="w-full rounded-md bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {enCours ? 'Import en cours…' : 'Importer les UE et EC'}
        </button>
      )}
    </section>
  );
}
