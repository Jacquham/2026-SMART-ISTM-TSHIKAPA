import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import BilanPublications from '../components/publications/BilanPublications';
import DetailPublication from '../components/publications/DetailPublication';
import FormulairePublication from '../components/publications/FormulairePublication';
import ListePublications from '../components/publications/ListePublications';
import { COLONNES_PUBLICATION, type Publication } from '../components/publications/types';

type Onglet = 'liste' | 'bilan';

function Carte({ label, valeur, accent }: { label: string; valeur: number; accent: string }) {
  return (
    <div className={`card border-t-4 p-3 ${accent}`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-navy-700">{valeur}</p>
    </div>
  );
}

export default function Publications() {
  const { aRole, roles } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('liste');
  const [liste, setListe] = useState<Publication[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  // Tout compte du personnel peut ouvrir la page : la base filtre les publications visibles.
  const autorise = roles.some((r) => r !== 'lecteur');
  const peutGerer = aRole('sgr');

  const charger = useCallback(async () => {
    const { data, error } = await supabase
      .from('publications')
      .select(COLONNES_PUBLICATION)
      .order('mis_a_jour', { ascending: false })
      .limit(1000);
    if (error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setListe((data as Publication[] | null) ?? []);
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

  const choisi = liste.find((x) => x.id === choisiId) ?? null;
  const annee = new Date().getFullYear();
  const publiees = liste.filter((x) => x.statut === 'publiee');
  const cetteAnnee = publiees.filter((x) => (x.annee ?? Number((x.date_publication ?? '').slice(0, 4))) === annee).length;
  const enCours = liste.filter((x) => x.statut === 'soumise' || x.statut === 'acceptee').length;
  const enPrep = liste.filter((x) => x.statut === 'en_preparation').length;

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général à la recherche</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Production scientifique et publications</h1>
        <p className="mt-1 text-sm text-navy-100">Publications, auteurs, suivi des soumissions, fichiers et bilan.</p>
      </section>

      {erreur && <p className="text-sm text-red-700">Publications indisponibles : vérifiez vos droits.</p>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Carte label="Publications publiées" valeur={publiees.length} accent="border-t-green-600" />
        <Carte label={`Publiées en ${annee}`} valeur={cetteAnnee} accent="border-t-navy-700" />
        <Carte label="Soumises ou acceptées" valeur={enCours} accent="border-t-gold-500" />
        <Carte label="En préparation" valeur={enPrep} accent="border-t-slate-400" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOnglet('liste')} className={styleOnglet(onglet === 'liste')}>
          Publications
        </button>
        <button type="button" onClick={() => setOnglet('bilan')} className={styleOnglet(onglet === 'bilan')}>
          Bilan
        </button>
      </div>

      {onglet === 'liste' && (
        <div className="space-y-6">
          {choisi && (
            <DetailPublication key={choisi.id} p={choisi} peutGerer={peutGerer} onChange={charger} onFermer={() => setChoisiId(null)} />
          )}
          {peutGerer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Nouvelle publication'}
              </button>
              {nouveau && (
                <div className="mt-3">
                  <FormulairePublication onChange={charger} />
                </div>
              )}
            </div>
          )}
          <ListePublications
            liste={liste}
            onChoisir={(x) => {
              setChoisiId(x.id);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}

      {onglet === 'bilan' && <BilanPublications version={version} />}
    </div>
  );
}
