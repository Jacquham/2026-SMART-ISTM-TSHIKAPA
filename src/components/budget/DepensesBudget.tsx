import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { fmt, num } from './types';
import JustificatifsDepense from './JustificatifsDepense';

type AEngager = {
  id: string;
  reference: string;
  objet: string;
  beneficiaire: string | null;
  devise: string;
  code: string;
  montant: number;
  paye: number;
  reste: number;
};

type JointLigne = { devise: string; code: string };
type JointEng = {
  reference: string;
  objet: string;
  beneficiaire: string | null;
  lignes_budget: JointLigne | JointLigne[] | null;
};

type Depense = {
  id: string;
  reference: string;
  montant: number;
  date_paiement: string;
  mode_paiement: string;
  reference_piece: string | null;
  observation: string | null;
  engagements_budget: JointEng | JointEng[] | null;
};

type Props = { annee: number; peutPayer: boolean };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const MODES: Record<string, string> = {
  especes: 'Espèces',
  virement: 'Virement',
  cheque: 'Chèque',
  mobile_money: 'Mobile money',
};

const aujourdhui = (): string =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const premier = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);

const VIDE = { engagement_id: '', montant: '', date: aujourdhui(), mode: 'especes', piece: '', obs: '' };

export default function DepensesBudget({ annee, peutPayer }: Props) {
  const [aPayer, setAPayer] = useState<AEngager[]>([]);
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [v, setV] = useState(VIDE);
  const [nouveau, setNouveau] = useState(false);
  const [ouvertId, setOuvertId] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data: ap } = await supabase.rpc('engagements_a_payer', { p_annee: annee });
    setAPayer((ap as AEngager[] | null) ?? []);
    const { data } = await supabase
      .from('depenses')
      .select(
        'id, reference, montant, date_paiement, mode_paiement, reference_piece, observation, engagements_budget(reference, objet, beneficiaire, lignes_budget(devise, code))',
      )
      .gte('date_paiement', `${annee}-01-01`)
      .lte('date_paiement', `${annee}-12-31`)
      .order('date_paiement', { ascending: false });
    setDepenses((data ?? []) as unknown as Depense[]);
  }, [annee]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const maj = (k: keyof typeof VIDE, valeur: string) => setV({ ...v, [k]: valeur });

  const choisi = aPayer.find((x) => x.id === v.engagement_id) ?? null;
  const payables = aPayer.filter((x) => Number(x.reste) > 0);

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const montant = num(v.montant);
    if (montant <= 0) {
      setErreur('Le montant doit être supérieur à zéro.');
      return;
    }
    if (choisi && montant > Number(choisi.reste)) {
      setErreur('Le montant dépasse le reste à payer sur cet engagement.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('enregistrer_depense', {
      p_engagement: v.engagement_id,
      p_montant: montant,
      p_date: v.date,
      p_mode: v.mode,
      p_piece: v.piece,
      p_obs: v.obs,
    });
    setEnvoi(false);
    if (error) {
      setErreur(
        error.message.includes('dépasserait')
          ? "Le total payé dépasserait le montant de l'engagement."
          : error.message.includes('futur')
            ? 'La date de paiement ne peut pas être dans le futur.'
            : 'Enregistrement refusé : réservé à l\'administrateur du budget, engagement approuvé requis.',
      );
      return;
    }
    setMessage(`Dépense enregistrée : ${String(data)}. Vous pouvez maintenant ajouter les justificatifs.`);
    setV({ ...VIDE, date: aujourdhui() });
    void charger();
  };

  return (
    <section className="space-y-4">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutPayer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Enregistrer une dépense'}
          </button>
          {nouveau && (
            <form onSubmit={enregistrer} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouvelle dépense</h3>
              {payables.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aucun engagement approuvé avec un reste à payer pour {annee}.
                </p>
              ) : (
                <>
                  <select aria-label="Engagement" required value={v.engagement_id} onChange={(ev) => maj('engagement_id', ev.target.value)} className={champ}>
                    <option value="">Engagement approuvé…</option>
                    {payables.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.reference} · {x.objet}
                      </option>
                    ))}
                  </select>
                  {choisi && (
                    <p className="text-xs text-slate-600">
                      Engagé : {fmt(choisi.montant, choisi.devise)} · Déjà payé : {fmt(choisi.paye, choisi.devise)} · Reste :{' '}
                      {fmt(choisi.reste, choisi.devise)}
                    </p>
                  )}
                  <input
                    aria-label="Montant payé"
                    inputMode="decimal"
                    placeholder={choisi ? `Montant en ${choisi.devise}` : 'Montant'}
                    required
                    value={v.montant}
                    onChange={(ev) => maj('montant', ev.target.value)}
                    className={champ}
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input aria-label="Date de paiement" type="date" max={aujourdhui()} required value={v.date} onChange={(ev) => maj('date', ev.target.value)} className={champ} />
                    <select aria-label="Mode de paiement" value={v.mode} onChange={(ev) => maj('mode', ev.target.value)} className={champ}>
                      {Object.entries(MODES).map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input aria-label="Référence de la pièce" placeholder="N° de facture, reçu ou chèque (facultatif)" value={v.piece} onChange={(ev) => maj('piece', ev.target.value)} className={champ} />
                  <input aria-label="Observation" placeholder="Observation (facultatif)" value={v.obs} onChange={(ev) => maj('obs', ev.target.value)} className={champ} />
                  <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                    {envoi ? 'Enregistrement…' : 'Enregistrer la dépense'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      )}

      <div className="card space-y-2 p-4">
        <h3 className="text-sm font-semibold text-navy-800">Engagements approuvés ({annee})</h3>
        {aPayer.length === 0 ? (
          <p className="text-sm text-slate-500">Aucun engagement approuvé.</p>
        ) : (
          aPayer.map((x) => (
            <div key={x.id} className="rounded-lg border border-slate-200 p-3">
              <p className="text-sm font-semibold text-navy-800">{x.objet}</p>
              <p className="text-xs text-slate-500">
                {x.reference} · {x.code}
              </p>
              <p className="mt-1 text-xs text-slate-700">
                Engagé : {fmt(x.montant, x.devise)} · Payé : {fmt(x.paye, x.devise)} ·{' '}
                <b>{Number(x.reste) > 0 ? `Reste : ${fmt(x.reste, x.devise)}` : 'Soldé'}</b>
              </p>
            </div>
          ))
        )}
      </div>

      <h3 className="text-sm font-semibold text-navy-800">Dépenses enregistrées</h3>
      {depenses.length === 0 ? (
        <p className="text-sm text-slate-500">Aucune dépense pour {annee}.</p>
      ) : (
        depenses.map((d) => {
          const eng = premier(d.engagements_budget);
          const ligne = eng ? premier(eng.lignes_budget) : null;
          const devise = ligne?.devise ?? '';
          return (
            <div key={d.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{eng?.objet ?? 'Dépense'}</p>
                  <p className="text-xs text-slate-500">
                    {d.reference} · {eng?.reference}
                  </p>
                </div>
                <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                  {MODES[d.mode_paiement] ?? d.mode_paiement}
                </span>
              </div>
              <p className="text-sm text-slate-700">
                <b>{fmt(d.montant, devise)}</b> · {d.date_paiement}
                {eng?.beneficiaire ? ` · ${eng.beneficiaire}` : ''}
              </p>
              {d.reference_piece && <p className="text-xs text-slate-600">Pièce n° {d.reference_piece}</p>}
              {d.observation && <p className="text-xs text-slate-600">{d.observation}</p>}
              <button
                type="button"
                onClick={() => setOuvertId(ouvertId === d.id ? null : d.id)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
              >
                {ouvertId === d.id ? 'Masquer les justificatifs' : 'Justificatifs'}
              </button>
              {ouvertId === d.id && <JustificatifsDepense depenseId={d.id} peutAjouter={peutPayer} />}
            </div>
          );
        })
      )}
    </section>
  );
}
