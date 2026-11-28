import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import SituationEtudiant from '../components/finances/SituationEtudiant';
import StatsFinances from '../components/finances/StatsFinances';
import ListeDebiteurs from '../components/finances/ListeDebiteurs';
import type { EtudiantRef } from '../components/finances/types';

type Onglet = 'general' | 'debiteurs' | 'etudiant';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function Finances() {
  const { aRole } = useAuth();
  const autorise = aRole('dg') || aRole('ab') || aRole('caissier') || aRole('auditeur') || aRole('admin_central');
  const [onglet, setOnglet] = useState<Onglet>(aRole('caissier') ? 'etudiant' : 'general');
  const [choisi, setChoisi] = useState<EtudiantRef | null>(null);
  const [recherche, setRecherche] = useState('');
  const [resultats, setResultats] = useState<EtudiantRef[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);

  const chercher = async (q: string) => {
    setErreur(null);
    const { data, error } = await supabase.rpc('etudiants_pour_finances', { p_q: q });
    if (error) {
      setErreur(error.message);
      return;
    }
    setResultats((data as EtudiantRef[] | null) ?? []);
  };

  useEffect(() => {
    if (autorise) void chercher('');
  }, [autorise]);

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    void chercher(recherche.trim());
  };

  const choisir = (e: EtudiantRef) => {
    setChoisi(e);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Les finances sont réservées à la Direction générale, à l'Administrateur du budget, au caissier, à l'auditeur et
          à l'administrateur technique.
        </p>
      </div>
    );
  }

  const onglets: { cle: Onglet; texte: string }[] = [
    { cle: 'general', texte: 'Tableau général' },
    { cle: 'debiteurs', texte: 'Débiteurs et soldés' },
    { cle: 'etudiant', texte: 'Par étudiant' },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Budget et finances</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Frais académiques des étudiants</h1>
        <p className="mt-1 text-sm text-navy-100">Exigé, encaissé et solde, calculés dans la base de données.</p>
      </section>

      {choisi && <SituationEtudiant key={choisi.id} etudiant={choisi} onFermer={() => setChoisi(null)} />}

      <div className="flex gap-2">
        {onglets.map((o) => (
          <button
            key={o.cle}
            type="button"
            onClick={() => setOnglet(o.cle)}
            className={onglet === o.cle ? 'btn-primary flex-1 px-2' : 'btn-secondary flex-1 px-2'}
          >
            {o.texte}
          </button>
        ))}
      </div>

      {onglet === 'general' && <StatsFinances />}
      {onglet === 'debiteurs' && <ListeDebiteurs onChoisir={choisir} />}
      {onglet === 'etudiant' && (
        <section className="space-y-3">
          <form onSubmit={soumettre} className="flex gap-2">
            <input
              type="search"
              aria-label="Rechercher un étudiant"
              placeholder="Nom, prénom ou matricule…"
              value={recherche}
              onChange={(ev) => setRecherche(ev.target.value)}
              className={champ}
            />
            <button type="submit" className="btn-primary shrink-0">
              Chercher
            </button>
          </form>
          {erreur && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {erreur}
            </p>
          )}
          <ul className="space-y-2">
            {resultats.length === 0 && !erreur && <li className="text-sm text-slate-500">Aucun étudiant trouvé.</li>}
            {resultats.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => choisir(e)} className="card w-full p-3 text-left hover:border-navy-300">
                  <p className="font-semibold text-navy-800">
                    {e.prenom} {e.nom}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono text-navy-700">{e.matricule}</span> · {e.promotion ?? '—'}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
