import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import EquipementsLabo from './EquipementsLabo';
import PannesLabo from './PannesLabo';
import {
  COLONNES_EQUIPEMENT,
  COLONNES_PANNE,
  LIBELLE_STATUT_LABO,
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

export default function DossierLabo({ l, peutGerer, onChange, onFermer }: Props) {
  const [section, setSection] = useState<Section>('equipements');
  const [equipements, setEquipements] = useState<Equipement[]>([]);
  const [pannes, setPannes] = useState<Panne[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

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

  const recharger = () => {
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
      setErreur('Modification refusée : réservée au secrétariat général administratif.');
      return;
    }
    setMessage(l.statut === 'actif' ? 'Laboratoire fermé.' : 'Laboratoire rouvert.');
    onChange();
  };

  const visibles = peutGerer ? equipements : equipements.filter((x) => x.actif);
  const pannesVisibles = pannes.filter((p) => {
    const eq = equipements.find((x) => x.id === p.equipement_id);
    return eq ? peutGerer || eq.actif : false;
  });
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
        <button
          type="button"
          onClick={onFermer}
          className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700"
        >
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

      {erreur && <p className="text-sm text-red-700">{erreur}</p>}
      {message && <p className="text-sm text-green-700">{message}</p>}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setSection('equipements')} className={styleOnglet(section === 'equipements')}>
          Équipements ({visibles.length})
        </button>
        <button type="button" onClick={() => setSection('pannes')} className={styleOnglet(section === 'pannes')}>
          Pannes ({ouvertes} ouverte(s))
        </button>
      </div>

      {section === 'equipements' && (
        <EquipementsLabo laboId={l.id} equipements={visibles} peutGerer={peutGerer} onChange={recharger} />
      )}

      {section === 'pannes' && (
        <PannesLabo equipements={equipements} pannes={pannesVisibles} peutGerer={peutGerer} onChange={recharger} />
      )}
    </section>
  );
}
