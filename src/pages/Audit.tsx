
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';

type AuditLog = {
  id: number;
  utilisateur_id: string | null;
  action: string | null;
  table_name: string | null;
  record_id: string | null;
  details: Record<string, unknown> | null;
  cree_le: string;
};

const champ =
  'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-sm text-slate-900';

export default function Audit() {
  const { roles } = useAuth();
  const autorise =
    roles.includes('admin_central') || roles.includes('auditeur');

  const [lignes, setLignes] = useState<AuditLog[]>([]);
  const [recherche, setRecherche] = useState('');
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [selection, setSelection] = useState<AuditLog | null>(null);

  const charger = useCallback(async () => {
    if (!autorise) return;

    setChargement(true);
    setErreur('');

    const { data, error } = await supabase
      .from('audit_log')
      .select('id, utilisateur_id, action, table_name, record_id, details, cree_le')
      .order('cree_le', { ascending: false })
      .limit(200);

    if (error) {
      setErreur(`Erreur de chargement : ${error.message}`);
      setLignes([]);
    } else {
      setLignes((data ?? []) as AuditLog[]);
    }

    setChargement(false);
  }, [autorise]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const filtrees = lignes.filter((ligne) =>
    [
      ligne.utilisateur_id,
      ligne.action,
      ligne.table_name,
      ligne.record_id,
      JSON.stringify(ligne.details ?? {}),
    ]
      .join(' ')
      .toLowerCase()
      .includes(recherche.toLowerCase())
  );

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">
          Accès réservé
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Seuls les administrateurs centraux et les auditeurs peuvent
          consulter le journal d'audit.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">
          Sécurité et traçabilité
        </p>
        <h1 className="mt-1 text-2xl font-bold">
          Journal d'audit
        </h1>
        <p className="mt-2 text-sm text-navy-100">
          Historique des opérations enregistrées dans SMART-ISTM-T'PA.
        </p>
      </section>

      <section className="card space-y-3 p-4">
        <label className="block text-sm font-medium text-navy-800">
          Rechercher une opération
        </label>

        <input
          className={champ}
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          placeholder="Utilisateur, action, table..."
        />

        <button
          type="button"
          onClick={() => void charger()}
          disabled={chargement}
          className="rounded-lg bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {chargement ? 'Chargement...' : 'Actualiser'}
        </button>

        {erreur && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {erreur}
          </p>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 p-4">
          <h2 className="font-semibold text-navy-800">
            Historique des opérations
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filtrees.length} opération(s) affichée(s), maximum 200.
          </p>
        </div>

        {chargement ? (
          <p className="p-4 text-sm text-slate-500">
            Chargement du journal...
          </p>
        ) : filtrees.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            Aucune opération trouvée.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtrees.map((ligne) => (
              <button
                key={ligne.id}
                type="button"
                onClick={() => setSelection(ligne)}
                className="block w-full p-4 text-left hover:bg-slate-50"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-sm text-navy-800">
                    {ligne.action || 'Action non précisée'}
                  </strong>
                  <span className="text-xs text-slate-500">
                    {new Date(ligne.cree_le).toLocaleString('fr-FR')}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-600">
                  Table : {ligne.table_name || 'Non précisée'}
                </p>

                <p className="mt-1 break-all text-xs text-slate-500">
                  Utilisateur : {ligne.utilisateur_id || 'Non identifié'}
                </p>

                <span className="mt-2 inline-block text-xs font-semibold text-navy-700">
                  Voir les détails →
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selection && (
        <section className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-navy-800">
              Détails de l'opération #{selection.id}
            </h2>
            <button
              type="button"
              onClick={() => setSelection(null)}
              className="rounded-lg border px-3 py-1.5 text-sm"
            >
              Fermer
            </button>
          </div>

          <p className="text-sm">
            <strong>Action :</strong> {selection.action}
          </p>
          <p className="text-sm">
            <strong>Table :</strong> {selection.table_name}
          </p>
          <p className="text-sm">
            <strong>Enregistrement :</strong> {selection.record_id}
          </p>
          <p className="text-sm break-all">
            <strong>Utilisateur :</strong> {selection.utilisateur_id}
          </p>
          <p className="text-sm">
            <strong>Date :</strong>{' '}
            {new Date(selection.cree_le).toLocaleString('fr-FR')}
          </p>

          <h3 className="text-sm font-semibold">Données complémentaires</h3>
          <pre className="max-h-80 overflow-auto rounded-lg bg-slate-950 p-3 text-xs text-white">
            {JSON.stringify(selection.details ?? {}, null, 2)}
          </pre>
        </section>
      )}

      <p className="text-center text-xs text-slate-500">
        Consultation en lecture seule. Les règles de sécurité Supabase
        restent applicables.
      </p>
    </div>
  );
}
