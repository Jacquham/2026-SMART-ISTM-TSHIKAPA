import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import {
  COLONNES_EQUIPEMENT,
  COLONNES_PANNE,
  LIBELLE_CATEGORIE_EQ,
  LIBELLE_ETAT_EQ,
  LIBELLE_PANNE,
  LIBELLE_STATUT_LABO,
  aujourdhui,
  dateFr,
  type Equipement,
  type Labo,
  type Panne,
} from './types';

type Props = {
  l: Labo;
  peutGerer: boolean;
  onChange: () => void;
  onFermer: () => void;
};

type Section = 'equipements' | 'pannes';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

// « En panne » ne se choisit pas à la main : il vient du signalement d'une panne.
const ETATS_MANUELS = ['bon', 'usage', 'hors_service'];

const VIDE_EQ = {
  designation: '',
  categorie: 'instrument',
  reference: '',
  quantite: '1',
  etat: 'bon',
  date_acquisition: '',
  observations: '',
};

const couleurEtat: Record<string, string> = {
  bon: 'bg-green-50 text-green-700',
  usage: 'bg-gold-100 text-navy-900',
  en_panne: 'bg-red-50 text-red-700',
  hors_service: 'bg-slate-100 text-slate-600',
};

const couleurPanne: Record<string, string> = {
  signale: 'bg-red-50 text-red-700',
  en_cours: 'bg-gold-100 text-navy-900',
  resolu: 'bg-green-50 text-green-700',
};

const messageRpc = (m: string): string => {
  if (m.includes('futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('Décrivez')) return 'Décrivez la panne.';
  if (m.includes('retiré')) return "Cet équipement est retiré de l'inventaire.";
  if (m.includes('déjà résolue')) return 'Cette panne est déjà résolue.';
  if (m.includes('Indiquez comment')) return 'Indiquez comment la panne a été résolue.';
  return 'Opération refusée : réservée au secrétariat général administratif.';
};

export default function DossierLabo({ l, peutGerer, onChange, onFermer }: Props) {
  const { session } = useAuth();
  const [section, setSection] = useState<Section>('equipements');
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [pannes, setPannes] = useState<Panne[]>([]);
  const [nouveau, setNouveau] = useState(false);
  const [formEq, setFormEq] = useState(VIDE_EQ);
  const [panneEqId, setPanneEqId] = useState<string | null>(null);
  const [formPanne, setFormPanne] = useState({ description: '', date: aujourdhui() });
  const [resolId, setResolId] = useState<string | null>(null);
  const [resolution, setResolution] = useState('');
  const [qteId, setQteId] = useState<string | null>(null);
  const [qte, setQte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data: eqs } = await supabase
      .from('labo_equipements')
      .select(COLONNES_EQUIPEMENT)
      .eq('labo_id', l.id)
      .order('designation');
    const liste = (eqs ?? []) as Equipement[];
    setEquipements(liste);
    if (liste.length === 0) {
      setPannes([]);
      return;
    }
    const { data: ps } = await supabase
      .from('labo_pannes')
      .select(COLONNES_PANNE)
      .in(
        'equipement_id',
        liste.map((x) => x.id),
      )
      .order('date_signalement', { ascending: false });
    setPannes((ps ?? []) as Panne[]);
  }, [l.id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const refus = () => setErreur('Modification refusée : réservée au secrétariat général administratif.');

  const ajouterEquipement = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    const quantite = Number(formEq.quantite);
    if (!Number.isInteger(quantite) || quantite < 1) {
      setErreur('La quantité doit être un nombre entier supérieur à zéro.');
      return;
    }
    setEnvoi(true);
    const { error } = await supabase.from('labo_equipements').insert({
      labo_id: l.id,
      designation: formEq.designation.trim(),
      categorie: formEq.categorie,
      reference: formEq.reference.trim() || null,
      quantite,
      etat: formEq.etat,
      date_acquisition: formEq.date_acquisition || null,
      observations: formEq.observations.trim() || null,
      cree_par: session?.user.id,
    });
    setEnvoi(false);
    if (error) {
      refus();
      return;
    }
    setMessage(`Équipement ajouté : ${formEq.designation.trim()}`);
    setFormEq(VIDE_EQ);
    void charger();
    onChange();
  };

  const modifier = async (id: string, valeurs: Partial<Equipement>, texte: string) => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.from('labo_equipements').update(valeurs).eq('id', id);
    if (error) {
      refus();
      return;
    }
    setMessage(texte);
    void charger();
    onChange();
  };

  const sauverQuantite = async (id: string) => {
    const n = Number(qte);
    if (!Number.isInteger(n) || n < 1) {
      setErreur('La quantité doit être un nombre entier supérieur à zéro.');
      return;
    }
    await modifier(id, { quantite: n }, 'Quantité modifiée.');
    setQteId(null);
  };

  const signaler = async (e: FormEvent, equipementId: string) => {
    e.preventDefault();
    setErreur(null);
    setMessage(null);
    setEnvoi(true);
    const { error } = await supabase.rpc('signaler_panne', {
      p_equipement: equipementId,
      p_description: formPanne.description,
      p_date: formPanne.date,
    });
    setEnvoi(false);
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage('Panne signalée : l’équipement est passé « en panne ».');
    setPanneEqId(null);
    setFormPanne({ description: '', date: aujourdhui() });
    void charger();
    onChange();
  };

  const traiter = async (id: string, statut: 'en_cours' | 'resolu') => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase.rpc('traiter_panne', {
      p_id: id,
      p_statut: statut,
      p_resolution: statut === 'resolu' ? resolution : null,
    });
    if (error) {
      setErreur(messageRpc(error.message));
      return;
    }
    setMessage(statut === 'resolu' ? 'Panne résolue.' : 'Panne prise en charge.');
    setResolId(null);
    setResolution('');
    void charger();
    onChange();
  };

  const basculerLabo = async () => {
    setErreur(null);
    setMessage(null);
    const { error } = await supabase
      .from('labos')
      .update({ statut: l.statut === 'actif' ? 'ferme' : 'actif' })
      .eq('id', l.id);
    if (error) {
      refus();
      return;
    }
    setMessage(l.statut === 'actif' ? 'Laboratoire fermé.' : 'Laboratoire rouvert.');
    onChange();
  };

  const visibles = peutGerer ? equipements : equipements.filter((x) => x.actif);
  const parId = new Map(equipements.map((x) => [x.id, x]));
  const pannesVisibles = pannes.filter((p) => {
    const eq = parId.get(p.equipement_id);
    return eq ? peutGerer || eq.actif : false;
  });
  const ordre = { signale: 0, en_cours: 1, resolu: 2 } as const;
  const pannesTriees = [...pannesVisibles].sort((a, b) => ordre[a.statut] - ordre[b.statut]);
  const ouvertes = pannesVisibles.filter((p) => p.statut !== 'resolu').length;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{l.nom}</p>
          <p className="text-xs text-slate-500">
            {l.code} · {LIBELLE_STATUT_LABO[l.statut]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        {l.localisation && <p>Localisation : {l.localisation}</p>}
        {l.responsable && <p>Responsable : {l.responsable}</p>}
        {l.capacite && <p>Capacité : {l.capacite} places</p>}
        {l.observations && <p className="text-xs text-slate-600">{l.observations}</p>}
        {ouvertes > 0 && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {ouvertes} panne(s) ouverte(s) dans ce laboratoire
          </p>
        )}
      </div>

      {peutGerer && (
        <button
          type="button"
          onClick={() => void basculerLabo()}
          className={`rounded-lg border px-3 py-2 text-sm ${
            l.statut === 'actif' ? 'border-red-300 text-red-700' : 'border-green-300 text-green-700'
          }`}
        >
          {l.statut === 'actif' ? 'Fermer le laboratoire' : 'Rouvrir le laboratoire'}
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setSection('equipements')} className={styleOnglet(section === 'equipements')}>
          Équipements ({visibles.length})
        </button>
        <button type="button" onClick={() => setSection('pannes')} className={styleOnglet(section === 'pannes')}>
          Pannes ({ouvertes} ouverte(s))
        </button>
      </div>

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {section === 'equipements' && (
        <div className="space-y-3">
          {peutGerer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Ajouter un équipement'}
              </button>
              {nouveau && (
                <form onSubmit={ajouterEquipement} className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3">
                  <input aria-label="Désignation" placeholder="Désignation" required value={formEq.designation} onChange={(ev) => setFormEq({ ...formEq, designation: ev.target.value })} className={champ} />
                  <div className="grid grid-cols-2 gap-3">
                    <select aria-label="Catégorie" value={formEq.categorie} onChange={(ev) => setFormEq({ ...formEq, categorie: ev.target.value })} className={champ}>
                      {Object.entries(LIBELLE_CATEGORIE_EQ).map(([cle, texte]) => (
                        <option key={cle} value={cle}>
                          {texte}
                        </option>
                      ))}
                    </select>
                    <select aria-label="État" value={formEq.etat} onChange={(ev) => setFormEq({ ...formEq, etat: ev.target.value })} className={champ}>
                      {ETATS_MANUELS.map((cle) => (
                        <option key={cle} value={cle}>
                          {LIBELLE_ETAT_EQ[cle]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input aria-label="Référence" placeholder="Référence ou n° de série" value={formEq.reference} onChange={(ev) => setFormEq({ ...formEq, reference: ev.target.value })} className={champ} />
                    <input aria-label="Quantité" inputMode="numeric" placeholder="Quantité" required value={formEq.quantite} onChange={(ev) => setFormEq({ ...formEq, quantite: ev.target.value })} className={champ} />
                  </div>
                  <label className="block text-xs text-slate-600">
                    Date d'acquisition (facultatif)
                    <input type="date" max={aujourdhui()} value={formEq.date_acquisition} onChange={(ev) => setFormEq({ ...formEq, date_acquisition: ev.target.value })} className={`${champ} mt-1`} />
                  </label>
                  <input aria-label="Observations" placeholder="Observations (facultatif)" value={formEq.observations} onChange={(ev) => setFormEq({ ...formEq, observations: ev.target.value })} className={champ} />
                  <button type="submit" disabled={envoi} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50">
                    {envoi ? 'Enregistrement…' : "Enregistrer l'équipement"}
                  </button>
                </form>
              )}
            </div>
          )}

          {visibles.length === 0 ? (
            <p className="text-sm text-slate-500">Aucun équipement dans ce laboratoire.</p>
          ) : (
            visibles.map((x) => (
              <div key={x.id} className={`space-y-2 rounded-lg border border-slate-200 p-3 ${x.actif ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-navy-800">{x.designation}</p>
                    <p className="text-xs text-slate-500">
                      {[LIBELLE_CATEGORIE_EQ[x.categorie] ?? x.categorie, x.reference, `Quantité : ${x.quantite}`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleurEtat[x.etat] ?? 'bg-slate-100 text-slate-600'}`}>
                    {LIBELLE_ETAT_EQ[x.etat] ?? x.etat}
                  </span>
                </div>
                {x.date_acquisition && <p className="text-xs text-slate-500">Acquis le {dateFr(x.date_acquisition)}</p>}
                {x.observations && <p className="text-xs text-slate-600">{x.observations}</p>}
                {!x.actif && <p className="text-xs text-red-700">Retiré de l'inventaire</p>}

                {peutGerer && x.actif && (
                  <div className="space-y-2">
                    {x.etat === 'en_panne' ? (
                      <p className="text-xs text-slate-500">Résolvez la panne dans l'onglet Pannes pour changer l'état.</p>
                    ) : (
                      <select
                        aria-label={`État de ${x.designation}`}
                        value={x.etat}
                        onChange={(ev) => void modifier(x.id, { etat: ev.target.value }, 'État modifié.')}
                        className={champ}
                      >
                        {ETATS_MANUELS.map((cle) => (
                          <option key={cle} value={cle}>
                            {LIBELLE_ETAT_EQ[cle]}
                          </option>
                        ))}
                      </select>
                    )}

                    {qteId === x.id ? (
                      <div className="flex gap-2">
                        <input aria-label="Nouvelle quantité" inputMode="numeric" value={qte} onChange={(ev) => setQte(ev.target.value)} className={champ} />
                        <button type="button" onClick={() => void sauverQuantite(x.id)} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                          OK
                        </button>
                        <button type="button" onClick={() => setQteId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                          Annuler
                        </button>
                      </div>
                    ) : null}

                    {panneEqId === x.id ? (
                      <form onSubmit={(ev) => void signaler(ev, x.id)} className="space-y-2 rounded-lg bg-slate-50 p-2">
                        <textarea aria-label="Description de la panne" placeholder="Description de la panne" required rows={2} value={formPanne.description} onChange={(ev) => setFormPanne({ ...formPanne, description: ev.target.value })} className={champ} />
                        <label className="block text-xs text-slate-600">
                          Date du signalement
                          <input type="date" max={aujourdhui()} required value={formPanne.date} onChange={(ev) => setFormPanne({ ...formPanne, date: ev.target.value })} className={`${champ} mt-1`} />
                        </label>
                        <div className="flex gap-2">
                          <button type="submit" disabled={envoi} className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50">
                            Signaler la panne
                          </button>
                          <button type="button" onClick={() => setPanneEqId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                            Annuler
                          </button>
                        </div>
                      </form>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {panneEqId !== x.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setPanneEqId(x.id);
                            setFormPanne({ description: '', date: aujourdhui() });
                          }}
                          className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700"
                        >
                          Signaler une panne
                        </button>
                      )}
                      {qteId !== x.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setQteId(x.id);
                            setQte(String(x.quantite));
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                        >
                          Modifier la quantité
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void modifier(x.id, { actif: false }, 'Équipement retiré de l’inventaire.')}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                      >
                        Retirer
                      </button>
                    </div>
                  </div>
                )}

                {peutGerer && !x.actif && (
                  <button
                    type="button"
                    onClick={() => void modifier(x.id, { actif: true }, 'Équipement remis dans l’inventaire.')}
                    className="rounded-lg border border-green-300 px-3 py-2 text-sm text-green-700"
                  >
                    Remettre dans l'inventaire
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {section === 'pannes' && (
        <div className="space-y-3">
          {pannesTriees.length === 0 ? (
            <p className="text-sm text-slate-500">Aucune panne enregistrée.</p>
          ) : (
            pannesTriees.map((p) => {
              const eq = parId.get(p.equipement_id);
              return (
                <div key={p.id} className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-navy-800">{eq?.designation ?? 'Équipement'}</p>
                      <p className="text-xs text-slate-500">Signalée le {dateFr(p.date_signalement)}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleurPanne[p.statut]}`}>
                      {LIBELLE_PANNE[p.statut]}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{p.description}</p>
                  {p.statut === 'resolu' && (
                    <p className="text-xs text-slate-600">
                      Résolue{p.date_resolution ? ` le ${dateFr(p.date_resolution)}` : ''} : {p.resolution}
                    </p>
                  )}
                  {peutGerer && p.statut !== 'resolu' && (
                    <div className="space-y-2">
                      {resolId === p.id ? (
                        <>
                          <input aria-label="Résolution" placeholder="Comment la panne a-t-elle été résolue ?" value={resolution} onChange={(ev) => setResolution(ev.target.value)} className={champ} />
                          <div className="flex gap-2">
                            <button type="button" onClick={() => void traiter(p.id, 'resolu')} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white">
                              Confirmer la résolution
                            </button>
                            <button type="button" onClick={() => setResolId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
                              Annuler
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {p.statut === 'signale' && (
                            <button type="button" onClick={() => void traiter(p.id, 'en_cours')} className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                              Prendre en charge
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setResolId(p.id);
                              setResolution('');
                            }}
                            className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white"
                          >
                            Marquer comme résolue
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    /section>
  );
      }
