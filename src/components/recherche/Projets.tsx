import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { LIBELLE_PROJET, type Projet, type StatutProjet } from './types';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const COLONNES = 'id, reference, titre, resume, responsable, equipe, partenaires, date_debut, date_fin, statut';
const classes = { propose: 'badge-attente', en_cours: 'badge-attente', termine: 'badge-ok', suspendu: 'badge-alerte' };

export default function Projets({ peutGerer }: { peutGerer: boolean }) {
  const { session } = useAuth();
  const [projets, setProjets] = useState<Projet[]>([]);
  const [titre, setTitre] = useState('');
  const [resume, setResume] = useState('');
  const [responsable, setResponsable] = useState('');
  const [equipe, setEquipe] = useState('');
  const [partenaires, setPartenaires] = useState('');
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data } = await supabase.from('projets_recherche').select(COLONNES).order('cree_le', { ascending: false });
    setProjets((data as Projet[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const { error } = await supabase.from('projets_recherche').insert({
      titre: titre.trim(),
      resume: resume.trim() || null,
      responsable: responsable.trim(),
      equipe: equipe.trim() || null,
      partenaires: partenaires.trim() || null,
      date_debut: debut || null,
      date_fin: fin || null,
      cree_par: session?.user.id,
    });
    if (error) {
      setErreur('Enregistrement refusé : vérifiez vos droits et les champs.');
      return;
    }
    setTitre('');
    setResume('');
    setResponsable('');
    setEquipe('');
    setPartenaires('');
    setDebut('');
    setFin('');
    await charger();
  };

  const changer = async (id: string, statut: StatutProjet) => {
    setErreur(null);
    const { error } = await supabase.from('projets_recherche').update({ statut }).eq('id', id);
    if (error) {
      setErreur('Modification refusée.');
      return;
    }
    await charger();
  };

  return (
    <section className="space-y-4">
      {peutGerer && (
        <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-navy-800">Nouveau projet de recherche</h2>
          <input aria-label="Titre" placeholder="Titre du projet" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
          <textarea aria-label="Résumé" placeholder="Résumé (facultatif)" rows={3} value={resume} onChange={(ev) => setResume(ev.target.value)} className={champ} />
          <input aria-label="Responsable" placeholder="Responsable du projet" required value={responsable} onChange={(ev) => setResponsable(ev.target.value)} className={champ} />
          <input aria-label="Équipe" placeholder="Équipe (facultatif)" value={equipe} onChange={(ev) => setEquipe(ev.target.value)} className={champ} />
          <input aria-label="Partenaires" placeholder="Partenaires (facultatif)" value={partenaires} onChange={(ev) => setPartenaires(ev.target.value)} className={champ} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-800">Début</label>
              <input type="date" value={debut} onChange={(ev) => setDebut(ev.target.value)} className={champ} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-navy-800">Fin prévue</label>
              <input type="date" value={fin} onChange={(ev) => setFin(ev.target.value)} className={champ} />
            </div>
          </div>
          <button type="submit" className="btn-primary w-full py-3">
            Enregistrer le projet
          </button>
        </form>
      )}

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}

      <ul className="space-y-3">
        {projets.length === 0 && <li className="text-sm text-slate-500">Aucun projet de recherche.</li>}
        {projets.map((p) => (
          <li key={p.id} className="card border-l-4 border-l-navy-700 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-xs text-navy-700">{p.reference}</p>
              <span className={classes[p.statut]}>{LIBELLE_PROJET[p.statut]}</span>
            </div>
            <p className="mt-1 font-semibold text-navy-800">{p.titre}</p>
            {p.resume && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{p.resume}</p>}
            <p className="mt-2 text-xs text-slate-500">Responsable : {p.responsable}</p>
            {p.equipe && <p className="text-xs text-slate-500">Équipe : {p.equipe}</p>}
            {p.partenaires && <p className="text-xs text-slate-500">Partenaires : {p.partenaires}</p>}
            {(p.date_debut || p.date_fin) && (
              <p className="text-xs text-slate-500">
                Période : {p.date_debut ? new Date(p.date_debut).toLocaleDateString('fr-FR') : '—'} au{' '}
                {p.date_fin ? new Date(p.date_fin).toLocaleDateString('fr-FR') : '—'}
              </p>
            )}
            {peutGerer && (
              <select aria-label="Statut du projet" value={p.statut} onChange={(ev) => changer(p.id, ev.target.value as StatutProjet)} className="mt-2 rounded-lg border border-navy-200 bg-white px-2 py-1.5 text-sm">
                <option value="propose">Proposé</option>
                <option value="en_cours">En cours</option>
                <option value="termine">Terminé</option>
                <option value="suspendu">Suspendu</option>
              </select>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
      }
