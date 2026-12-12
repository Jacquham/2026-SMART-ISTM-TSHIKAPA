import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { LIBELLE_TYPE_PUB, type BilanPub } from './types';

type Props = { version: number };

function Ligne({ libelle, nb, max }: { libelle: string; nb: number; max: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-slate-800">{libelle}</p>
        <p className="text-sm font-semibold text-navy-800">{nb}</p>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full bg-green-600" style={{ width: `${max > 0 ? Math.round((nb / max) * 100) : 0}%` }} />
      </div>
    </div>
  );
}

export default function BilanPublications({ version }: Props) {
  const [bilan, setBilan] = useState<BilanPub | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    supabase.rpc('bilan_publications').then(({ data, error }) => {
      if (!actif) return;
      if (error) {
        setErreur(true);
        return;
      }
      setErreur(false);
      setBilan(data as BilanPub);
    });
    return () => {
      actif = false;
    };
  }, [version]);

  if (erreur) return <p className="text-sm text-red-700">Bilan indisponible : vérifiez vos droits.</p>;
  if (!bilan) return <p className="text-sm text-slate-500">Chargement…</p>;
  if (bilan.par_annee.length === 0) return <p className="text-sm text-slate-500">Aucune publication publiée pour le moment.</p>;

  const maxAnnee = Math.max(...bilan.par_annee.map((x) => x.nb));
  const maxType = Math.max(...bilan.par_type.map((x) => x.nb));
  const maxAuteur = Math.max(...bilan.par_auteur.map((x) => x.nb));

  return (
    <div className="space-y-6">
      <div className="card space-y-2 p-4">
        <p className="text-sm font-semibold text-navy-800">Publications publiées par année</p>
        {bilan.par_annee.map((x) => (
          <Ligne key={String(x.annee)} libelle={x.annee ? String(x.annee) : 'Année non précisée'} nb={x.nb} max={maxAnnee} />
        ))}
      </div>
      <div className="card space-y-2 p-4">
        <p className="text-sm font-semibold text-navy-800">Par type</p>
        {bilan.par_type.map((x) => (
          <Ligne key={x.type} libelle={LIBELLE_TYPE_PUB[x.type] ?? x.type} nb={x.nb} max={maxType} />
        ))}
      </div>
      <div className="card space-y-2 p-4">
        <p className="text-sm font-semibold text-navy-800">Production par auteur (30 premiers)</p>
        {bilan.par_auteur.map((x) => (
          <Ligne key={x.nom} libelle={x.nom} nb={x.nb} max={maxAuteur} />
        ))}
      </div>
    </div>
  );
    }
