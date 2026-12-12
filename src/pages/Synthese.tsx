import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { BLOCS, GROUPES } from '../components/synthese/blocs';

type Donnees = Record<string, Record<string, number>>;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

function Carte({ label, valeur, alerte }: { label: string; valeur: number; alerte?: boolean }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${alerte && valeur > 0 ? 'text-red-600' : 'text-navy-700'}`}>{valeur}</p>
    </div>
  );
}

export default function Synthese() {
  const { roles } = useAuth();
  const [donnees, setDonnees] = useState<Donnees>({});
  const [groupe, setGroupe] = useState('');
  const [chargement, setChargement] = useState(true);
  const [maj, setMaj] = useState<Date | null>(null);

  // Tout compte du personnel peut ouvrir la page : chaque bloc dépend des droits du compte.
  const autorise = roles.some((r) => r !== 'lecteur');

  const charger = useCallback(async () => {
    setChargement(true);
    const liste = BLOCS.filter((b) => !b.roles || b.roles.some((r) => roles.includes(r)));
    const resultats = await Promise.all(
      liste.map(async (b): Promise<[string, Record<string, number> | null]> => {
        const { data, error } = await supabase.rpc(b.rpc);
        if (error || !data || typeof data !== 'object') return [b.id, null];
        return [b.id, data as Record<string, number>];
      }),
    );
    const d: Donnees = {};
    for (const [id, v] of resultats) {
      if (v) d[id] = v;
    }
    setDonnees(d);
    setMaj(new Date());
    setChargement(false);
  }, [roles]);

  useEffect(() => {
    if (autorise) void charger();
  }, [autorise, charger]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">Cette page est réservée au personnel de l'Institut.</p>
      </div>
    );
  }

  const affiches = BLOCS.filter((b) => donnees[b.id] && (groupe === '' || b.groupe === groupe));

  const attention = BLOCS.flatMap((b) => {
    const d = donnees[b.id];
    if (!d) return [];
    return b.champs
      .filter((c) => c.alerte && Number(d[c.cle] ?? 0) > 0)
      .map((c) => ({ cle: `${b.id}-${c.cle}`, texte: `${c.label} : ${Number(d[c.cle])}`, module: b.titre, lien: b.lien }));
  });

  const exporter = () => {
    const lignes = ['Domaine;Module;Indicateur;Valeur'];
    for (const b of BLOCS) {
      const d = donnees[b.id];
      if (!d) continue;
      for (const c of b.champs) {
        lignes.push(
          [GROUPES[b.groupe], b.titre, c.label, String(Number(d[c.cle] ?? 0))]
            .map((x) => `"${x.replace(/"/g, '""')}"`)
            .join(';'),
        );
      }
    }
    const blob = new Blob([`\uFEFF${lignes.join('\r\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synthese-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Pilotage</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Rapports et statistiques</h1>
        <p className="mt-1 text-sm text-navy-100">
          Les chiffres clés de tous les modules auxquels votre rôle donne accès, et les points à traiter en priorité.
        </p>
      </section>

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement des statistiques…</p>
      ) : Object.keys(donnees).length === 0 ? (
        <p className="text-sm text-slate-500">Aucune statistique disponible pour votre rôle.</p>
      ) : (
        <>
          <div className="card space-y-2 p-4">
            <p className="text-sm font-semibold text-navy-800">À traiter en priorité</p>
            {attention.length === 0 ? (
              <p className="text-sm text-green-700">Aucun point d'alerte pour le moment.</p>
            ) : (
              attention.map((a) => (
                <Link key={a.cle} to={a.lien} className="block rounded-lg bg-red-50 px-3 py-2">
                  <span className="block text-sm font-semibold text-red-700">{a.texte}</span>
                  <span className="block text-xs text-slate-600">{a.module}</span>
                </Link>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select aria-label="Domaine" value={groupe} onChange={(ev) => setGroupe(ev.target.value)} className={champ}>
              <option value="">Tous les domaines</option>
              {Object.entries(GROUPES).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => void charger()} className="rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700">
              Actualiser
            </button>
          </div>

          {affiches.map((b) => {
            const d = donnees[b.id];
            return (
              <div key={b.id} className="card space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy-800">{b.titre}</p>
                    <p className="text-xs text-slate-500">{GROUPES[b.groupe]}</p>
                  </div>
                  <Link to={b.lien} className="shrink-0 rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700">
                    Ouvrir
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                  {b.champs.map((c) => (
                    <Carte key={c.cle} label={c.label} valeur={Number(d[c.cle] ?? 0)} alerte={c.alerte} />
                  ))}
                </div>
              </div>
            );
          })}

          <button type="button" onClick={exporter} className="w-full rounded-lg bg-navy-700 px-4 py-3 text-base font-semibold text-white">
            Exporter les statistiques (CSV, ouvrable avec Excel)
          </button>
          {maj && (
            <p className="text-center text-xs text-slate-500">
              Données du {maj.toLocaleDateString('fr-FR')} à {maj.toLocaleTimeString('fr-FR', { timeStyle: 'short' })}. Les chiffres financiers se trouvent dans « Budget et engagements », onglet Rapport.
            </p>
          )}
        </>
      )}
    </div>
  );
}
