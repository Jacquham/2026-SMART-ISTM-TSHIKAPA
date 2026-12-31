
import { Route, Routes } from 'react-router-dom';

// Layout
import AppShell from './layout/AppShell';

// Pages principales
import Dashboard from './pages/Dashboard';
import EspacePage from './pages/EspacePage';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import ChangerMotDePasse from './pages/ChangerMotDePasse';
import Audit from './pages/Audit';
import ParametresInstitutionnels from './pages/ParametresInstitutionnels';

// Administration
import Comptes from './pages/Comptes';
import ReinitialiserMdp from './pages/ReinitialiserMdp';
import Commission from './pages/Commission';
import Etudiants from './pages/Etudiants';
import SectionsDepartements from './pages/SectionsDepartements';
import Enseignants from './pages/Enseignants';
import PersonnelAdmin from './pages/PersonnelAdmin';

// Enseignement
import CoursPage from './pages/Cours';
import EspaceSection from './pages/EspaceSection';
import Notes from './pages/Notes';
import Programmes from './pages/Programmes';
import Stages from './pages/Stages';
import Memoires from './pages/Memoires';

// Gestion et finances
import Finances from './pages/Finances';
import Budget from './pages/Budget';
import Patrimoine from './pages/Patrimoine';
import Achats from './pages/Achats';

// Documentation et communication
import RapportsRecus from './pages/RapportsRecus';
import Direction from './pages/Direction';
import Recherche from './pages/Recherche';
import Courrier from './pages/Courrier';
import Bibliotheque from './pages/Bibliotheque';
import Laboratoires from './pages/Laboratoires';
import Reunions from './pages/Reunions';
import Communication from './pages/Communication';
import Partenariats from './pages/Partenariats';
import Documents from './pages/Documents';

// Agenda
import Agenda from './pages/Agenda';

// Autres services
import Incidents from './pages/Incidents';
import Parcours from './pages/Parcours';
import Qualite from './pages/Qualite';
import Visas from './pages/Visas';
import Publications from './pages/Publications';
import Notifications from './pages/Notifications';
import Synthese from './pages/Synthese';

// Authentification
import { useAuth } from './lib/auth';
import { isSupabaseConfigured } from './lib/supabase';

// Écran de chargement
function Chargement() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <p className="text-sm font-medium text-navy-700">
        Chargement…
      </p>
    </div>
  );
}

// Compte non activé
function CompteNonActive() {
  const { signOut } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="card w-full max-w-md p-6 text-center">
        <h1 className="text-lg font-semibold text-navy-800">
          Compte non activé
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Votre connexion est valide, mais aucun profil n'est
          rattaché à ce compte. Contactez l'administrateur de
          l'Institut.
        </p>

        <button
          type="button"
          onClick={signOut}
          className="btn-primary mt-5 w-full py-3"
        >
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

// Application principale
export default function App() {
  const { loading, session, profil } = useAuth();

  // Authentification Supabase
  if (isSupabaseConfigured) {
    if (loading) {
      return <Chargement />;
    }

    if (!session) {
      return <Login />;
    }

    if (!profil) {
      return <CompteNonActive />;
    }

    if (profil.doit_changer_mdp) {
      return <ChangerMotDePasse />;
    }
  }

  // Routes de l'application
  return (
    <AppShell>
      <Routes>
        {/* Tableau de bord */}
        <Route path="/" element={<Dashboard />} />

        {/* Espaces */}
        <Route path="/espace/:id" element={<EspacePage />} />
        <Route path="/ma-section" element={<EspaceSection />} />

        {/* Administration */}
        <Route path="/comptes" element={<Comptes />} />
        <Route path="/reinitialiser-mdp" element={<ReinitialiserMdp />} />
        <Route path="/commission" element={<Commission />} />
        <Route path="/etudiants" element={<Etudiants />} />
        <Route path="/sections" element={<SectionsDepartements />} />
        <Route path="/enseignants" element={<Enseignants />} />
        <Route path="/personnel" element={<PersonnelAdmin />} />

        {/* Paramètres institutionnels */}
        <Route
          path="/parametres-institutionnels"
          element={<ParametresInstitutionnels />}
        />

        {/* Enseignement */}
        <Route path="/cours" element={<CoursPage />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/programmes" element={<Programmes />} />
        <Route path="/stages" element={<Stages />} />
        <Route path="/memoires" element={<Memoires />} />

        {/* Gestion et finances */}
        <Route path="/finances" element={<Finances />} />
        <Route path="/budget" element={<Budget />} />
        <Route path="/patrimoine" element={<Patrimoine />} />
        <Route path="/achats" element={<Achats />} />

        {/* Direction et services */}
        <Route path="/direction" element={<Direction />} />
        <Route path="/rapports" element={<RapportsRecus />} />
        <Route path="/recherche" element={<Recherche />} />
        <Route path="/courrier" element={<Courrier />} />
        <Route path="/bibliotheque" element={<Bibliotheque />} />
        <Route path="/laboratoires" element={<Laboratoires />} />
        <Route path="/reunions" element={<Reunions />} />
        <Route path="/communication" element={<Communication />} />
        <Route path="/partenariats" element={<Partenariats />} />
        <Route path="/documents" element={<Documents />} />

        {/* Agenda */}
        <Route path="/agenda" element={<Agenda />} />

        {/* Incidents */}
        <Route path="/incidents" element={<Incidents />} />

        {/* Autres services */}
        <Route path="/parcours" element={<Parcours />} />
        <Route path="/qualite" element={<Qualite />} />
        <Route path="/visas" element={<Visas />} />
        <Route path="/publications" element={<Publications />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/synthese" element={<Synthese />} />

        {/* Sécurité SEC-03 */}
        <Route path="/audit" element={<Audit />} />

        {/* Page introuvable */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
