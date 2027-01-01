import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import NotesCours from '../components/notes/NotesCours';
import { COLONNES_COURS_NOTES, type CoursRef } from '../components/notes/types';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function Notes() {
  const { aRole } = useAuth();
  const [cours, setCours] = useState<CoursRef[]>([]);
  const [choisi, setChoisi] = useState<CoursRef | null>(null);
  const [recherche, setRecherche] = useState('');
  const [promotion, setPromotion] = useState('');

  const estJury = aRole('president_jury');
  const peutSaisir = aRole('sgac') || aRole('chef_section');
  const autorise = peutSaisir || estJury || aRole('dg');

  useEffect(() => {
    if (!autorise) return;
    supabase
      .from('cours')
      .select(`${COLONNES_COURS_NOTES}, ue_id, ue:programme_ue(code, intitule)`)
      .eq('actif', true)
      .order('annee_academique', { ascending: false })
      .order('promotion')
      .order('code')
      .then(({ data }) => setCours((data as CoursRef[] | null) ?? []));
  }, [autorise]);

  const promotions = useMemo(() => Array.from(new Set(cours.map((c) => c.promotion))).sort(), [cours]);

  const filtres = cours.filter((c) => {
    if (promotion && c.promotion !== promotion) return false;
    const q = recherche.trim().toLowerCase();
    return !q || `${c.code} ${c.intitule}`.toLowerCase().includes(q);
  });

  if (!autorise) {
    return (
      <div className="card p-5">
        <h1 className="text-lg font-semibold text-navy-800">Accès réservé</h1>
        <p className="mt-1 text-sm text-slate-600">
          Cette page est réservée au SGAC, aux chefs de section, au président du jury et à la Direction générale.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-brand-gradient p-5 text-white shadow-card sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Espace académique</p>
        <h1 className="mt-1 text-2xl font-bold text-white">Notes de cours</h1>
        <p className="mt-1 text-sm text-navy-100">
          Le chef de section saisit, le président du jury valide. Une note validée est verrouillée.
        </p>
      </section>

      {choisi && (
        <NotesCours key={choisi.id} cours={choisi} peutSaisir={peutSaisir} estJury={estJury} onFermer={() => setChoisi(null)} />
      )}

      <section className="space-y-3">
        <input
          type="search"
          aria-label="Rechercher un cours"
          placeholder="Rechercher par code ou intitulé…"
          value={recherche}
          onChange={(ev) => setRecherche(ev.target.value)}
          className={champ}
        />
        <select aria-label="Promotion" value={promotion} onChange={(ev) => setPromotion(ev.target.value)} className={champ}>
          <option value="">Toutes les promotions</option>
          {promotions.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <ul className="space-y-2">
          {filtres.length === 0 && <li className="text-sm text-slate-500">Aucun cours trouvé.</li>}
          {filtres.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setChoisi(c);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="card w-full p-3 text-left hover:border-navy-300"
              >
                <p className="font-semibold text-navy-800">{c.intitule}</p>
                <p className="text-xs text-slate-500">{c.ue_id ? `UE : ${c.ue?.code ?? 'UE rattachée'} — ${c.ue?.intitule ?? ''}` : 'Cours historique hors UE'}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-mono text-navy-700">{c.code}</span> · {c.promotion} · {c.semestre} ·{' '}
                  {c.annee_academique}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
        }
