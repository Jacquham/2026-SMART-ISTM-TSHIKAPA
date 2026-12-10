import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import DossierDocument from '../components/documents/DossierDocument';
import FormulaireDocument from '../components/documents/FormulaireDocument';
import ListeDocuments from '../components/documents/ListeDocuments';
import ReglesConservation from '../components/documents/ReglesConservation';
import StatsDocuments from '../components/documents/StatsDocuments';
import { COLONNES_DOC, COLONNES_REGLE, type Doc, type Regle } from '../components/documents/types';

type Onglet = 'documents' | 'archives' | 'regles';

export default function Documents() {
  const { aRole, roles } = useAuth();
  const [onglet, setOnglet] = useState<Onglet>('documents');
  const [docs, setDocs] = useState<Doc[]>([]);
  const [regles, setRegles] = useState<Regle[]>([]);
  const [choisiId, setChoisiId] = useState<string | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState(false);

  // Tout compte du personnel peut ouvrir la page : la base filtre selon la confidentialité.
  const autorise = roles.some((r) => r !== 'lecteur');
  const peutGerer = aRole('sgad');
  const estDG = aRole('dg');
  const detail = peutGerer || estDG || aRole('auditeur');

  const charger = useCallback(async () => {
    const [d, r] = await Promise.all([
      supabase.from('documents').select(COLONNES_DOC).order('cree_le', { ascending: false }),
      supabase.from('doc_regles_conservation').select(COLONNES_REGLE).order('categorie'),
    ]);
    if (d.error) {
      setErreur(true);
      return;
    }
    setErreur(false);
    setDocs((d.data as Doc[] | null) ?? []);
    setRegles((r.data as Regle[] | null) ?? []);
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

  const choisi = docs.find((x) => x.id === choisiId) ?? null;
  const actifs = docs.filter((x) => x.statut === 'actif');
  const archives = docs.filter((x) => x.statut !== 'actif');

  const styleOnglet = (actif: boolean) =>
    `rounded-lg px-2 py-2.5 text-sm font-semibold ${
      actif ? 'bg-navy-700 text-white' : 'border border-navy-300 bg-white text-navy-700'
    }`;

  const ouvrir = (x: Doc) => {
    setChoisiId(x.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général administratif</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Documents et archives</h1>
        <p className="mt-1 text-sm text-navy-100">
          Gestion électronique des documents, versions, archivage et conservation.
        </p>
      </section>

      {erreur && <p className="text-sm text-red-700">Documents indisponibles : vérifiez vos droits.</p>}

      <StatsDocuments version={version} detail={detail} />

      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => setOnglet('documents')} className={styleOnglet(onglet === 'documents')}>
          Documents
        </button>
        <button type="button" onClick={() => setOnglet('archives')} className={styleOnglet(onglet === 'archives')}>
          Archives
        </button>
        <button type="button" onClick={() => setOnglet('regles')} className={styleOnglet(onglet === 'regles')}>
          Règles
        </button>
      </div>

      {onglet !== 'regles' && choisi && (
        <DossierDocument
          key={choisi.id}
          d={choisi}
          peutGerer={peutGerer}
          estDG={estDG}
          onChange={charger}
          onFermer={() => setChoisiId(null)}
        />
      )}

      {onglet === 'documents' && (
        <div className="space-y-6">
          {peutGerer && (
            <div>
              <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
                {nouveau ? 'Masquer le formulaire' : 'Nouveau document'}
              </button>
              {nouveau && (
                <div className="mt-3">
                  <FormulaireDocument onChange={charger} />
                </div>
              )}
            </div>
          )}
          <ListeDocuments liste={actifs} avecStatut={false} onChoisir={ouvrir} />
        </div>
      )}

      {onglet === 'archives' && <ListeDocuments liste={archives} avecStatut onChoisir={ouvrir} />}

      {onglet === 'regles' && <ReglesConservation regles={regles} estDG={estDG} onChange={charger} />}
    </div>
  );
      }
