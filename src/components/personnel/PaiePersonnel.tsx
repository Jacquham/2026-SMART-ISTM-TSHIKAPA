import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { enteteInstitutionnelleHtml } from '../../lib/enteteInstitutionnelle';

type Agent = { id: string; matricule: string; nom: string; prenom: string };

type Joint = { matricule: string; nom: string; prenom: string; poste: string; service: string | null };

type Fiche = {
  id: string;
  personnel_id: string;
  periode: string;
  devise: string;
  salaire_base: number;
  indemnites: number;
  retenues_sociales: number;
  retenues_impot: number;
  autres_retenues: number;
  brut: number;
  net: number;
  observation: string | null;
  statut: 'brouillon' | 'valide';
  personnel_admin: Joint | Joint[] | null;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const FORM_VIDE = {
  personnel_id: '',
  devise: 'USD',
  salaire_base: '',
  indemnites: '0',
  retenues_sociales: '0',
  retenues_impot: '0',
  autres_retenues: '0',
  observation: '',
};

const moisCourant = () => new Date().toISOString().slice(0, 7);

const num = (s: string): number => Number(s.replace(',', '.')) || 0;

const montant = (n: number, devise: string): string =>
  `${Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${devise}`;

const echapper = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const agentDe = (f: Fiche): Joint | null =>
  Array.isArray(f.personnel_admin) ? (f.personnel_admin[0] ?? null) : f.personnel_admin;

const nomMois = (periode: string): string =>
  new Date(`${periode.slice(0, 7)}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

export default function PaiePersonnel() {
  const { session, aRole } = useAuth();
  const peutGerer = aRole('sgad') || aRole('gest_rh');
  const peutValider = aRole('sgad');

  const [mois, setMois] = useState(moisCourant());
  const [fiches, setFiches] = useState<Fiche[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [v, setV] = useState(FORM_VIDE);
  const [modifId, setModifId] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data } = await supabase
      .from('fiches_paie')
      .select(
        'id, personnel_id, periode, devise, salaire_base, indemnites, retenues_sociales, retenues_impot, autres_retenues, brut, net, observation, statut, personnel_admin(matricule, nom, prenom, poste, service)',
      )
      .eq('periode', `${mois}-01`)
      .order('cree_le');
    setFiches((data ?? []) as unknown as Fiche[]);
  }, [mois]);

  useEffect(() => {
    void charger();
  }, [charger]);

  useEffect(() => {
    if (!peutGerer) return;
    supabase
      .from('personnel_admin')
      .select('id, matricule, nom, prenom')
      .eq('statut', 'actif')
      .order('nom')
      .then(({ data }) => setAgents((data ?? []) as Agent[]));
  }, [peutGerer]);

  const maj = (cle: keyof typeof FORM_VIDE, valeur: string) => setV({ ...v, [cle]: valeur });

  const annuler = () => {
    setV(FORM_VIDE);
    setModifId(null);
    setErreur(null);
  };

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const base = num(v.salaire_base);
    const ind = num(v.indemnites);
    const soc = num(v.retenues_sociales);
    const imp = num(v.retenues_impot);
    const aut = num(v.autres_retenues);
    if (soc + imp + aut > base + ind) {
      setErreur('Les retenues ne peuvent pas dépasser le brut.');
      return;
    }
    setEnvoi(true);
    const valeurs = {
      devise: v.devise,
      salaire_base: base,
      indemnites: ind,
      retenues_sociales: soc,
      retenues_impot: imp,
      autres_retenues: aut,
      observation: v.observation.trim() || null,
    };
    const { error } = modifId
      ? await supabase.from('fiches_paie').update(valeurs).eq('id', modifId)
      : await supabase.from('fiches_paie').insert({
          ...valeurs,
          personnel_id: v.personnel_id,
          periode: `${mois}-01`,
          statut: 'brouillon',
          cree_par: session?.user.id,
        });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.code === '23505'
          ? 'Une fiche existe déjà pour cet agent et ce mois.'
          : 'Enregistrement refusé : vérifiez vos droits et les montants.',
      );
      return;
    }
    setMessage(modifId ? 'Fiche modifiée.' : 'Fiche enregistrée en brouillon.');
    annuler();
    void charger();
  };

  const modifier = (f: Fiche) => {
    setModifId(f.id);
    setV({
      personnel_id: f.personnel_id,
      devise: f.devise,
      salaire_base: String(f.salaire_base),
      indemnites: String(f.indemnites),
      retenues_sociales: String(f.retenues_sociales),
      retenues_impot: String(f.retenues_impot),
      autres_retenues: String(f.autres_retenues),
      observation: f.observation ?? '',
    });
    setErreur(null);
    setMessage(null);
  };

  const valider = async (id: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.rpc('valider_fiche_paie', { p_id: id });
    if (error) {
      setErreur('Validation refusée : réservée au SGAD, ou fiche déjà validée.');
      return;
    }
    setMessage('Fiche validée.');
    void charger();
  };

  const copier = async () => {
    setErreur(null);
    setMessage(null);
    const { data, error } = await supabase.rpc('copier_fiches_mois', { p_periode: `${mois}-01` });
    if (error) {
      setErreur('Copie refusée : vérifiez vos droits.');
      return;
    }
    setMessage(`${String(data)} fiche(s) créée(s) en brouillon à partir du mois précédent.`);
    void charger();
  };

  const imprimer = (f: Fiche) => {
    const a = agentDe(f);
    const d = f.devise;
    const ligne = (libelle: string, n: number) =>
      `<tr><td>${libelle}</td><td style="text-align:right">${montant(n, d)}</td></tr>`;
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Fiche de paie</title>
<style>
@page{size:A4 portrait;margin:15mm}
*{box-sizing:border-box}
body{font-family:Arial,sans-serif;margin:0;color:#172033}
h2{font-size:14px;color:#444;margin:4px 0 16px}
table{width:100%;border-collapse:collapse;margin-top:12px}
td{border:1px solid #bbb;padding:8px;font-size:14px}
.tot td{font-weight:bold;background:#eee}
.etat{color:#b45309;font-weight:bold}
.sign{margin-top:48px;display:flex;justify-content:space-between;font-size:13px}
@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body>
${enteteInstitutionnelleHtml('FICHE DE PAIE', 'GESTION DU PERSONNEL')}
<h2>Période : ${echapper(nomMois(f.periode))} ${f.statut === 'brouillon' ? '<span class="etat">(BROUILLON, non validée)</span>' : ''}</h2>
<p><b>Agent :</b> ${echapper(a ? `${a.prenom} ${a.nom}` : '')}<br>
<b>Matricule :</b> ${echapper(a?.matricule ?? '')}<br>
<b>Poste :</b> ${echapper(a?.poste ?? '')}<br>
<b>Service :</b> ${echapper(a?.service ?? '')}</p>
<table>
${ligne('Salaire de base', f.salaire_base)}
${ligne('Indemnités', f.indemnites)}
<tr class="tot"><td>Brut</td><td style="text-align:right">${montant(f.brut, d)}</td></tr>
${ligne('Retenues sociales', f.retenues_sociales)}
${ligne('Impôt', f.retenues_impot)}
${ligne('Autres retenues', f.autres_retenues)}
<tr class="tot"><td>Net à payer</td><td style="text-align:right">${montant(f.net, d)}</td></tr>
</table>
${f.observation ? `<p><b>Observation :</b> ${echapper(f.observation)}</p>` : ''}
<div class="sign"><span>Le gestionnaire RH</span><span>Le SGAD</span><span>L'agent</span></div>
</body></html>`;
    const w = window.open('', '_blank');
    if (!w) {
      setErreur("Le navigateur a bloqué l'ouverture de la fiche. Autorisez les fenêtres pour ce site.");
      return;
    }
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };

  const totaux = fiches.reduce<Record<string, number>>((acc, f) => {
    acc[f.devise] = (acc[f.devise] ?? 0) + Number(f.net);
    return acc;
  }, {});

  return (
    <section className="space-y-4">
      <div className="card space-y-3 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-navy-800">Fiches de paie</h2>
        <label className="block text-sm text-slate-600">
          Mois
          <input type="month" value={mois} onChange={(ev) => setMois(ev.target.value || moisCourant())} className={`${champ} mt-1`} />
        </label>
        {peutGerer && (
          <button type="button" onClick={() => void copier()} className="w-full rounded-lg border border-navy-300 px-4 py-2.5 text-sm font-semibold text-navy-700">
            Copier les fiches du mois précédent (agents actifs)
          </button>
        )}
        {Object.keys(totaux).length > 0 && (
          <p className="text-sm text-slate-700">
            Total net du mois : {Object.entries(totaux).map(([d, n]) => montant(n, d)).join(' · ')}
          </p>
        )}
        {erreur && <p className="text-sm text-red-700">{erreur}</p>}
        {message && <p className="text-sm text-green-700">{message}</p>}
      </div>

      {peutGerer && (
        <form onSubmit={enregistrer} className="card space-y-3 p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-navy-800">
            {modifId ? 'Modifier la fiche (brouillon)' : `Nouvelle fiche pour ${nomMois(`${mois}-01`)}`}
          </h3>
          <select aria-label="Agent" required disabled={modifId !== null} value={v.personnel_id} onChange={(ev) => maj('personnel_id', ev.target.value)} className={champ}>
            <option value="">Agent…</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.matricule} · {a.nom} {a.prenom}
              </option>
            ))}
          </select>
          <select aria-label="Devise" value={v.devise} onChange={(ev) => maj('devise', ev.target.value)} className={champ}>
            <option value="USD">USD</option>
            <option value="CDF">CDF</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-600">
              Salaire de base
              <input inputMode="decimal" required value={v.salaire_base} onChange={(ev) => maj('salaire_base', ev.target.value)} className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-slate-600">
              Indemnités
              <input inputMode="decimal" value={v.indemnites} onChange={(ev) => maj('indemnites', ev.target.value)} className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-slate-600">
              Retenues sociales
              <input inputMode="decimal" value={v.retenues_sociales} onChange={(ev) => maj('retenues_sociales', ev.target.value)} className={`${champ} mt-1`} />
            </label>
            <label className="text-xs text-slate-600">
              Impôt
              <input inputMode="decimal" value={v.retenues_impot} onChange={(ev) => maj('retenues_impot', ev.target.value)} className={`${champ} mt-1`} />
            </label>
          </div>
          <label className="block text-xs text-slate-600">
            Autres retenues
            <input inputMode="decimal" value={v.autres_retenues} onChange={(ev) => maj('autres_retenues', ev.target.value)} className={`${champ} mt-1`} />
          </label>
          <input aria-label="Observation" placeholder="Observation (facultatif)" value={v.observation} onChange={(ev) => maj('observation', ev.target.value)} className={champ} />
          <div className="flex gap-2">
            <button type="submit" disabled={envoi} className="flex-1 rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
              {envoi ? 'Enregistrement…' : modifId ? 'Enregistrer les modifications' : 'Enregistrer en brouillon'}
            </button>
            {modifId && (
              <button type="button" onClick={annuler} className="rounded-lg border border-slate-300 px-4 py-3 text-base text-slate-700">
                Annuler
              </button>
            )}
          </div>
        </form>
      )}

      {fiches.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune fiche pour ce mois.</p>
      ) : (
        fiches.map((f) => {
          const a = agentDe(f);
          return (
            <div key={f.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{a ? `${a.prenom} ${a.nom}` : 'Agent'}</p>
                  <p className="text-xs text-slate-500">{a?.matricule} · {a?.poste}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${f.statut === 'valide' ? 'bg-green-50 text-green-700' : 'bg-gold-100 text-navy-900'}`}>
                  {f.statut === 'valide' ? 'Validée' : 'Brouillon'}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                Brut : {montant(f.brut, f.devise)} · <b>Net : {montant(f.net, f.devise)}</b>
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => imprimer(f)} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                  Imprimer
                </button>
                {peutGerer && f.statut === 'brouillon' && (
                  <button type="button" onClick={() => modifier(f)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                    Modifier
                  </button>
                )}
                {peutValider && f.statut === 'brouillon' && (
                  <button type="button" onClick={() => void valider(f.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                    Valider
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
