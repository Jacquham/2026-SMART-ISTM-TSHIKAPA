import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_CATEGORIE_EQ, LIBELLE_ETAT_EQ, aujourdhui, dateFr, type Equipement } from './types';

type Props = {
  laboId: string;
  equipements: Equipement[];
  peutGerer: boolean;
  onChange: () => void;
};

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

const messageRpc = (m: string): string => {
  if (m.includes('futur')) return 'La date ne peut pas être dans le futur.';
  if (m.includes('Décrivez')) return 'Décrivez la panne.';
  if (m.includes('retiré')) return "Cet équipement est retiré de l'inventaire.";
  return 'Opération refusée : réservée au secrétariat général administratif.';
};

export default function EquipementsLabo({ laboId, equipements, peutGerer, onChange }: Props) {
  const { session } = useAuth();
  const [nouveau, setNouveau] = useState(false);
  const [formEq, setFormEq] = useState(VIDE_EQ);
  const [panneEqId, setPanneEqId] = useState<string | null>(null);
  const [formPanne, setFormPanne] = useState({ description: '', date: aujourdhui() });
  const [qteId, setQteId] = useState<string | null>(null);
  const [qte, setQte] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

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
      labo_id: laboId,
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
    onChange();
  };

  return (
    <div className="space-y-3">
      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Ajouter un équipement'}
          </button>
          {nouveau && (
            <form onSubmit={ajouterEquipement} className="mt-3 space-y-3 rounded-lg border border-slate-200 p-3">
              <input
                aria-label="Désignation"
                placeholder="Désignation"
                required
                value={formEq.designation}
                onChange={(ev) => setFormEq({ ...formEq, designation: ev.target.value })}
                className={champ}
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Catégorie"
                  value={formEq.categorie}
                  onChange={(ev) => setFormEq({ ...formEq, categorie: ev.target.value })}
                  className={champ}
                >
                  {Object.entries(LIBELLE_CATEGORIE_EQ).map(([cle, texte]) => (
                    <option key={cle} value={cle}>
                      {texte}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="État"
                  value={formEq.etat}
                  onChange={(ev) => setFormEq({ ...formEq, etat: ev.target.value })}
                  className={champ}
                >
                  {ETATS_MANUELS.map((cle) => (
                    <option key={cle} value={cle}>
                      {LIBELLE_ETAT_EQ[cle]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  aria-label="Référence"
                  placeholder="Référence ou n° de série"
                  value={formEq.reference}
                  onChange={(ev) => setFormEq({ ...formEq, reference: ev.target.value })}
                  className={champ}
                />
                <input
                  aria-label="Quantité"
                  inputMode="numeric"
                  placeholder="Quantité"
                  required
                  value={formEq.quantite}
                  onChange={(ev) => setFormEq({ ...formEq, quantite: ev.target.value })}
                  className={champ}
                />
              </div>
              <label className="block text-xs text-slate-600">
                Date d'acquisition (facultatif)
                <input
                  type="date"
                  max={aujourdhui()}
                  value={formEq.date_acquisition}
                  onChange={(ev) => setFormEq({ ...formEq, date_acquisition: ev.target.value })}
                  className={`${champ} mt-1`}
                />
              </label>
              <input
                aria-label="Observations"
                placeholder="Observations (facultatif)"
                value={formEq.observations}
                onChange={(ev) => setFormEq({ ...formEq, observations: ev.target.value })}
                className={champ}
              />
              <button
                type="submit"
                disabled={envoi}
                className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white disabled:opacity-50"
              >
                {envoi ? 'Enregistrement…' : "Enregistrer l'équipement"}
              </button>
            </form>
          )}
        </div>
      )}

      {equipements.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun équipement dans ce laboratoire.</p>
      ) : (
        equipements.map((x) => (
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
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleurEtat[x.etat] ?? 'bg-slate-100 text-slate-600'}`}
              >
                {LIBELLE_ETAT_EQ[x.etat] ?? x.etat}
              </span>
            </div>
            {x.date_acquisition && <p className="text-xs text-slate-500">Acquis le {dateFr(x.date_acquisition)}</p>}
            {x.observations && <p className="text-xs text-slate-600">{x.observations}</p>}
            {!x.actif && <p className="text-xs text-red-700">Retiré de l'inventaire</p>}

            {peutGerer && x.actif && x.etat === 'en_panne' && (
              <p className="text-xs text-slate-500">Résolvez la panne dans l'onglet Pannes pour changer l'état.</p>
            )}
            {peutGerer && x.actif && x.etat !== 'en_panne' && (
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

            {peutGerer && x.actif && qteId === x.id && (
              <div className="flex gap-2">
                <input
                  aria-label="Nouvelle quantité"
                  inputMode="numeric"
                  value={qte}
                  onChange={(ev) => setQte(ev.target.value)}
                  className={champ}
                />
                <button
                  type="button"
                  onClick={() => void sauverQuantite(x.id)}
                  className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setQteId(null)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                >
                  Annuler
                </button>
              </div>
            )}

            {peutGerer && x.actif && panneEqId === x.id && (
              <form onSubmit={(ev) => void signaler(ev, x.id)} className="space-y-2 rounded-lg bg-slate-50 p-2">
                <textarea
                  aria-label="Description de la panne"
                  placeholder="Description de la panne"
                  required
                  rows={2}
                  value={formPanne.description}
                  onChange={(ev) => setFormPanne({ ...formPanne, description: ev.target.value })}
                  className={champ}
                />
                <label className="block text-xs text-slate-600">
                  Date du signalement
                  <input
                    type="date"
                    max={aujourdhui()}
                    required
                    value={formPanne.date}
                    onChange={(ev) => setFormPanne({ ...formPanne, date: ev.target.value })}
                    className={`${champ} mt-1`}
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={envoi}
                    className="rounded-lg bg-red-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Signaler la panne
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanneEqId(null)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            )}

            {peutGerer && x.actif && (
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
  );
}
