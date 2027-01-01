import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { COLONNES_PROGRAMME, LIBELLE_GRADE, anneeCourante } from './types';
import type { Programme, SectionCourte } from './types';

type Props = {
  sections: SectionCourte[];
  onCree: (p: Programme) => void;
  onAnnuler: () => void;
};

const DUREE_PAR_GRADE: Record<string, number> = {
  graduat: 6,
  licence: 6,
  master: 4,
  doctorat: 6,
};

const champ =
  'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none';

export default function FormulaireProgramme({ sections, onCree, onAnnuler }: Props) {
  const [code, setCode] = useState('');
  const [intitule, setIntitule] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [grade, setGrade] = useState('licence');
  const [anneeDebut, setAnneeDebut] = useState(anneeCourante());
  const [duree, setDuree] = useState(6);
  const [description, setDescription] = useState('');
  const [intituleOfficiel, setIntituleOfficiel] = useState('');
  const [parcoursOfficiel, setParcoursOfficiel] = useState('');
  const [anneeApplicationDebut, setAnneeApplicationDebut] = useState(2021);
  const [anneeApplicationFin, setAnneeApplicationFin] = useState(2026);
  const referenceMaquette = 'Maquettes des programmes de Licence et de Master — Domaine de Sciences de la Santé';
  const versionMaquette = 'Version stabilisée du 05/03/2022';
  const sourceMaquetteUrl = 'https://www.minesursi.gouv.cd/images/Domaine%20des%20Sciences%20de%20la%20Sant%C3%A9.pdf';
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const changerGrade = (g: string) => {
    setGrade(g);
    setDuree(DUREE_PAR_GRADE[g] ?? 6);
  };

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur(null);

    if (!code.trim() || !intitule.trim() || !sectionId) {
      setErreur('Renseignez le code, l\'intitulé et la section.');
      return;
    }

    if (!Number.isInteger(anneeApplicationDebut) || !Number.isInteger(anneeApplicationFin) || anneeApplicationFin < anneeApplicationDebut) {
      setErreur('La période d’application de la maquette est invalide.');
      return;
    }

    setEnCours(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setEnCours(false);
      setErreur('Session expirée : reconnectez-vous.');
      return;
    }

    const { data, error } = await supabase
      .from('programmes')
      .insert({
        code: code.trim().toUpperCase(),
        section_id: sectionId,
        grade,
        intitule: intitule.trim(),
        annee_debut: anneeDebut,
        duree_semestres: duree,
        description: description.trim() || null,
        intitule_officiel: intituleOfficiel.trim() || null,
        parcours_officiel: parcoursOfficiel.trim() || null,
        reference_maquette: referenceMaquette,
        version_maquette: versionMaquette,
        source_maquette_url: sourceMaquetteUrl,
        annee_application_debut: anneeApplicationDebut,
        annee_application_fin: anneeApplicationFin,
        statut: 'brouillon',
        cree_par: auth.user.id,
      })
      .select(COLONNES_PROGRAMME)
      .single();

    setEnCours(false);

    if (error || !data) {
      setErreur(
        error?.code === '23505'
          ? 'Ce code de programme existe déjà.'
          : error?.message ?? 'Enregistrement impossible.',
      );
      return;
    }
    onCree(data as Programme);
  };

  return (
    <form onSubmit={enregistrer} className="card space-y-3 p-4">
      <h2 className="text-base font-semibold text-navy-700">Nouveau programme</h2>

      <label className="block text-sm font-medium text-slate-700">
        Section
        <select className={champ} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
          <option value="">Choisir une section</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} : {s.intitule}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Code du programme
        <input
          className={champ}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Ex. LIC-INF-2026"
          maxLength={30}
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Intitulé
        <input
          className={champ}
          value={intitule}
          onChange={(e) => setIntitule(e.target.value)}
          placeholder="Ex. Licence en informatique de gestion"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium text-slate-700">
          Grade
          <select className={champ} value={grade} onChange={(e) => changerGrade(e.target.value)}>
            {Object.entries(LIBELLE_GRADE).map(([valeur, libelle]) => (
              <option key={valeur} value={valeur}>
                {libelle}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Année de début
          <input
            type="number"
            className={champ}
            value={anneeDebut}
            min={2000}
            max={2100}
            onChange={(e) => setAnneeDebut(Number(e.target.value))}
          />
        </label>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Durée (en semestres)
        <input
          type="number"
          className={champ}
          value={duree}
          min={2}
          max={12}
          onChange={(e) => setDuree(Number(e.target.value))}
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Intitulé officiel dans la maquette (facultatif)
        <input className={champ} value={intituleOfficiel} onChange={(e) => setIntituleOfficiel(e.target.value)} />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Parcours / mention officiel(le) (facultatif)
        <input className={champ} value={parcoursOfficiel} onChange={(e) => setParcoursOfficiel(e.target.value)} />
      </label>

      <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
        <p className="text-sm font-semibold text-slate-700">Référence de la maquette officielle</p>
        <p className="mt-1 text-xs text-slate-600">{referenceMaquette} · {versionMaquette}</p>
        <p className="mt-1 text-xs text-slate-600">Source : Ministère ESURSI / Commission permanente des études.</p>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium text-slate-700">
            Application à partir de (année)
            <input type="number" className={champ} min={2000} max={2100} value={anneeApplicationDebut} onChange={(e) => setAnneeApplicationDebut(Number(e.target.value))} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Jusqu'à (année, inclus)
            <input type="number" className={champ} min={2000} max={2100} value={anneeApplicationFin} onChange={(e) => setAnneeApplicationFin(Number(e.target.value))} />
          </label>
        </div>
        <p className="mt-1 text-xs text-slate-500">Exemple : 2026 correspond à l'année académique 2026-2027.</p>
      </div>

      <label className="block text-sm font-medium text-slate-700">
        Description (facultatif)
        <textarea
          className={champ}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      {erreur && <p className="text-sm text-red-600">{erreur}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enCours}
          className="flex-1 rounded-md bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {enCours ? 'Enregistrement…' : 'Créer le brouillon'}
        </button>
        <button
          type="button"
          onClick={onAnnuler}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
        >
          Annuler
        </button>
      </div>
    </form>
  );
  }
