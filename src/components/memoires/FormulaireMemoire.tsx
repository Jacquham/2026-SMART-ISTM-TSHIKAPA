import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_TYPE_TRAVAIL, messageMemoire, type EtudiantTrouve } from './types';

type Props = { onChange: () => void };

type EnseignantCourt = { id: string; nom: string | null; prenom: string | null };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const nomEtudiant = (e: EtudiantTrouve): string => [e.prenom, e.nom].filter(Boolean).join(' ') || 'Étudiant';

const an = new Date().getFullYear();

export default function FormulaireMemoire({ onChange }: Props) {
  const [terme, setTerme] = useState('');
  const [trouves, setTrouves] = useState<EtudiantTrouve[]>([]);
  const [aCherche, setACherche] = useState(false);
  const [etudiant, setEtudiant] = useState<EtudiantTrouve | null>(null);
  const [type, setType] = useState('tfc');
  const [titre, setTitre] = useState('');
  const [resume, setResume] = useState('');
  const [annee, setAnnee] = useState(`${an}-${an + 1}`);
  const [enseignantId, setEnseignantId] = useState('');
  const [directeurNom, setDirecteurNom] = useState('');
  const [enseignants, setEnseignants] = useState<EnseignantCourt[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase
      .from('enseignants')
      .select('id, nom, prenom')
      .eq('actif', true)
      .order('nom')
      .then(({ data }) => setEnseignants((data ?? []) as EnseignantCourt[]));
  }, []);

  const chercher = async () => {
    setErreur(null);
    if (terme.trim().length < 2) {
      setErreur('Saisissez au moins 2 caractères pour chercher un étudiant.');
      return;
    }
    const { data, error } = await supabase.rpc('chercher_etudiants_memoire', { p_terme: terme });
    setACherche(true);
    if (error) {
      setErreur(messageMemoire(error.message));
      return;
    }
    setTrouves((data as EtudiantTrouve[] | null) ?? []);
  };

  const surEntree = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      void chercher();
    }
  };

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!etudiant) {
      setErreur("Choisissez d'abord un étudiant.");
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('creer_memoire', {
      p_etudiant: etudiant.id,
      p_type: type,
      p_titre: titre,
      p_resume: resume,
      p_annee: annee,
      p_directeur: enseignantId || null,
      p_directeur_nom: directeurNom,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageMemoire(error.message));
      return;
    }
    setMessage(`Sujet enregistré : ${String(data)}`);
    setEtudiant(null);
    setTrouves([]);
    setACherche(false);
    setTerme('');
    setTitre('');
    setResume('');
    setEnseignantId('');
    setDirecteurNom('');
    onChange();
  };

  return (
    <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Nouveau sujet de TFC, mémoire ou thèse</h3>

      {etudiant ? (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-sky-50 px-3 py-2">
          <p className="text-sm font-semibold text-navy-800">
            {nomEtudiant(etudiant)}
            <span className="block text-xs font-normal text-slate-600">
              {[etudiant.matricule, etudiant.promotion].filter(Boolean).join(' · ')}
            </span>
          </p>
          <button type="button" onClick={() => setEtudiant(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
            Changer
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input aria-label="Chercher un étudiant" placeholder="Nom, prénom ou matricule" value={terme} onChange={(ev) => setTerme(ev.target.value)} onKeyDown={surEntree} className={champ} />
            <button type="button" onClick={() => void chercher()} className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white">
              Chercher
            </button>
          </div>
          {aCherche && trouves.length === 0 && <p className="text-xs text-slate-500">Aucun étudiant trouvé.</p>}
          {trouves.map((t) => (
            <button key={t.id} type="button" onClick={() => setEtudiant(t)} className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-navy-50">
              <span className="font-semibold text-navy-800">{nomEtudiant(t)}</span>
              <span className="block text-xs text-slate-500">{[t.matricule, t.promotion, t.statut].filter(Boolean).join(' · ')}</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Type de travail" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
          {Object.entries(LIBELLE_TYPE_TRAVAIL).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <input aria-label="Année académique" placeholder="Année académique" value={annee} onChange={(ev) => setAnnee(ev.target.value)} className={champ} />
      </div>
      <input aria-label="Titre" placeholder="Titre du sujet" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
      <textarea aria-label="Résumé" placeholder="Résumé (facultatif)" rows={3} value={resume} onChange={(ev) => setResume(ev.target.value)} className={champ} />
      {enseignants.length > 0 && (
        <select aria-label="Directeur enseignant" value={enseignantId} onChange={(ev) => setEnseignantId(ev.target.value)} className={champ}>
          <option value="">Directeur : enseignant de l'Institut</option>
          {enseignants.map((x) => (
            <option key={x.id} value={x.id}>
              {[x.prenom, x.nom].filter(Boolean).join(' ')}
            </option>
          ))}
        </select>
      )}
      <input aria-label="Directeur" placeholder="Ou nom du directeur (si hors Institut)" value={directeurNom} onChange={(ev) => setDirecteurNom(ev.target.value)} className={champ} />

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Enregistrer le sujet'}
      </button>
    </form>
  );
    }
