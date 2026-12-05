import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { aujourdhui, dateFr, joursRetard, normaliser } from './types-prets';

type Props = { peutGerer: boolean; version: number; onChange: () => void };

type Stats = {
  ouvrages: number;
  exemplaires: number;
  disponibles: number;
  empruntes: number;
  en_retard: number;
  perdus: number;
  abonnes: number;
};

type AbonneCourt = { id: string; numero: string; nom: string; prenom: string };
type ExemplaireDispo = {
  id: string;
  code: string;
  biblio_ouvrages: { titre: string } | { titre: string }[] | null;
};

type JointEx = { code: string; biblio_ouvrages: { titre: string } | { titre: string }[] | null };
type JointAb = { numero: string; nom: string; prenom: string };

type Pret = {
  id: string;
  date_pret: string;
  date_retour_prevue: string;
  date_retour: string | null;
  etat_retour: string | null;
  observation: string | null;
  biblio_exemplaires: JointEx | JointEx[] | null;
  biblio_abonnes: JointAb | JointAb[] | null;
};

type Filtre = 'cours' | 'retard' | 'historique';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const premier = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);

const ETATS_RETOUR: Record<string, string> = { bon: 'Bon état', abime: 'Abîmé', perdu: 'Perdu' };

const Carte = ({ label, valeur, rouge }: { label: string; valeur: number; rouge?: boolean }) => (
  <div className={`card p-3 ${rouge && valeur > 0 ? 'border border-red-300' : ''}`}>
    <p className="text-xs font-medium text-slate-500">{label}</p>
    <p className={`mt-1 text-2xl font-bold ${rouge && valeur > 0 ? 'text-red-700' : 'text-navy-700'}`}>{valeur}</p>
  </div>
);

export default function PretsBiblio({ peutGerer, version, onChange }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [prets, setPrets] = useState<Pret[]>([]);
  const [abonnes, setAbonnes] = useState<AbonneCourt[]>([]);
  const [dispos, setDispos] = useState<ExemplaireDispo[]>([]);
  const [filtre, setFiltre] = useState<Filtre>('cours');
  const [nouveau, setNouveau] = useState(false);
  const [rechAb, setRechAb] = useState('');
  const [rechEx, setRechEx] = useState('');
  const [abonneId, setAbonneId] = useState('');
  const [exemplaireId, setExemplaireId] = useState('');
  const [jours, setJours] = useState('14');
  const [retourId, setRetourId] = useState<string | null>(null);
  const [etatRetour, setEtatRetour] = useState('bon');
  const [obs, setObs] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data: st } = await supabase.rpc('statistiques_bibliotheque');
    setStats((st as Stats | null) ?? null);
    const { data } = await supabase
      .from('biblio_prets')
      .select(
        'id, date_pret, date_retour_prevue, date_retour, etat_retour, observation, biblio_exemplaires(code, biblio_ouvrages(titre)), biblio_abonnes(numero, nom, prenom)',
      )
      .order('date_pret', { ascending: false })
      .limit(300);
    setPrets((data ?? []) as unknown as Pret[]);
    if (peutGerer) {
      const [a, e] = await Promise.all([
        supabase.from('biblio_abonnes').select('id, numero, nom, prenom').eq('statut', 'actif').order('nom'),
        supabase.from('biblio_exemplaires').select('id, code, biblio_ouvrages(titre)').eq('statut', 'disponible').order('code'),
      ]);
      setAbonnes((a.data ?? []) as AbonneCourt[]);
      setDispos((e.data ?? []) as unknown as ExemplaireDispo[]);
    }
  }, [peutGerer]);

  useEffect(() => {
    void charger();
  }, [charger, version]);

  const messageErreur = (m: string): string => {
    if (m.includes('retard')) return 'Cet abonné a un prêt en retard : prêt refusé.';
    if (m.includes('Limite')) return 'Limite de 3 prêts en cours atteinte pour cet abonné.';
    if (m.includes('suspendu')) return 'Cet abonné est suspendu : prêt refusé.';
    if (m.includes('pas disponible')) return "Cet exemplaire n'est plus disponible.";
    return 'Opération refusée : réservée au responsable de la bibliothèque.';
  };

  const preter = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const nbJours = Number(jours);
    if (!Number.isInteger(nbJours) || nbJours < 1 || nbJours > 60) {
      setErreur('La durée doit être comprise entre 1 et 60 jours.');
      return;
    }
    setEnvoi(true);
    const { data, error } = await supabase.rpc('preter_exemplaire', {
      p_exemplaire: exemplaireId,
      p_abonne: abonneId,
      p_jours: nbJours,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageErreur(error.message));
      void charger();
      return;
    }
    setMessage(`Prêt enregistré. Retour prévu le ${dateFr(String(data))}.`);
    setAbonneId('');
    setExemplaireId('');
    setRechAb('');
    setRechEx('');
    setJours('14');
    void charger();
    onChange();
  };

  const retourner = async (id: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.rpc('retourner_exemplaire', {
      p_pret: id,
      p_etat: etatRetour,
      p_obs: obs.trim() || null,
    });
    if (error) {
      setErreur(
        error.message.includes('déjà')
          ? 'Ce prêt est déjà clôturé.'
          : 'Retour refusé : réservé au responsable de la bibliothèque.',
      );
      return;
    }
    setMessage(etatRetour === 'perdu' ? 'Retour enregistré : exemplaire déclaré perdu.' : 'Retour enregistré.');
    setRetourId(null);
    setObs('');
    setEtatRetour('bon');
    void charger();
    onChange();
  };

  const aujourd = aujourdhui();
  const enCours = prets.filter((p) => p.date_retour === null);
  const enRetard = enCours.filter((p) => p.date_retour_prevue < aujourd);
  const liste = filtre === 'cours' ? enCours : filtre === 'retard' ? enRetard : prets.filter((p) => p.date_retour !== null);

  const motsAb = normaliser(rechAb).split(/\s+/).filter(Boolean);
  const abonnesVisibles = abonnes.filter((a) => {
    if (motsAb.length === 0) return true;
    const t = normaliser(`${a.nom} ${a.prenom} ${a.numero}`);
    return motsAb.every((m) => t.includes(m));
  });
  const motsEx = normaliser(rechEx).split(/\s+/).filter(Boolean);
  const disposVisibles = dispos.filter((x) => {
    if (motsEx.length === 0) return true;
    const t = normaliser(`${x.code} ${premier(x.biblio_ouvrages)?.titre ?? ''}`);
    return motsEx.every((m) => t.includes(m));
  });

  const styleFiltre = (actif: boolean) =>
    `flex-1 rounded-lg px-2 py-2 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <section className="space-y-4">
      {stats && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Carte label="Ouvrages" valeur={stats.ouvrages} />
          <Carte label="Exemplaires disponibles" valeur={stats.disponibles} />
          <Carte label="Empruntés" valeur={stats.empruntes} />
          <Carte label="En retard" valeur={stats.en_retard} rouge />
          <Carte label="Perdus" valeur={stats.perdus} />
          <Carte label="Abonnés actifs" valeur={stats.abonnes} />
        </div>
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Enregistrer un prêt'}
          </button>
          {nouveau && (
            <form onSubmit={preter} className="card mt-3 space-y-3 p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-navy-800">Nouveau prêt</h3>
              <input aria-label="Chercher un abonné" placeholder="Chercher un abonné (nom, numéro)" value={rechAb} onChange={(ev) => setRechAb(ev.target.value)} className={champ} />
              <select aria-label="Abonné" required value={abonneId} onChange={(ev) => setAbonneId(ev.target.value)} className={champ}>
                <option value="">Abonné…</option>
                {abonnesVisibles.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.numero} · {a.nom} {a.prenom}
                  </option>
                ))}
              </select>
              <input aria-label="Chercher un exemplaire" placeholder="Chercher un exemplaire (titre, code)" value={rechEx} onChange={(ev) => setRechEx(ev.target.value)} className={champ} />
              <select aria-label="Exemplaire" required value={exemplaireId} onChange={(ev) => setExemplaireId(ev.target.value)} className={champ}>
                <option value="">Exemplaire disponible…</option>
                {disposVisibles.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.code} · {premier(x.biblio_ouvrages)?.titre ?? ''}
                  </option>
                ))}
              </select>
              <label className="block text-xs text-slate-600">
                Durée du prêt (jours)
                <input inputMode="numeric" value={jours} onChange={(ev) => setJours(ev.target.value)} className={`${champ} mt-1`} />
              </label>
              <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                {envoi ? 'Enregistrement…' : 'Enregistrer le prêt'}
              </button>
            </form>
          )}
        </div>
      )}

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={() => setFiltre('cours')} className={styleFiltre(filtre === 'cours')}>
          En cours ({enCours.length})
        </button>
        <button type="button" onClick={() => setFiltre('retard')} className={styleFiltre(filtre === 'retard')}>
          En retard ({enRetard.length})
        </button>
        <button type="button" onClick={() => setFiltre('historique')} className={styleFiltre(filtre === 'historique')}>
          Historique
        </button>
      </div>

      {liste.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun prêt dans cette liste.</p>
      ) : (
        liste.map((p) => {
          const ex = premier(p.biblio_exemplaires);
          const ab = premier(p.biblio_abonnes);
          const titre = ex ? (premier(ex.biblio_ouvrages)?.titre ?? '') : '';
          const retard = p.date_retour === null && p.date_retour_prevue < aujourd;
          return (
            <div key={p.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{titre}</p>
                  <p className="text-xs text-slate-500">Exemplaire {ex?.code}</p>
                </div>
                {retard && (
                  <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                    {joursRetard(p.date_retour_prevue)} j de retard
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700">
                {ab ? `${ab.nom} ${ab.prenom} (${ab.numero})` : 'Abonné'}
              </p>
              <p className="text-xs text-slate-600">
                Prêté le {dateFr(p.date_pret)} · Retour prévu le {dateFr(p.date_retour_prevue)}
                {p.date_retour ? ` · Rendu le ${dateFr(p.date_retour)} (${ETATS_RETOUR[p.etat_retour ?? ''] ?? ''})` : ''}
              </p>
              {p.observation && <p className="text-xs text-slate-600">{p.observation}</p>}
              {peutGerer && p.date_retour === null &&
                (retourId === p.id ? (
                  <div className="space-y-2">
                    <select aria-label="État au retour" value={etatRetour} onChange={(ev) => setEtatRetour(ev.target.value)} className={champ}>
                      {Object.entries(ETATS_RETOUR).map(([k, l]) => (
                        <option key={k} value={k}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <input aria-label="Observation" placeholder="Observation (facultatif)" value={obs} onChange={(ev) => setObs(ev.target.value)} className={champ} />
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void retourner(p.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                        Confirmer le retour
                      </button>
                      <button type="button" onClick={() => setRetourId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRetourId(p.id);
                      setEtatRetour('bon');
                      setObs('');
                    }}
                    className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
                  >
                    Enregistrer le retour
                  </button>
                ))}
            </div>
          );
        })
      )}
    </section>
  );
  }
