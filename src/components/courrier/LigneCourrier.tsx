import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import PiecesCourrier from './PiecesCourrier';
import { LIBELLE_PRIORITE, LIBELLE_SERVICE, LIBELLE_STATUT, type Courrier } from './types';

type Props = { c: Courrier; estSgad: boolean; onChange: () => void };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const classes = { enregistre: 'badge-attente', en_traitement: 'badge-attente', traite: 'badge-ok', archive: 'badge-ok' };

export default function LigneCourrier({ c, estSgad, onChange }: Props) {
  const { aRole } = useAuth();
  const [statut, setStatut] = useState(c.statut === 'archive' ? 'traite' : c.statut);
  const [note, setNote] = useState('');
  const [pieces, setPieces] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const aujourdhui = new Date().toISOString().slice(0, 10);
  const ouvert = c.statut === 'enregistre' || c.statut === 'en_traitement';
  const enRetard = ouvert && c.echeance !== null && c.echeance < aujourdhui;
  const peutTraiter = (estSgad || aRole(c.service_concerne)) && c.statut !== 'archive';

  const appliquer = async (nouveau: string) => {
    setErreur(null);
    const { error } = await supabase.rpc('changer_statut_courrier', { p_id: c.id, p_statut: nouveau, p_note: note });
    if (error) {
      setErreur(error.message);
      return;
    }
    setNote('');
    onChange();
  };

  return (
    <li className={`card border-l-4 p-3 ${c.priorite === 'normale' ? 'border-l-navy-700' : 'border-l-red-600'}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-xs text-navy-700">{c.numero}</p>
        <span className="flex flex-wrap justify-end gap-1">
          {enRetard && <span className="badge-alerte">En retard</span>}
          {c.priorite !== 'normale' && <span className="badge-alerte">{LIBELLE_PRIORITE[c.priorite]}</span>}
          <span className={classes[c.statut]}>{LIBELLE_STATUT[c.statut]}</span>
        </span>
      </div>
      <p className="mt-1 font-semibold text-navy-800">{c.objet}</p>
      <p className="text-sm text-slate-600">
        {c.sens === 'entrant' ? 'De' : 'À'} : {c.correspondant}
      </p>
      <p className="text-xs text-slate-500">
        {c.sens === 'entrant' ? 'Reçu' : 'Envoyé'} le {new Date(c.date_courrier).toLocaleDateString('fr-FR')} · Service :{' '}
        {LIBELLE_SERVICE[c.service_concerne] ?? c.service_concerne}
        {c.echeance ? ` · Échéance : ${new Date(c.echeance).toLocaleDateString('fr-FR')}` : ''}
      </p>
      {c.reference_externe && <p className="text-xs text-slate-500">Réf. : {c.reference_externe}</p>}
      {c.note_traitement && <p className="mt-1 text-xs text-slate-600">Suivi : {c.note_traitement}</p>}

      {peutTraiter && (
        <div className="mt-2 space-y-2">
          <div className="flex gap-2">
            <select aria-label="Statut du traitement" value={statut} onChange={(ev) => setStatut(ev.target.value as typeof statut)} className="rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-sm">
              <option value="enregistre">Enregistré</option>
              <option value="en_traitement">En traitement</option>
              <option value="traite">Traité</option>
            </select>
            <input aria-label="Note de suivi" placeholder="Note de suivi (facultatif)" value={note} onChange={(ev) => setNote(ev.target.value)} className={champ} />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => appliquer(statut)} className="btn-primary flex-1">
              Enregistrer le suivi
            </button>
            {estSgad && c.statut === 'traite' && (
              <button type="button" onClick={() => appliquer('archive')} className="btn-gold flex-1">
                Archiver
              </button>
            )}
          </div>
        </div>
      )}

      <button type="button" onClick={() => setPieces(!pieces)} className="btn-secondary mt-2">
        {pieces ? 'Masquer les pièces' : 'Voir les pièces'}
      </button>
      {pieces && <PiecesCourrier courrierId={c.id} peutAjouter={estSgad && c.statut !== 'archive'} />}
      {erreur && <p className="mt-2 text-xs text-red-600">{erreur}</p>}
    </li>
  );
        }
