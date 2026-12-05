import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';

type Agent = { id: string; matricule: string; nom: string; prenom: string };

type Joint = { matricule: string; nom: string; prenom: string };

type LignePointage = {
  personnel_id: string;
  date_pointage: string;
  statut: string;
  observation: string | null;
  personnel_admin?: Joint | Joint[] | null;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const LIBELLE: Record<string, string> = {
  present: 'Présent',
  retard: 'Retard',
  absent_justifie: 'Absent justifié',
  absent_injustifie: 'Absent injustifié',
  conge: 'Congé',
  mission: 'Mission',
};

const TYPES_CONGE = ['conge_annuel', 'conge_maladie', 'conge_maternite'];

const aujourdhui = (): string => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const jointDe = (l: LignePointage): Joint | null =>
  Array.isArray(l.personnel_admin) ? (l.personnel_admin[0] ?? null) : (l.personnel_admin ?? null);

export default function PointagePersonnel() {
  const { session, aRole } = useAuth();
  const peutGerer = aRole('sgad') || aRole('gest_rh');

  const [date, setDate] = useState(aujourdhui());
  const [mois, setMois] = useState(aujourdhui().slice(0, 7));
  const [agents, setAgents] = useState<Agent[]>([]);
  const [statuts, setStatuts] = useState<Record<string, string>>({});
  const [obs, setObs] = useState<Record<string, string>>({});
  const [enregistres, setEnregistres] = useState<string[]>([]);
  const [resume, setResume] = useState<LignePointage[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase
      .from('personnel_admin')
      .select('id, matricule, nom, prenom')
      .eq('statut', 'actif')
      .order('nom')
      .then(({ data }) => setAgents((data ?? []) as Agent[]));
  }, []);

  const chargerJour = useCallback(async () => {
    const { data: pts } = await supabase
      .from('pointages')
      .select('personnel_id, date_pointage, statut, observation')
      .eq('date_pointage', date);
    const { data: cgs } = await supabase
      .from('conges_absences')
      .select('personnel_id')
      .eq('statut', 'approuve')
      .in('type_conge', TYPES_CONGE)
      .lte('date_debut', date)
      .gte('date_fin', date);

    const existants = (pts ?? []) as LignePointage[];
    const enConge = new Set(((cgs ?? []) as { personnel_id: string }[]).map((c) => c.personnel_id));
    const s: Record<string, string> = {};
    const o: Record<string, string> = {};
    for (const a of agents) {
      const p = existants.find((x) => x.personnel_id === a.id);
      if (p) {
        s[a.id] = p.statut;
        o[a.id] = p.observation ?? '';
      } else if (enConge.has(a.id)) {
        s[a.id] = 'conge';
        o[a.id] = '';
      } else {
        s[a.id] = peutGerer ? 'present' : '';
        o[a.id] = '';
      }
    }
    setStatuts(s);
    setObs(o);
    setEnregistres(existants.map((p) => p.personnel_id));
  }, [date, agents, peutGerer]);

  useEffect(() => {
    if (agents.length > 0) void chargerJour();
  }, [agents, chargerJour]);

  const chargerMois = useCallback(async () => {
    const [an, mo] = mois.split('-').map(Number);
    const dernier = new Date(an, mo, 0).getDate();
    const { data } = await supabase
      .from('pointages')
      .select('personnel_id, date_pointage, statut, observation, personnel_admin(matricule, nom, prenom)')
      .gte('date_pointage', `${mois}-01`)
      .lte('date_pointage', `${mois}-${String(dernier).padStart(2, '0')}`);
    setResume((data ?? []) as unknown as LignePointage[]);
  }, [mois]);

  useEffect(() => {
    void chargerMois();
  }, [chargerMois]);

  const enregistrer = async () => {
    setErreur(null);
    setMessage(null);
    if (date > aujourdhui()) {
      setErreur('Impossible de pointer une date future.');
      return;
    }
    setEnvoi(true);
    const lignes = agents.map((a) => ({
      personnel_id: a.id,
      date_pointage: date,
      statut: statuts[a.id] || 'present',
      observation: (obs[a.id] ?? '').trim() || null,
      cree_par: session?.user.id,
    }));
    const { error } = await supabase.from('pointages').upsert(lignes, { onConflict: 'personnel_id,date_pointage' });
    setEnvoi(false);
    if (error) {
      setErreur('Enregistrement refusé : vérifiez vos droits et la date.');
      return;
    }
    setMessage(`Pointage du ${date} enregistré pour ${lignes.length} agent(s).`);
    void chargerJour();
    void chargerMois();
  };

  const parAgent = resume.reduce<Record<string, { nom: string; matricule: string; n: Record<string, number> }>>(
    (acc, l) => {
      const j = jointDe(l);
      const cle = l.personnel_id;
      if (!acc[cle]) {
        acc[cle] = { nom: j ? `${j.nom} ${j.prenom}` : 'Agent', matricule: j?.matricule ?? '', n: {} };
      }
      acc[cle].n[l.statut] = (acc[cle].n[l.statut] ?? 0) + 1;
      return acc;
    },
    {},
  );
  const lignesResume = Object.values(parAgent).sort((a, b) => a.nom.localeCompare(b.nom));

  return (
    <section className="space-y-4">
      <div className="card space-y-3 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-navy-800">Pointage quotidien</h2>
        <label className="block text-sm text-slate-600">
          Date
          <input
            type="date"
            max={aujourdhui()}
            value={date}
            onChange={(ev) => setDate(ev.target.value || aujourdhui())}
            className={`${champ} mt-1`}
          />
        </label>
        {erreur && <p className="text-sm text-red-700">{erreur}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
      </div>

      {agents.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun agent actif.</p>
      ) : (
        agents.map((a) => (
          <div key={a.id} className="card space-y-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy-800">
                  {a.nom} {a.prenom}
                </p>
                <p className="text-xs text-slate-500">{a.matricule}</p>
              </div>
              {enregistres.includes(a.id) && (
                <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                  enregistré
                </span>
              )}
            </div>
            <select
              aria-label={`Statut de ${a.nom} ${a.prenom}`}
              disabled={!peutGerer}
              value={statuts[a.id] ?? ''}
              onChange={(ev) => setStatuts({ ...statuts, [a.id]: ev.target.value })}
              className={champ}
            >
              {!peutGerer && <option value="">Non pointé</option>}
              {Object.entries(LIBELLE).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            {peutGerer ? (
              <input
                aria-label={`Observation pour ${a.nom} ${a.prenom}`}
                placeholder="Observation (facultatif)"
                value={obs[a.id] ?? ''}
                onChange={(ev) => setObs({ ...obs, [a.id]: ev.target.value })}
                className={champ}
              />
            ) : (
              obs[a.id] && <p className="text-xs text-slate-600">{obs[a.id]}</p>
            )}
          </div>
        ))
      )}

      {peutGerer && agents.length > 0 && (
        <button
          type="button"
          disabled={envoi}
          onClick={() => void enregistrer()}
          className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
        >
          {envoi ? 'Enregistrement…' : 'Enregistrer la journée'}
        </button>
      )}

      <div className="card space-y-3 p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-navy-800">Résumé du mois</h3>
        <input
          type="month"
          aria-label="Mois du résumé"
          value={mois}
          onChange={(ev) => setMois(ev.target.value || aujourdhui().slice(0, 7))}
          className={champ}
        />
        {lignesResume.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun pointage pour ce mois.</p>
        ) : (
          lignesResume.map((l) => (
            <div key={l.matricule + l.nom} className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">{l.nom}</p>
              <p className="text-xs text-slate-500">{l.matricule}</p>
              <p className="mt-1 text-xs text-slate-700">
                Présences : {(l.n.present ?? 0) + (l.n.retard ?? 0)} · Retards : {l.n.retard ?? 0} · Absences justifiées :{' '}
                {l.n.absent_justifie ?? 0} · Absences injustifiées : {l.n.absent_injustifie ?? 0} · Congés :{' '}
                {l.n.conge ?? 0} · Missions : {l.n.mission ?? 0}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
                                          }
