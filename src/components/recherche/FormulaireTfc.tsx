import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import type { EnseignantRech, EtudiantRech } from './types';

type Props = { onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function FormulaireTfc({ onChange }: Props) {
  const { session } = useAuth();
  const [recherche, setRecherche] = useState('');
  const [resultats, setResultats] = useState<EtudiantRech[]>([]);
  const [etudiant, setEtudiant] = useState<EtudiantRech | null>(null);
  const [enseignants, setEnseignants] = useState<EnseignantRech[]>([]);
  const [encadreurId, setEncadreurId] = useState('');
  const [sujet, setSujet] = useState('');
  const [annee, setAnnee] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase
      .rpc('enseignants_pour_recherche')
      .then(({ data }) => setEnseignants((data as EnseignantRech[] | null) ?? []));
  }, []);

  const chercher = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const { data, error } = await supabase.rpc('etudiants_pour_recherche', { p_q: recherche.trim() });
    if (error) {
      setErreur(error.message);
      return;
    }
    setResultats((data as EtudiantRech[] | null) ?? []);
  };

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    if (!etudiant) return;
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.from('travaux_fin_cycle').insert({
      etudiant_id: etudiant.id,
      sujet: sujet.trim(),
      encadreur_id: encadreurId || null,
      annee_academique: annee.trim(),
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : vérifiez vos droits et les champs.');
      return;
    }
    setMessage('Travail de fin de cycle enregistré.');
    setEtudiant(null);
    setResultats([]);
    setSujet('');
    setEncadreurId('');
    onChange();
  };

  return (
    <div className="card space-y-3 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-navy-800">Nouveau travail de fin de cycle</h2>

      {!etudiant ? (
        <>
          <form onSubmit={chercher} className="flex gap-2">
            <input aria-label="Rechercher un étudiant" placeholder="Étudiant : nom ou matricule…" value={recherche} onChange={(ev) => setRecherche(ev.target.value)} className={champ} />
            <button type="submit" className="btn-secondary shrink-0">
              Chercher
            </button>
          </form>
          <ul className="space-y-2">
            {resultats.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setEtudiant(r)} className="w-full rounded-lg border border-navy-100 bg-white p-2 text-left hover:border-navy-300">
                  <p className="text-sm font-semibold text-navy-800">
                    {r.prenom} {r.nom}
                  </p>
                  <p className="text-xs text-slate-500">
                    {r.matricule} · {r.section_nom} · {r.promotion ?? '—'}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <form onSubmit={creer} className="space-y-3">
          <p className="rounded-lg bg-navy-50 px-3 py-2 text-sm text-navy-800">
            Étudiant : <b>{etudiant.prenom} {etudiant.nom}</b> ({etudiant.matricule}){' '}
            <button type="button" onClick={() => setEtudiant(null)} className="ml-2 underline">
              Changer
            </button>
          </p>
          <textarea aria-label="Sujet" placeholder="Sujet du travail" required rows={3} value={sujet} onChange={(ev) => setSujet(ev.target.value)} className={champ} />
          <select aria-label="Encadreur" value={encadreurId} onChange={(ev) => setEncadreurId(ev.target.value)} className={champ}>
            <option value="">Encadreur (facultatif)…</option>
            {enseignants.map((en) => (
              <option key={en.id} value={en.id}>
                {en.matricule} – {en.prenom} {en.nom}
              </option>
            ))}
          </select>
          <input aria-label="Année académique" placeholder="Année académique (ex. 2026-2027)" required value={annee} onChange={(ev) => setAnnee(ev.target.value)} className={champ} />
          <button type="submit" disabled={envoi} className="btn-primary w-full py-3">
            {envoi ? 'Enregistrement…' : 'Enregistrer le travail'}
          </button>
        </form>
      )}

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}
      {message && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{message}</p>}
    </div>
  );
  }
