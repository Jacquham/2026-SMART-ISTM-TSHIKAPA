import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../lib/auth';
import { telechargerCsv } from '../../lib/csv';
import { LIBELLE_TYPE, type Publication } from './types';

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';
const COLONNES = 'id, titre, type_publication, auteurs, source, annee, lien';

export default function Publications({ peutGerer }: { peutGerer: boolean }) {
  const { session } = useAuth();
  const [liste, setListe] = useState<Publication[]>([]);
  const [titre, setTitre] = useState('');
  const [type, setType] = useState('article');
  const [auteurs, setAuteurs] = useState('');
  const [source, setSource] = useState('');
  const [annee, setAnnee] = useState(String(new Date().getFullYear()));
  const [lien, setLien] = useState('');
  const [filtre, setFiltre] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const { data } = await supabase.from('publications').select(COLONNES).order('annee', { ascending: false });
    setListe((data as Publication[] | null) ?? []);
  }, []);

  useEffect(() => {
    void charger();
  }, [charger]);

  const annees = useMemo(() => Array.from(new Set(liste.map((p) => String(p.annee)))).sort().reverse(), [liste]);
  const affichees = liste.filter((p) => !filtre || String(p.annee) === filtre);

  const creer = async (e: FormEvent) => {
    e.preventDefault();
    setErreur(null);
    const lienNet = lien.trim();
    if (lienNet && !/^https?:\/\//i.test(lienNet)) {
      setErreur('Le lien doit commencer par http:// ou https://.');
      return;
    }
    const { error } = await supabase.from('publications').insert({
      titre: titre.trim(),
      type_publication: type,
      auteurs: auteurs.trim(),
      source: source.trim() || null,
      annee: Number(annee),
      lien: lienNet || null,
      cree_par: session?.user.id,
    });
    if (error) {
      setErreur('Enregistrement refusé : vérifiez vos droits et les champs.');
      return;
    }
    setTitre('');
    setAuteurs('');
    setSource('');
    setLien('');
    await charger();
  };

  const exporter = () => {
    telechargerCsv(
      'publications.csv',
      ['Titre', 'Type', 'Auteurs', 'Source', 'Année', 'Lien'],
      affichees.map((p) => [
        p.titre,
        LIBELLE_TYPE[p.type_publication] ?? p.type_publication,
        p.auteurs,
        p.source ?? '',
        String(p.annee),
        p.lien ?? '',
      ]),
    );
  };

  return (
    <section className="space-y-4">
      {peutGerer && (
        <form onSubmit={creer} className="card space-y-3 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-navy-800">Nouvelle publication</h2>
          <input aria-label="Titre" placeholder="Titre" required value={titre} onChange={(ev) => setTitre(ev.target.value)} className={champ} />
          <select aria-label="Type" value={type} onChange={(ev) => setType(ev.target.value)} className={champ}>
            <option value="article">Article</option>
            <option value="communication">Communication</option>
            <option value="ouvrage">Ouvrage</option>
            <option value="rapport">Rapport</option>
            <option value="autre">Autre</option>
          </select>
          <input aria-label="Auteurs" placeholder="Auteurs" required value={auteurs} onChange={(ev) => setAuteurs(ev.target.value)} className={champ} />
          <input aria-label="Source" placeholder="Revue ou événement (facultatif)" value={source} onChange={(ev) => setSource(ev.target.value)} className={champ} />
          <div className="grid grid-cols-2 gap-3">
            <input aria-label="Année" type="number" min="1900" max="2100" required value={annee} onChange={(ev) => setAnnee(ev.target.value)} className={champ} />
            <input aria-label="Lien" placeholder="Lien (facultatif)" value={lien} onChange={(ev) => setLien(ev.target.value)} className={champ} />
          </div>
          <button type="submit" className="btn-primary w-full py-3">
            Enregistrer la publication
          </button>
        </form>
      )}

      {erreur && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {erreur}
        </p>
      )}

      <div className="flex gap-2">
        <select aria-label="Filtrer par année" value={filtre} onChange={(ev) => setFiltre(ev.target.value)} className={champ}>
          <option value="">Toutes les années</option>
          {annees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <button type="button" onClick={exporter} disabled={affichees.length === 0} className="btn-gold shrink-0">
          Excel
        </button>
      </div>

      <ul className="space-y-3">
        {affichees.length === 0 && <li className="text-sm text-slate-500">Aucune publication.</li>}
        {affichees.map((p) => (
          <li key={p.id} className="card border-l-4 border-l-green-600 p-3">
            <p className="text-xs text-slate-500">
              {LIBELLE_TYPE[p.type_publication] ?? p.type_publication} · {p.annee}
            </p>
            <p className="font-semibold text-navy-800">{p.titre}</p>
            <p className="text-sm text-slate-600">{p.auteurs}</p>
            {p.source && <p className="text-xs text-slate-500">{p.source}</p>}
            {p.lien && /^https?:\/\//i.test(p.lien) && (
              <a href={p.lien} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-navy-700 underline">
                Ouvrir le lien
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
                              }
