import { Link, useParams } from 'react-router-dom';
import { findEspace } from '../config/espaces';

const badge: Record<string, string> = {
  Indispensable: 'bg-navy-700 text-white',
  Haute: 'bg-green-600 text-white',
  Moyenne: 'bg-navy-500 text-white',
  Basse: 'bg-slate-200 text-slate-700',
  'À arbitrer': 'bg-gold-500 text-slate-900',
};

// Modules déjà réalisés : code du module -> page et texte du bouton.
// Pour relier un autre module, ajoutez une ligne ici.
const LIENS: Record<string, { to: string; texte: string }> = {
  'DG-01': { to: '/direction', texte: 'Ouvrir la Direction générale' },
  'DG-02': { to: '/direction', texte: 'Ouvrir les décisions' },
  'ACA-01': { to: '/synthese', texte: 'Ouvrir les statistiques' },
  'REC-04': { to: '/partenariats', texte: 'Ouvrir les partenariats et conventions' },
  'RAP-01': { to: '/synthese', texte: 'Ouvrir les rapports et statistiques' },
  'DG-03': { to: '/visas', texte: 'Ouvrir les visas et validations' },
  'DG-04': { to: '/partenariats', texte: 'Ouvrir les partenariats et conventions' },
  'ACA-02': { to: '/enseignants', texte: 'Ouvrir les enseignants' },
  'ACA-03': { to: '/cours', texte: 'Ouvrir les cours et charges horaires' },
  'ACA-04': { to: '/sections', texte: 'Ouvrir la gestion des sections' },
  'ACA-05': { to: '/programmes', texte: 'Ouvrir les programmes LMD' },
  'ACA-06': { to: '/etudiants', texte: 'Ouvrir les dossiers étudiants' },
  'ACA-07': { to: '/commission', texte: "Ouvrir la commission d'inscription" },
  'ACA-08': { to: '/parcours', texte: 'Ouvrir le parcours des étudiants' },
  'ACA-09': { to: '/notes', texte: 'Ouvrir les notes de cours' },
  'ACA-10': { to: '/stages', texte: 'Ouvrir les stages cliniques' },
  'REC-01': { to: '/recherche', texte: 'Ouvrir la recherche scientifique' },
  'REC-02': { to: '/publications', texte: 'Ouvrir les publications scientifiques' },
  'QUA-01': { to: '/qualite', texte: 'Ouvrir les évaluations' },
  'QUA-02': { to: '/qualite', texte: 'Ouvrir les indicateurs et plans' },
  'REC-03': { to: '/memoires', texte: 'Ouvrir les TFC, mémoires et soutenances' },
  'ADM-01': { to: '/personnel', texte: 'Ouvrir le personnel administratif' },
  'ADM-02': { to: '/patrimoine', texte: 'Ouvrir le patrimoine et les infrastructures' },
  'ADM-03': { to: '/laboratoires', texte: 'Ouvrir les laboratoires et équipements' },
  'ADM-04': { to: '/achats', texte: 'Ouvrir les achats et approvisionnement' },
  'ADM-05': { to: '/achats', texte: 'Ouvrir les stocks' },
  'ADM-06': { to: '/reunions', texte: 'Ouvrir les réunions et comptes rendus' },
  'BUD-01': { to: '/budget', texte: 'Ouvrir le budget et les engagements' },
  'BUD-02': { to: '/finances', texte: 'Ouvrir les finances des étudiants' },
  'BUD-03': { to: '/budget', texte: 'Ouvrir les dépenses et justificatifs' },
  'BUD-04': { to: '/personnel', texte: 'Ouvrir la paie du personnel' },
  'BUD-05': { to: '/budget', texte: 'Ouvrir les rapports financiers' },
  'BIB-01': { to: '/bibliotheque', texte: 'Ouvrir la bibliothèque virtuelle' },
  'BIB-02': { to: '/bibliotheque', texte: 'Ouvrir la bibliothèque virtuelle' },
  'COM-01': { to: '/communication', texte: 'Ouvrir les communications' },
  'DOC-02': { to: '/courrier', texte: 'Ouvrir le courrier' },
  'DOC-01': { to: '/documents', texte: 'Ouvrir les documents' },
  'DOC-03': { to: '/documents', texte: 'Ouvrir les archives' },
  'SEC-01': { to: '/comptes', texte: 'Ouvrir les comptes' },
};

export default function EspacePage() {
  const { id } = useParams();
  const espace = findEspace(id);

  if (!espace) {
    return (
      <div>
        <p>Espace introuvable.</p>
        <Link className="text-navy-500 underline" to="/">
          Retour au tableau de bord
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs text-slate-500">
          <Link to="/" className="underline">
            Tableau de bord
          </Link>{' '}
          / {espace.nom}
        </p>

        <h1 className="text-2xl font-bold text-navy-700">{espace.nom}</h1>

        <p className="text-sm text-slate-600">Responsable : {espace.responsable}</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {espace.modules.map((m) => {
          const lien = LIENS[m.code];
          return (
            <div
              key={m.code}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs text-navy-500">{m.code}</span>

                <span className={`rounded-full px-2 py-0.5 text-xs ${badge[m.priorite]}`}>
                  {m.priorite}
                </span>
              </div>

              <p className="mt-2 font-semibold text-slate-800">{m.nom}</p>

              {lien ? (
                <Link
                  to={lien.to}
                  className="mt-4 inline-block rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
                >
                  {lien.texte}
                </Link>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  Écran en cours de réalisation — phase 1 (prototype).
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
