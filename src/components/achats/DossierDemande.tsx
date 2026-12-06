import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import ActionsDemande from './ActionsDemande';
import {
  COLONNES_LIGNE,
  LIBELLE_STATUT_DEMANDE,
  dateFr,
  fmt,
  type Demande,
  type LigneDemande,
} from './types';

type Props = {
  d: Demande;
  peutGerer: boolean;
  peutDecider: boolean;
  onChange: () => void;
  onFermer: () => void;
};

export default function DossierDemande({ d, peutGerer, peutDecider, onChange, onFermer }: Props) {
  const [lignes, setLignes] = useState<LigneDemande[]>([]);
  const [fournisseur, setFournisseur] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    supabase
      .from('demandes_achat_lignes')
      .select(COLONNES_LIGNE)
      .eq('demande_id', d.id)
      .order('designation')
      .then(({ data }) => {
        if (actif) setLignes((data ?? []) as LigneDemande[]);
      });
    return () => {
      actif = false;
    };
  }, [d.id]);

  useEffect(() => {
    let actif = true;
    if (!d.fournisseur_id) {
      setFournisseur(null);
      return;
    }
    supabase
      .from('fournisseurs')
      .select('nom')
      .eq('id', d.fournisseur_id)
      .maybeSingle()
      .then(({ data }) => {
        if (actif) setFournisseur((data as { nom: string } | null)?.nom ?? null);
      });
    return () => {
      actif = false;
    };
  }, [d.fournisseur_id]);

  const total = lignes.reduce((s, l) => s + Number(l.quantite) * Number(l.prix_estime), 0);

  return (
    <section className="card space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-lg font-bold text-navy-800">{d.objet}</p>
          <p className="text-xs text-slate-500">
            {d.reference} · {LIBELLE_STATUT_DEMANDE[d.statut]}
          </p>
        </div>
        <button type="button" onClick={onFermer} className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700">
          Fermer
        </button>
      </div>

      <div className="space-y-1 text-sm text-slate-700">
        {d.justification && <p>Justification : {d.justification}</p>}
        <p>Créée le {dateFr(d.cree_le.slice(0, 10))}</p>
        {fournisseur && <p>Fournisseur : {fournisseur}</p>}
        {d.date_commande && <p>Commandée le {dateFr(d.date_commande)}</p>}
        {d.date_reception && <p>Reçue le {dateFr(d.date_reception)}</p>}
        {d.motif_decision && <p className="text-xs text-slate-600">Motif de la décision : {d.motif_decision}</p>}
        {d.motif_annulation && <p className="text-xs text-slate-600">Motif de l'annulation : {d.motif_annulation}</p>}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Lignes de la demande</p>
        {lignes.length === 0 ? (
          <p className="text-xs text-slate-500">Chargement…</p>
        ) : (
          lignes.map((l) => (
            <div key={l.id} className="rounded-lg bg-slate-50 p-2">
              <p className="text-sm font-semibold text-navy-800">{l.designation}</p>
              <p className="text-xs text-slate-600">
                {l.quantite} × {fmt(l.prix_estime, d.devise)} = {fmt(Number(l.quantite) * Number(l.prix_estime), d.devise)}
                {l.article_id ? ' · Article du stock' : ' · Hors stock'}
              </p>
            </div>
          ))
        )}
        <p className="text-sm font-bold text-navy-800">Total estimé : {fmt(total, d.devise)}</p>
      </div>

      <ActionsDemande d={d} peutGerer={peutGerer} peutDecider={peutDecider} onChange={onChange} />
    </section>
  );
      }
