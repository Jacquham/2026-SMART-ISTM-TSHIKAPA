import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import NotesCours from '../components/notes/NotesCours';
import { COLONNES_COURS_NOTES, type CoursRef } from '../components/notes/types';

type EtudiantOption = {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  promotion: string;
  annee_academique: string;
};

type LigneReleveUE = {
  etudiant_id: string;
  ue_id: string;
  code_ue: string;
  intitule_ue: string;
  semestre: number;
  promotion: string;
  annee_academique: string;
  moyenne_ue: number | null;
  resultat_ue: 'en_attente' | 'valide' | 'non_valide';
  credits_ue: number;
  nombre_ec: number;
  nombre_ec_valides: number;
};

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

export default function Notes() {
  const { aRole } = useAuth();
  const [cours, setCours] = useState<CoursRef[]>([]);
  const [choisi, setChoisi] = useState<CoursRef | null>(null);
  const [recherche, setRecherche] = useState('');
  const [promotion, setPromotion] = useState('');
  const [etudiants, setEtudiants] = useState<EtudiantOption[]>([]);
  const [etudiantId, setEtudiantId] = useState('');
  const [releve, setReleve] = useState<LigneReleveUE[]>([]);
  const [chargementReleve, setChargementReleve] = useState(false);
  const [erreurReleve, setErreurReleve] = useState<string | null>(null);
  const [versionReleve, setVersionReleve] = useState(0);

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

    supabase
      .from('etudiants')
      .select('id, matricule, nom, prenom, promotion, annee_academique')
      .order('nom')
      .then(({ data, error }) => {
        if (!error) setEtudiants((data as EtudiantOption[] | null) ?? []);
      });
  }, [autorise]);

  useEffect(() => {
    let actif = true;
    if (!etudiantId) {
      setReleve([]);
      setErreurReleve(null);
      return;
    }
    setChargementReleve(true);
    setErreurReleve(null);
    supabase.rpc('releve_ue_etudiant', { p_etudiant: etudiantId }).then(({ data, error }) => {
      if (!actif) return;
      if (error) {
        setErreurReleve(error.message);
        setReleve([]);
      } else {
        setReleve((data as LigneReleveUE[] | null) ?? []);
      }
      setChargementReleve(false);
    });
    return () => {
      actif = false;
    };
  }, [etudiantId, versionReleve]);

  const promotions = useMemo(() => Array.from(new Set(cours.map((c) => c.promotion))).sort(), [cours]);
  const filtres = cours.filter((c) => {
    if (promotion && c.promotion !== promotion) return false;
    const q = recherche.trim().toLowerCase();
    return !q || `${c.code} ${c.intitule}`.toLowerCase().includes(q);
  });
  const etudiantChoisi = etudiants.find((e) => e.id === etudiantId);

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
          Les notes sont saisies et validées au niveau EC. Le résultat académique est calculé au niveau UE.
        </p>
      </section>

      <section className="card space-y-3 p-4">
        <div>
          <h2 className="font-semibold text-navy-800">Relevé académique par UE</h2>
          <p className="text-xs text-slate-500">La moyenne UE est pondérée par les crédits des EC. Une UE reste en attente tant que tous ses EC actifs ne sont pas validés.</p>
        </div>
        <select aria-label="Choisir un étudiant pour le relevé UE" value={etudiantId} onChange={(ev) => setEtudiantId(ev.target.value)} className={champ}>
          <option value="">Sélectionner un étudiant…</option>
          {etudiants.map((e) => (
            <option key={e.id} value={e.id}>{e.matricule} — {e.prenom} {e.nom}</option>
          ))}
        </select>
        {etudiantChoisi && (
          <p className="text-xs text-slate-500">
            {etudiantChoisi.promotion} · {etudiantChoisi.annee_academique}
          </p>
        )}
        {chargementReleve && <p className="text-sm text-slate-500">Calcul du relevé…</p>}
        {erreurReleve && <p role="alert" className="text-sm text-red-600">Impossible de charger le relevé UE : {erreurReleve}</p>}
        {etudiantId && !chargementReleve && !erreurReleve && releve.length === 0 && (
          <p className="text-sm text-slate-500">Aucune UE active rattachée à cet étudiant pour son année et sa promotion.</p>
        )}
        {releve.length > 0 && (
          <div className="space-y-2">
            {releve.map((ue) => (
              <div key={ue.ue_id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-navy-800">{ue.code_ue} — {ue.intitule_ue}</p>
                    <p className="text-xs text-slate-500">Semestre {ue.semestre} · {ue.nombre_ec_valides}/{ue.nombre_ec} EC validés · {ue.credits_ue} crédit(s) UE</p>
                  </div>
                  <span className={ue.resultat_ue === 'valide' ? 'badge-ok' : ue.resultat_ue === 'non_valide' ? 'badge-alerte' : 'badge-attente'}>
                    {ue.resultat_ue === 'valide' ? 'Validée' : ue.resultat_ue === 'non_valide' ? 'Non validée' : 'En attente'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">
                  Moyenne UE : <strong>{ue.moyenne_ue === null ? '—' : `${Number(ue.moyenne_ue).toFixed(2)} / 20`}</strong>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {choisi && (
        <NotesCours key={choisi.id} cours={choisi} peutSaisir={peutSaisir} estJury={estJury} onFermer={() => setChoisi(null)} onNotesChange={() => setVersionReleve((v) => v + 1)} />
      )}

      <section className="space-y-3">
        <h2 className="font-semibold text-navy-800">Saisie et validation des notes par EC</h2>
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
            <option key={p} value={p}>{p}</option>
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
                  <span className="font-mono text-navy-700">{c.code}</span> · {c.promotion} · {c.semestre} · {c.annee_academique}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
