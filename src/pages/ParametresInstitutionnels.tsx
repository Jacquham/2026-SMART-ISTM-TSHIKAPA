
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import ListeSections from '../components/sections/ListeSections';
import NouvelleSection from '../components/sections/NouvelleSection';
import type { SectionLigne } from '../components/sections/types';

type Onglet = 'PAR-01' | 'PAR-02' | 'PAR-03';

export default function ParametresInstitutionnels() {
  const { aRole } = useAuth();

  const [onglet, setOnglet] = useState<Onglet>('PAR-01');
  const [sections, setSections] = useState<SectionLigne[]>([]);
  const [chargement, setChargement] = useState(false);

  const autorise = aRole('admin_central') || aRole('dg');

  const chargerSections = useCallback(async () => {
    setChargement(true);

    const { data, error } = await supabase
      .from('sections')
      .select('id, code, intitule, type, actif, parent_id')
      .order('intitule');

    if (!error) {
      setSections((data as SectionLigne[] | null) ?? []);
    }

    setChargement(false);
  }, []);

  useEffect(() => {
    if (autorise && onglet === 'PAR-02') {
      void chargerSections();
    }
  }, [autorise, onglet, chargerSections]);

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">
          Accès réservé
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée à l'administrateur central
          et à la Direction générale.
        </p>
      </div>
    );
  }

  const onglets: { id: Onglet; titre: string; description: string }[] = [
    {
      id: 'PAR-01',
      titre: 'Année académique',
      description: 'Calendrier et périodes réglementaires',
    },
    {
      id: 'PAR-02',
      titre: 'Structure institutionnelle',
      description: 'Sections et départements',
    },
    {
      id: 'PAR-03',
      titre: 'Règles et barèmes',
      description: 'Normes et références institutionnelles',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">
          Administration centrale
        </p>
        <h1 className="mt-1 text-2xl font-bold text-white">
          Paramètres institutionnels
        </h1>
        <p className="mt-2 text-sm text-navy-100">
          Configuration générale et organisation académique
          de l'ISTM-Tshikapa.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {onglets.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setOnglet(item.id)}
            className={`rounded-xl border p-4 text-left transition ${
              onglet === item.id
                ? 'border-navy-700 bg-navy-700 text-white'
                : 'border-slate-200 bg-white text-navy-800 hover:bg-navy-50'
            }`}
          >
            <span className="text-xs font-bold">{item.id}</span>
            <span className="mt-1 block text-sm font-bold">
              {item.titre}
            </span>
            <span className={`mt-1 block text-xs ${
              onglet === item.id ? 'text-navy-100' : 'text-slate-500'
            }`}>
              {item.description}
            </span>
          </button>
        ))}
      </div>

      {onglet === 'PAR-01' && (
        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-bold text-navy-800">
            PAR-01 — Année académique et calendrier réglementaire
          </h2>
          <p className="text-sm text-slate-600">
            Ce sous-module permettra de gérer les années académiques,
            les dates d'ouverture et de clôture ainsi que le calendrier
            réglementaire.
          </p>
          <p className="text-sm text-amber-700">
            Configuration en attente de vérification des tables Supabase.
          </p>
        </section>
      )}

      {onglet === 'PAR-02' && (
        <section className="space-y-4">
          <div className="card p-4">
            <h2 className="text-lg font-bold text-navy-800">
              PAR-02 — Structure institutionnelle
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Gestion des sections et des départements de l'Institut.
            </p>
          </div>

          {chargement ? (
            <div className="card p-5 text-sm text-slate-600">
              Chargement de la structure institutionnelle…
            </div>
          ) : (
            <>
              <NouvelleSection
                sections={sections}
                onChange={chargerSections}
              />
              <ListeSections
                sections={sections}
                onChange={chargerSections}
              />
            </>
          )}
        </section>
      )}

      {onglet === 'PAR-03' && (
        <section className="card space-y-3 p-5">
          <h2 className="text-lg font-bold text-navy-800">
            PAR-03 — Règles et barèmes
          </h2>
          <p className="text-sm text-slate-600">
            Ce sous-module accueillera les conditions d'inscription,
            les règles de délibération, les seuils horaires,
            les barèmes et les circuits de validation.
          </p>
          <p className="text-sm text-amber-700">
            Configuration en attente de vérification des tables Supabase.
          </p>
        </section>
      )}
    </div>
  );
}
