import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { libelleAction } from './types';

type LigneJournal = {
  id: number;
  utilisateur_id: string | null;
  action: string | null;
  table_name: string | null;
  record_id: string | null;
  details: unknown;
  cree_le: string;
};

const champ =
  'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-slate-900';

function dateLisible(valeur: string): string {
  const date = new Date(valeur);
  return Number.isNaN(date.getTime()) ? 'Date indisponible' : date.toLocaleString('fr-FR');
}

function detailsLisibles(details: unknown): string {
  if (details === null || details === undefined) return 'Aucun détail complémentaire.';
  try {
    return JSON.stringify(details, null, 2);
  } catch {
    return 'Détails non affichables.';
  }
}

export default function JournalAudit() {
  const { roles } = useAuth();
  const autorise = roles.includes('admin_central') || roles.includes('auditeur');

  const [lignes, setLignes] = useState<LigneJournal[]>([]);
  const [recherche, setRecherche] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [selection, setSelection] = useState<LigneJournal | null>(null);

  const charger = useCallback(async () => {
    if (!autorise || !isSupabaseConfigured) return;

    setChargement(true);
    setErreur('');

    const { data, error } = await supabase
      .from('audit_log')
      .select('id, utilisateur_id, action, table_name, record_id, details, cree_le')
      .order('cree_le', { ascending: false })
      .limit(200);

    if (error) {
      setErreur(`Chargement du journal impossible : ${error.message}`);
      setLignes([]);
    } else {
      setLignes((data ?? []) as LigneJournal[]);
    }

    setChargement(false);
  }, [autorise]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const filtrees = useMemo(() => {
    const terme = recherche.trim().toLocaleLowerCase('fr');
    if (!terme) return lignes;

    return lignes.filter((ligne) =>
      [
        ligne.utilisateur_id,
        ligne.action,
        ligne.table_name,
        ligne.record_id,
        detailsLisibles(ligne.details),
      ]
        .join(' ')
        .toLocaleLowerCase('fr')
        .includes(terme)
    );
  }, [lignes, recherche]);

  if (!autorise) {
    return (
      <section className="card p-5">
        <h2 className="text-lg font-semibold text-navy-800">Accès réservé</h2>
        <p className="mt-2 text-sm text-slate-600">
          Seuls les administrateurs centraux et les auditeurs peuvent consulter le journal d'audit.
        </p>
      </section>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <section className="card p-5">
        <h2 className="text-lg font-semibold text-navy-800">Journal d'audit</h2>
        <p className="mt-2 text-sm text-amber-700">La connexion à Supabase n'est pas configurée.</p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-3 p-4">
        <div>
          <h2 className="font-semibold text-navy-800">Rechercher dans le journal</h2>
          <p className="mt-1 text-xs text-slate-500">
            Consultation en lecture seule des 200 opérations les plus récentes.
          </p>
        </div>

        <label htmlFor="recherche-audit" className="sr-only">
          Rechercher une opération
        </label>
        <input
          id="recherche-audit"
          className={champ}
          value={recherche}
          onChange={(event) => setRecherche(event.target.value)}
          placeholder="Utilisateur, action, table, identifiant..."
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">
            {filtrees.length} opération(s) affichée(s)
          </p>
          <button
            type="button"
            onClick={() => void charger()}
            disabled={chargement}
            className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {chargement ? 'Actualisation…' : 'Actualiser'}
          </button>
        </div>

        {erreur && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {erreur}
          </p>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 p-4">
          <h2 className="font-semibold text-navy-800">Historique des opérations</h2>
        </div>

        {chargement && lignes.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">Chargement du journal…</p>
        ) : filtrees.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">Aucune opération trouvée.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrees.map((ligne) => (
              <button
                key={ligne.id}
                type="button"
                onClick={() => setSelection(ligne)}
                className="block w-full p-4 text-left transition hover:bg-slate-50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm text-navy-800">
                    {ligne.action ? libelleAction(ligne.action) : 'Action non précisée'}
                  </strong>
                  <time className="text-xs text-slate-500">{dateLisible(ligne.cree_le)}</time>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Table : {ligne.table_name || 'Non précisée'}
                </p>
                <p className="mt-1 break-all text-xs text-slate-500">
                  Utilisateur : {ligne.utilisateur_id || 'Non identifié'}
                </p>
                <span className="mt-2 inline-block text-xs font-semibold text-navy-700">
                  Consulter les détails →
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selection && (
        <section className="card space-y-3 p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-navy-800">Opération #{selection.id}</h2>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
            >
              Fermer
            </button>
          </div>
          <p className="break-all text-sm"><strong>Action :</strong> {selection.action || 'Non précisée'}</p>
          <p className="break-all text-sm"><strong>Table :</strong> {selection.table_name || 'Non précisée'}</p>
          <p className="break-all text-sm"><strong>Enregistrement :</strong> {selection.record_id || 'Non précisé'}</p>
          <p className="break-all text-sm"><strong>Utilisateur :</strong> {selection.utilisateur_id || 'Non identifié'}</p>
          <p className="text-sm"><strong>Date :</strong> {dateLisible(selection.cree_le)}</p>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-navy-800">Données complémentaires</h3>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-3 text-xs text-white">
              {detailsLisibles(selection.details)}
            </pre>
          </div>
        </section>
      )}

      <p className="text-center text-xs text-slate-500">
        Journal consulté en lecture seule. Les permissions Supabase restent applicables.
      </p>
    </div>
  );
}
