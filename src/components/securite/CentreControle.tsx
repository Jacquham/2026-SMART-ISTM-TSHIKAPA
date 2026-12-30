import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { libelleAction } from './types';

type Statistiques = {
  actions_24h: number;
  actions_7j: number;
  utilisateurs_7j: number;
  suppressions_7j: number;
  roles_modifies_7j: number;
  comptes_actifs: number;
  comptes_suspendus: number;
  comptes_revoques: number;
};

type ActiviteRecente = {
  id: number;
  cree_le: string;
  utilisateur_id: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
};

const statistiquesInitiales: Statistiques = {
  actions_24h: 0,
  actions_7j: 0,
  utilisateurs_7j: 0,
  suppressions_7j: 0,
  roles_modifies_7j: 0,
  comptes_actifs: 0,
  comptes_suspendus: 0,
  comptes_revoques: 0,
};

const carte = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';

function Indicateur({ titre, valeur, note }: { titre: string; valeur: number; note?: string }) {
  return (
    <div className={carte}>
      <p className="text-sm font-medium text-slate-500">{titre}</p>
      <p className="mt-2 text-2xl font-bold text-navy-800">{valeur.toLocaleString('fr-FR')}</p>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export default function CentreControle() {
  const { roles } = useAuth();
  const autorise = roles.includes('admin_central') || roles.includes('auditeur');
  const [stats, setStats] = useState<Statistiques>(statistiquesInitiales);
  const [activites, setActivites] = useState<ActiviteRecente[]>([]);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState('');
  const [actualiseLe, setActualiseLe] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!autorise || !isSupabaseConfigured) return;

    setChargement(true);
    setErreur('');

    const maintenant = new Date();
    const depuis24h = new Date(maintenant.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const depuis7j = new Date(maintenant.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [actions24h, actions7j, utilisateurs7j, suppressions7j, roles7j, actifs, suspendus, revoques, dernieres] =
      await Promise.all([
        supabase.from('audit_log').select('id', { count: 'exact', head: true }).gte('cree_le', depuis24h),
        supabase.from('audit_log').select('id', { count: 'exact', head: true }).gte('cree_le', depuis7j),
        supabase.from('audit_log').select('utilisateur_id').gte('cree_le', depuis7j).not('utilisateur_id', 'is', null).limit(1000),
        supabase.from('audit_log').select('id', { count: 'exact', head: true }).eq('action', 'DELETE').gte('cree_le', depuis7j),
        supabase.from('audit_log').select('id', { count: 'exact', head: true }).eq('table_name', 'user_roles').eq('action', 'UPDATE').gte('cree_le', depuis7j),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('statut', 'actif'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('statut', 'suspendu'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('statut', 'revoque'),
        supabase.from('audit_log').select('id, cree_le, utilisateur_id, action, table_name, record_id').order('cree_le', { ascending: false }).limit(8),
      ]);

    const resultats = [actions24h, actions7j, utilisateurs7j, suppressions7j, roles7j, actifs, suspendus, revoques, dernieres];
    const probleme = resultats.find((resultat) => resultat.error);

    if (probleme?.error) {
      setErreur(`Chargement partiel ou impossible : ${probleme.error.message}`);
    }

    const identifiants = (utilisateurs7j.data ?? [])
      .map((ligne) => ligne.utilisateur_id)
      .filter((id): id is string => Boolean(id));

    setStats({
      actions_24h: actions24h.count ?? 0,
      actions_7j: actions7j.count ?? 0,
      utilisateurs_7j: new Set(identifiants).size,
      suppressions_7j: suppressions7j.count ?? 0,
      roles_modifies_7j: roles7j.count ?? 0,
      comptes_actifs: actifs.count ?? 0,
      comptes_suspendus: suspendus.count ?? 0,
      comptes_revoques: revoques.count ?? 0,
    });
    setActivites((dernieres.data ?? []) as ActiviteRecente[]);
    setActualiseLe(new Date().toLocaleString('fr-FR'));
    setChargement(false);
  }, [autorise]);

  useEffect(() => {
    void charger();
  }, [charger]);

  if (!autorise) {
    return (
      <section className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-2 text-sm text-slate-600">
          Le centre de contrôle est réservé à l'administrateur central et aux auditeurs.
        </p>
      </section>
    );
  }

  if (!isSupabaseConfigured) {
    return (
      <section className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Centre de contrôle</h1>
        <p className="mt-2 text-sm text-amber-700">La connexion à Supabase n'est pas configurée.</p>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">SEC-03 · Sécurité et traçabilité</p>
        <h1 className="mt-1 text-2xl font-bold">Centre de contrôle</h1>
        <p className="mt-2 text-sm text-navy-100">
          Vue d'ensemble des activités auditées et de l'état des comptes SMART-ISTM-T’PA.
        </p>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-navy-800">Indicateurs de sécurité</h2>
          <p className="text-xs text-slate-500">Données disponibles selon vos droits de lecture Supabase.</p>
        </div>
        <button
          type="button"
          onClick={() => void charger()}
          disabled={chargement}
          className="rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {chargement ? 'Actualisation…' : 'Actualiser'}
        </button>
      </section>

      {erreur && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{erreur}</p>}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Indicateur titre="Actions enregistrées · 24 h" valeur={stats.actions_24h} />
        <Indicateur titre="Actions enregistrées · 7 jours" valeur={stats.actions_7j} />
        <Indicateur titre="Utilisateurs avec activité journalisée · 7 jours" valeur={stats.utilisateurs_7j} />
        <Indicateur titre="Suppressions journalisées · 7 jours" valeur={stats.suppressions_7j} />
        <Indicateur titre="Mises à jour des rôles · 7 jours" valeur={stats.roles_modifies_7j} />
        <Indicateur titre="Comptes actifs" valeur={stats.comptes_actifs} />
        <Indicateur titre="Comptes suspendus" valeur={stats.comptes_suspendus} />
        <Indicateur titre="Comptes révoqués" valeur={stats.comptes_revoques} />
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-200 p-4">
          <h2 className="font-semibold text-navy-800">Activités récentes</h2>
          <p className="mt-1 text-xs text-slate-500">Les 8 dernières opérations présentes dans le journal d'audit.</p>
        </div>
        {chargement ? (
          <p className="p-4 text-sm text-slate-500">Chargement des activités…</p>
        ) : activites.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">Aucune activité disponible.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activites.map((activite) => (
              <div key={activite.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy-800">{libelleAction(activite.action)}</span>
                  <time className="text-xs text-slate-500">
                    {new Date(activite.cree_le).toLocaleString('fr-FR')}
                  </time>
                </div>
                <p className="mt-1 text-sm text-slate-600">Table : {activite.table_name}</p>
                <p className="mt-1 break-all text-xs text-slate-500">
                  Utilisateur : {activite.utilisateur_id ?? 'Non identifié'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-center text-xs text-slate-500">
        Consultation en lecture seule. Dernière actualisation : {actualiseLe ?? 'non disponible'}.
      </p>
    </div>
  );
}
