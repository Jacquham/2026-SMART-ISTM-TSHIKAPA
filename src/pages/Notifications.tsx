import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import {
  COLONNES_NOTIFICATION,
  EVENEMENT_MAJ,
  LIBELLE_MODULE,
  dateHeureFr,
  lienSur,
  type Notification,
} from '../components/notifications/types';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function Notifications() {
  const { roles } = useAuth();
  const navigate = useNavigate();
  const [liste, setListe] = useState<Notification[]>([]);
  const [filtre, setFiltre] = useState('non_lues');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(false);

  const autorise = roles.some((r) => r !== 'lecteur');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('notifications')
      .select(COLONNES_NOTIFICATION)
      .order('cree_le', { ascending: false })
      .limit(100);
    setChargement(false);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Notification[] | null) ?? []);
  }, []);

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

  const ouvrir = async (n: Notification) => {
    if (!n.lue) {
      await supabase.rpc('marquer_notification_lue', { p_id: n.id });
      window.dispatchEvent(new Event(EVENEMENT_MAJ));
    }
    const l = lienSur(n.lien);
    if (l) navigate(l);
    else void charger();
  };

  const toutLire = async () => {
    await supabase.rpc('marquer_toutes_lues');
    window.dispatchEvent(new Event(EVENEMENT_MAJ));
    void charger();
  };

  const nonLues = liste.filter((n) => !n.lue).length;
  const visibles = filtre === 'non_lues' ? liste.filter((n) => !n.lue) : liste;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Outils transversaux</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Notifications</h1>
        <p className="mt-1 text-sm text-navy-100">
          Les événements qui vous concernent : tâches, incidents, décisions et demandes à traiter.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Notifications indisponibles : vérifiez vos droits.</p>}

      <div className="grid grid-cols-2 gap-3">
        <select aria-label="Afficher" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
          <option value="non_lues">Non lues ({nonLues})</option>
          <option value="toutes">Toutes (100 dernières)</option>
        </select>
        <button
          type="button"
          disabled={nonLues === 0}
          onClick={() => void toutLire()}
          className="rounded-lg border border-navy-300 bg-white px-4 py-2.5 text-sm font-semibold text-navy-700 disabled:opacity-50"
        >
          Tout marquer comme lu
        </button>
      </div>

      {chargement ? (
        <p className="text-sm text-slate-500">Chargement…</p>
      ) : visibles.length === 0 ? (
        <p className="text-sm text-slate-500">{filtre === 'non_lues' ? 'Aucune notification non lue.' : 'Aucune notification.'}</p>
      ) : (
        visibles.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => void ouvrir(n)}
            className={`card block w-full space-y-1 p-4 text-left ${n.lue ? 'opacity-70' : 'border-l-4 border-l-red-600'}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className={`text-sm ${n.lue ? 'text-slate-700' : 'font-bold text-navy-800'}`}>{n.titre}</p>
              {n.module && (
                <span className="shrink-0 rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold text-navy-700">
                  {LIBELLE_MODULE[n.module] ?? n.module}
                </span>
              )}
            </div>
            {n.message && <p className="text-xs text-slate-600">{n.message}</p>}
            <p className="text-xs text-slate-500">{dateHeureFr(n.cree_le)}</p>
          </button>
        ))
      )}
    </div>
  );
        }
