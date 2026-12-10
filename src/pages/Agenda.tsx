import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import CalendrierInstitutionnel from '../components/agenda/CalendrierInstitutionnel';
import DetailTache from '../components/agenda/DetailTache';
import FormulaireTache from '../components/agenda/FormulaireTache';
import ListeTaches from '../components/agenda/ListeTaches';
import StatsAgenda from '../components/agenda/StatsAgenda';
import { COLONNES_TACHE, type Tache } from '../components/agenda/types';

type Onglet = 'calendrier' | 'mes' | 'confiees' | 'suivi';

export default function Agenda() {
  const { aRole, roles, session } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('calendrier');
  const [taches, setTaches] = useState<Tache[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  const moi = session?.user.id ?? '';
  // Tout compte du personnel peut ouvrir la page (hors compte lecteur de la bibliothèque).
  const autorise = roles.some((r) => r !== 'lecteur');
  const peutGererCalendrier = aRole('dg') || aRole('sgac') || aRole('sgad');
  const peutAssigner = aRole('dg') || aRole('sgac') || aRole('sgr') || aRole('sgad') || aRole('ab');
  const suiviGeneral = aRole('dg') || aRole('auditeur');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('taches')
      .select(COLONNES_TACHE)
      .order('cree_le', { ascending: false })
      .limit(1000);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setTaches((data as Tache[] | null) ?? []);
    setVersion((v) => v + 1);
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

  const mes = taches.filter((t) => t.assigne_a === moi);
  const confiees = taches.filter((t) => t.cree_par === moi && t.assigne_a !== moi);
  const choisi = taches.find((t) => t.id === choisiId) ?? null;

  const onglets: { id: Onglet; libelle: string }[] = [
    { id: 'calendrier', libelle: 'Calendrier' },
    { id: 'mes', libelle: 'Mes tâches' },
    ...(peutAssigner ? [{ id: 'confiees' as Onglet, libelle: 'Tâches confiées' }] : []),
    ...(suiviGeneral ? [{ id: 'suivi' as Onglet, libelle: 'Suivi général' }] : []),
  ];

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  const ouvrir = (t: Tache) => {
    setChoisiId(t.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const boutonNouvelle = peutAssigner && (
    <div>
      <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
        {nouveau ? 'Masquer le formulaire' : 'Confier une tâche'}
      </button>
      {nouveau && (
        <div className="mt-3">
          <FormulaireTache onChange={charger} />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Outils transversaux</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Calendrier et tâches</h1>
        <p className="mt-1 text-sm text-navy-100">
          Calendrier institutionnel, tâches confiées, échéances et suivi des actions.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Tâches indisponibles : vérifiez vos droits.</p>}

      <StatsAgenda version={version} confie={peutAssigner} general={suiviGeneral} />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {onglets.map((o) => (
          <button key={o.id} type="button" onClick={() => setOnglet(o.id)} className={styleOnglet(onglet === o.id)}>
            {o.libelle}
          </button>
        ))}
      </div>

      {onglet === 'calendrier' && (
        <CalendrierInstitutionnel peutGerer={peutGererCalendrier} onChange={() => setVersion((v) => v + 1)} />
      )}

      {onglet !== 'calendrier' && choisi && (
        <DetailTache key={choisi.id} t={choisi} moi={moi} onChange={charger} onFermer={() => setChoisiId(null)} />
      )}

      {onglet === 'mes' && (
        <div className="space-y-6">
          {boutonNouvelle}
          <ListeTaches liste={mes} montrer="auteur" onChoisir={ouvrir} />
        </div>
      )}

      {onglet === 'confiees' && peutAssigner && (
        <div className="space-y-6">
          {boutonNouvelle}
          <ListeTaches liste={confiees} montrer="assigne" onChoisir={ouvrir} />
        </div>
      )}

      {onglet === 'suivi' && suiviGeneral && <ListeTaches liste={taches} montrer="les_deux" onChoisir={ouvrir} />}
    </div>
  );
                                            }
