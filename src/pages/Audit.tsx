import { useState } from 'react';
import CentreControle from '../components/securite/CentreControle';
import JournalAudit from '../components/securite/JournalAudit';

type OngletAudit = 'controle' | 'journal';

const boutonBase =
  'rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-navy-500 focus:ring-offset-2';

export default function Audit() {
  const [onglet, setOnglet] = useState<OngletAudit>('controle');

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">
          SEC-03 · Sécurité et traçabilité
        </p>
        <h1 className="mt-1 text-2xl font-bold">Audit et centre de contrôle</h1>
        <p className="mt-2 text-sm text-navy-100">
          Surveillance des activités et consultation du journal de sécurité de SMART-ISTM-T’PA.
        </p>
      </section>

      <nav className="flex flex-wrap gap-2" aria-label="Sections du centre de sécurité">
        <button
          type="button"
          aria-pressed={onglet === 'controle'}
          onClick={() => setOnglet('controle')}
          className={`${boutonBase} ${
            onglet === 'controle'
              ? 'bg-navy-700 text-white'
              : 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
          }`}
        >
          Centre de contrôle
        </button>
        <button
          type="button"
          aria-pressed={onglet === 'journal'}
          onClick={() => setOnglet('journal')}
          className={`${boutonBase} ${
            onglet === 'journal'
              ? 'bg-navy-700 text-white'
              : 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
          }`}
        >
          Journal d’audit
        </button>
      </nav>

      {onglet === 'controle' ? <CentreControle /> : <JournalAudit />}
    </div>
  );
}
