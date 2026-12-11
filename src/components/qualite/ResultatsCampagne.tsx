import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  COLONNES_FICHE,
  LIBELLE_EVALUATEUR,
  dateFr,
  fmtNombre,
  type Campagne,
  type Fiche,
  type ResultatsCampagne as Resultats,
} from './types';

type Props = { c: Campagne; version: number };

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

function Barre({ valeur }: { valeur: number | null }) {
  const pct = valeur === null ? 0 : Math.max(0, Math.min(100, (Number(valeur) / 5) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className="h-full bg-green-600" style={{ width: `${pct}%` }} />
    </div>
  );
}

const classeNote = (m: number | null): string => (m !== null && Number(m) < 3 ? 'text-red-700' : 'text-navy-800');

export default function ResultatsCampagne({ c, version }: Props) {
  const [res, setRes] = useState<Resultats | null>(null);
  const [fiches, setFiches] = useState<Fiche[]>([]);
  const [tri, setTri] = useState('nom');
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let actif = true;
    supabase.rpc('resultats_campagne', { p_id: c.id }).then(({ data, error }) => {
      if (!actif) return;
      if (error) {
        setErreur(true);
        return;
      }
      setErreur(false);
      setRes(data as Resultats);
    });
    supabase
      .from('qualite_evaluations')
      .select(COLONNES_FICHE)
      .eq('campagne_id', c.id)
      .not('commentaire', 'is', null)
      .order('cree_le', { ascending: false })
      .limit(30)
      .then(({ data }) => {
        if (actif) setFiches((data ?? []) as Fiche[]);
      });
    return () => {
      actif = false;
    };
  }, [c.id, version]);

  if (erreur) return <p className="text-sm text-red-700">Résultats indisponibles : vérifiez vos droits.</p>;
  if (!res) return <p className="text-sm text-slate-500">Chargement…</p>;
  if (res.nb === 0) return <p className="text-sm text-slate-500">Aucune fiche saisie pour cette campagne.</p>;

  const objets = [...res.objets].sort((a, b) =>
    tri === 'nom' ? a.objet.localeCompare(b.objet) : (a.moyenne ?? 99) - (b.moyenne ?? 99),
  );

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-navy-50 p-3">
        <p className="text-xs text-slate-600">{res.nb} fiche(s) · moyenne globale</p>
        <p className={`text-2xl font-bold ${classeNote(res.moyenne_globale)}`}>{fmtNombre(res.moyenne_globale)} / 5</p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">Moyenne par critère</p>
        {c.criteres.map((critere, i) => (
          <div key={`${i}-${critere}`} className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-slate-800">{critere}</p>
              <p className={`text-sm font-semibold ${classeNote(res.moyennes[i] ?? null)}`}>{fmtNombre(res.moyennes[i] ?? null)}</p>
            </div>
            <Barre valeur={res.moyennes[i] ?? null} />
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-navy-800">{c.cible === 'enseignement' ? 'Par enseignement' : 'Par service'}</p>
        <select aria-label="Classement" value={tri} onChange={(ev) => setTri(ev.target.value)} className={champ}>
          <option value="nom">Classer par nom</option>
          <option value="faibles">Moins bien notés d'abord</option>
        </select>
        {objets.map((o) => (
          <div key={o.objet} className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-navy-800">{o.objet}</p>
                <p className="text-xs text-slate-500">{o.nb} fiche(s)</p>
              </div>
              <p className={`text-lg font-bold ${classeNote(o.moyenne)}`}>{fmtNombre(o.moyenne)}</p>
            </div>
            <Barre valeur={o.moyenne} />
            <p className="text-xs text-slate-600">
              {c.criteres.map((critere, i) => `${critere} : ${fmtNombre(o.moyennes[i] ?? null)}`).join(' · ')}
            </p>
          </div>
        ))}
      </div>

      {fiches.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-navy-800">Derniers commentaires</p>
          {fiches.map((f) => (
            <div key={f.id} className="rounded-lg bg-slate-50 p-2">
              <p className="text-xs text-slate-500">
                {f.objet} · {LIBELLE_EVALUATEUR[f.evaluateur] ?? f.evaluateur} · {dateFr(f.date_saisie)}
              </p>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{f.commentaire}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
            }
