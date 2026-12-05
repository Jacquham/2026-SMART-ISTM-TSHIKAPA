import { useState } from 'react';
import {
  LIBELLE_CATEGORIE,
  LIBELLE_ETAT,
  LIBELLE_STATUT_BIEN,
  aujourdhui,
  fmt,
  normaliser,
  type Bien,
} from './types';

type Props = { liste: Bien[]; onChoisir: (b: Bien) => void };

const PAR_PAGE = 20;

const champ = 'w-full rounded-lg border border-navy-200 bg-white px-3 py-2.5 text-base text-slate-900';

const couleur: Record<string, string> = {
  en_service: 'bg-green-50 text-green-700',
  en_reparation: 'bg-gold-100 text-navy-900',
  reforme: 'bg-slate-100 text-slate-600',
  perdu: 'bg-red-50 text-red-700',
};

// Protège contre l'interprétation d'une cellule comme formule dans un tableur.
const celluleCsv = (s: string): string => {
  const sur = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${sur.replace(/"/g, '""')}"`;
};

export default function ListeBiens({ liste, onChoisir }: Props) {
  const [recherche, setRecherche] = useState('');
  const [categorie, setCategorie] = useState('');
  const [statut, setStatut] = useState('');
  const [nb, setNb] = useState(PAR_PAGE);

  const mots = normaliser(recherche).split(/\s+/).filter(Boolean);
  const filtres = liste.filter((b) => {
    if (categorie && b.categorie !== categorie) return false;
    if (statut && b.statut !== statut) return false;
    if (mots.length === 0) return true;
    const texte = normaliser(
      [b.numero_inventaire, b.designation, b.marque_modele, b.numero_serie, b.lieu, b.affecte_a]
        .filter(Boolean)
        .join(' '),
    );
    return mots.every((m) => texte.includes(m));
  });
  const visibles = filtres.slice(0, nb);

  const exporter = () => {
    const entete = [
      'Numéro',
      'Désignation',
      'Catégorie',
      'Marque et modèle',
      'Numéro de série',
      "Date d'acquisition",
      'Valeur',
      'Devise',
      'État',
      'Statut',
      'Lieu',
      'Affecté à',
    ];
    const lignes = filtres.map((b) =>
      [
        b.numero_inventaire,
        b.designation,
        LIBELLE_CATEGORIE[b.categorie] ?? b.categorie,
        b.marque_modele ?? '',
        b.numero_serie ?? '',
        b.date_acquisition ?? '',
        b.valeur_acquisition !== null ? String(b.valeur_acquisition) : '',
        b.devise ?? '',
        LIBELLE_ETAT[b.etat] ?? b.etat,
        LIBELLE_STATUT_BIEN[b.statut] ?? b.statut,
        b.lieu ?? '',
        b.affecte_a ?? '',
      ]
        .map(celluleCsv)
        .join(';'),
    );
    const contenu = `\uFEFF${[entete.map(celluleCsv).join(';'), ...lignes].join('\r\n')}`;
    const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `inventaire-${aujourdhui()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-4">
      <input
        aria-label="Rechercher un bien"
        placeholder="Numéro, désignation, série, lieu, affectation…"
        value={recherche}
        onChange={(ev) => {
          setRecherche(ev.target.value);
          setNb(PAR_PAGE);
        }}
        className={champ}
      />
      <div className="grid grid-cols-2 gap-3">
        <select
          aria-label="Filtrer par catégorie"
          value={categorie}
          onChange={(ev) => {
            setCategorie(ev.target.value);
            setNb(PAR_PAGE);
          }}
          className={champ}
        >
          <option value="">Toutes les catégories</option>
          {Object.entries(LIBELLE_CATEGORIE).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrer par statut"
          value={statut}
          onChange={(ev) => {
            setStatut(ev.target.value);
            setNb(PAR_PAGE);
          }}
          className={champ}
        >
          <option value="">Tous les statuts</option>
          {Object.entries(LIBELLE_STATUT_BIEN).map(([cle, texte]) => (
            <option key={cle} value={cle}>
              {texte}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={exporter}
        disabled={filtres.length === 0}
        className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700 disabled:opacity-50"
      >
        Exporter l'inventaire (CSV, ouvrable avec Excel)
      </button>

      {filtres.length === 0 ? (
        <p className="text-sm text-slate-500">Aucun bien trouvé.</p>
      ) : (
        <>
          <p className="text-xs text-slate-500">{filtres.length} bien(s)</p>
          {visibles.map((b) => (
            <div key={b.id} className="card space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-navy-800">{b.designation}</p>
                  <p className="text-xs text-slate-500">
                    {b.numero_inventaire} · {LIBELLE_CATEGORIE[b.categorie] ?? b.categorie}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${couleur[b.statut] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {LIBELLE_STATUT_BIEN[b.statut] ?? b.statut}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {[LIBELLE_ETAT[b.etat] ?? b.etat, b.lieu, b.affecte_a ? `Affecté à ${b.affecte_a}` : null]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {b.valeur_acquisition !== null && b.devise && (
                <p className="text-xs text-slate-600">Valeur : {fmt(b.valeur_acquisition, b.devise)}</p>
              )}
              <button
                type="button"
                onClick={() => onChoisir(b)}
                className="rounded-lg border border-navy-300 px-3 py-2 text-sm font-semibold text-navy-700"
              >
                Ouvrir la fiche
              </button>
            </div>
          ))}
          {filtres.length > nb && (
            <button
              type="button"
              onClick={() => setNb(nb + PAR_PAGE)}
              className="w-full rounded-lg border border-navy-300 bg-white px-4 py-3 text-base font-semibold text-navy-700"
            >
              Afficher plus
            </button>
          )}
        </>
      )}
    </section>
  );
        }
