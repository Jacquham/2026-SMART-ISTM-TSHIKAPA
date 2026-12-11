import { useState } from 'react';
import { useAuth } from '../lib/auth';
import DossierParcours from '../components/parcours/DossierParcours';
import FormulaireParcours from '../components/parcours/FormulaireParcours';
import ListeParcours from '../components/parcours/ListeParcours';
import StatsParcours from '../components/parcours/StatsParcours';
import type { Cible } from '../components/parcours/types';

export default function Parcours() {
  const { aRole } = useAuth();
  const [choisi, setChoisi] = useState<Cible | null>(null);
  const [nouveau, setNouveau] = useState(false);
  const [version, setVersion] = useState(0);

  const estSGAC = aRole('sgac');
  const peutGerer = estSGAC || aRole('agent_scolarite');
  const autorise = peutGerer || aRole('dg') || aRole('auditeur') || aRole('chef_section');

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée au secrétariat général académique, à l'agent de scolarité, à la Direction générale,
          aux chefs de section et à l'auditeur.
        </p>
      </div>
    );
  }

  const rafraichir = () => setVersion((v) => v + 1);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Secrétariat général académique</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Parcours et cycle de vie étudiant</h1>
        <p className="mt-1 text-sm text-navy-100">
          Inscriptions, passages, redoublements, suspensions, abandons, transferts et diplômes.
        </p>
      </section>

      <StatsParcours version={version} />

      {choisi && (
        <DossierParcours
          key={choisi.id}
          etudiant={choisi}
          peutGerer={peutGerer}
          estSGAC={estSGAC}
          onChange={rafraichir}
          onFermer={() => setChoisi(null)}
        />
      )}

      {peutGerer && (
        <div>
          <button type="button" onClick={() => setNouveau(!nouveau)} className="btn-gold w-full py-3">
            {nouveau ? 'Masquer le formulaire' : 'Nouvel événement de parcours'}
          </button>
          {nouveau && (
            <div className="mt-3">
              <FormulaireParcours onChange={rafraichir} />
            </div>
          )}
        </div>
      )}

      <ListeParcours
        version={version}
        onChoisir={(c) => {
          setChoisi(c);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
          }
