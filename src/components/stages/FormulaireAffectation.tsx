import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, messageStage, type EtudiantTrouve, type Lieu } from './types';

type Props = { lieux: Lieu[]; onChange: () => void };

type EnseignantCourt = { id: string; nom: string | null; prenom: string | null };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const nomEtudiant = (e: EtudiantTrouve): string => [e.prenom, e.nom].filter(Boolean).join(' ') || 'Étudiant';

export default function FormulaireAffectation({ lieux, onChange }: Props) {
  const [terme, setTerme] = useState('');
  const [trouves, setTrouves] = useState<EtudiantTrouve[]>([]);
  const [aCherche, setACherche] = useState(false);
  const [etudiant, setEtudiant] = useState<EtudiantTrouve | null>(null);
  const [lieuId, setLieuId] = useState('');
  const [service, setService] = useState('');
  const [debut, setDebut] = useState(aujourdhui());
  const [fin, setFin] = useState('');
  const [encadreur, setEncadreur] = useState('');
  const [enseignantId, setEnseignantId] = useState('');
  const [enseignants, setEnseignants] = useState<EnseignantCourt[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const actifs = lieux.filter((l) => l.statut === 'actif');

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
    const { data, error } = await supabase.rpc('chercher_etudiants_stage', { p_terme: terme });
    setACherche(true);
    if (error) {
      setErreur(messageStage(error.message));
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

  const affecter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    if (!etudiant) {
      setErreur("Choisissez d'abord un étudiant.");
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('affecter_stage', {
      p_etudiant: etudiant.id,
      p_lieu: lieuId,
      p_service: service,
      p_debut: debut,
      p_fin: fin,
      p_encadreur: encadreur,
      p_enseignant: enseignantId || null,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageStage(error.message));
      return;
    }
    setMessage(`Stage planifié : ${String(data)}`);
    setEtudiant(null);
    setTrouves([]);
    setACherche(false);
    setTerme('');
    setLieuId('');
    setService('');
    setDebut(aujourdhui());
    setFin('');
    setEncadreur('');
    setEnseignantId('');
    onChange();
  };

  return (
    <form onSubmit={affecter} className="card space-y-3 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-navy-800">Nouvelle affectation de stage</h3>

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
            <button
              key={t.id}
              type="button"
              onClick={() => setEtudiant(t)}
              className="block w-full rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:bg-navy-50"
            >
              <span className="font-semibold text-navy-800">{nomEtudiant(t)}</span>
              <span className="block text-xs text-slate-500">
                {[t.matricule, t.promotion, t.statut].filter(Boolean).join(' · ')}
              </span>
            </button>
          ))}
        </div>
      )}

      <select aria-label="Lieu de stage" required value={lieuId} onChange={(ev) => setLieuId(ev.target.value)} className={champ}>
        <option value="">Lieu de stage…</option>
        {actifs.map((l) => {
          const expiree = !l.convention_fin || l.convention_fin < aujourdhui();
          return (
            <option key={l.id} value={l.id}>
              {l.nom}
              {l.ville ? ` (${l.ville})` : ''} · capacité {l.capacite}
              {expiree ? ' · convention expirée' : ''}
            </option>
          );
        })}
      </select>
      <input aria-label="Service" placeholder="Service (ex. Maternité)" value={service} onChange={(ev) => setService(ev.target.value)} className={champ} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-xs text-slate-600">
          Début
          <input type="date" required value={debut} onChange={(ev) => setDebut(ev.target.value)} className={`${champ} mt-1`} />
        </label>
        <label className="text-xs text-slate-600">
          Fin
          <input type="date" required min={debut} value={fin} onChange={(ev) => setFin(ev.target.value)} className={`${champ} mt-1`} />
        </label>
      </div>
      {enseignants.length > 0 && (
        <select aria-label="Enseignant encadreur" value={enseignantId} onChange={(ev) => setEnseignantId(ev.target.value)} className={champ}>
          <option value="">Encadreur : enseignant de l'Institut (facultatif)</option>
          {enseignants.map((x) => (
            <option key={x.id} value={x.id}>
              {[x.prenom, x.nom].filter(Boolean).join(' ')}
            </option>
          ))}
        </select>
      )}
      <input aria-label="Encadreur" placeholder="Ou nom de l'encadreur du lieu de stage" value={encadreur} onChange={(ev) => setEncadreur(ev.target.value)} className={champ} />

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}
      <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
        {envoi ? 'Enregistrement…' : 'Planifier le stage'}
      </button>
    </form>
  );
      }
