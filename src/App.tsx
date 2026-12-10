import { Route, Routes } from 'react-router-dom';
import AppShell from './layout/AppShell';
import Dashboard from './pages/Dashboard';
import EspacePage from './pages/EspacePage';
import NotFound from './pages/NotFound';
import Login from './pages/Login';
import ChangerMotDePasse from './pages/ChangerMotDePasse';
import Comptes from './pages/Comptes';
import ReinitialiserMdp from './pages/ReinitialiserMdp';
import Commission from './pages/Commission';
import Etudiants from './pages/Etudiants';
import SectionsDepartements from './pages/SectionsDepartements';
import Enseignants from './pages/Enseignants';
import CoursPage from './pages/Cours';
import EspaceSection from './pages/EspaceSection';
import RapportsRecus from './pages/RapportsRecus';
import Finances from './pages/Finances';
import Direction from './pages/Direction';
import Notes from './pages/Notes';
import Recherche from './pages/Recherche';
import PersonnelAdmin from './pages/PersonnelAdmin';
import Courrier from './pages/Courrier';
import Budget from './pages/Budget';
import Bibliotheque from './pages/Bibliotheque';
import Patrimoine from './pages/Patrimoine';
import Laboratoires from './pages/Laboratoires';
import Achats from './pages/Achats';
import Reunions from './pages/Reunions';
import Communication from './pages/Communication';
import Programmes from './pages/Programmes';
import Stages from './pages/Stages';
import Memoires from './pages/Memoires';
import Partenariats from './pages/Partenariats';

import { useAuth } from './lib/auth';
import { isSupabaseConfigured } from './lib/supabase';
import Documents from './pages/Documents';
function Chargement() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface">
      <p className="text-sm font-medium text-navy-700">Chargement…</p>
    </div>
  );
}

function CompteNonActive() {
  const { signOut } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="card w-full max-w-md p-6 text-center">
        <h1 className="text-lg font-semibold text-navy-800">Compte non activé</h1>
        <p className="mt-2 text-sm text-slate-600">
          Votre connexion est valide, mais aucun profil n'est rattaché à ce compte. Contactez l'administrateur de
          l'Institut.
        </p>
        <button type="button" onClick={signOut} className="btn-primary mt-5 w-full py-3">
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const { loading, session, profil } = useAuth();

  // Mode démonstration local uniquement (sans configuration Supabase).
  if (isSupabaseConfigured) {
    if (loading) return <Chargement />;
    if (!session) return <Login />;
    if (!profil) return <CompteNonActive />;
    if (profil.doit_changer_mdp) return <ChangerMotDePasse />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/espace/:id" element={<EspacePage />} />
        <Route path="/comptes" element={<Comptes />} />
        <Route path="/reinitialiser-mdp" element={<ReinitialiserMdp />} />
        <Route path="/commission" element={<Commission />} />
        <Route path="/etudiants" element={<Etudiants />} />
        <Route path="/sections" element={<SectionsDepartements />} />
        <Route path="/enseignants" element={<Enseignants />} />
        <Route path="/cours" element={<CoursPage />} />
        <Route path="/ma-section" element={<EspaceSection />} />
        <Route path="/rapports" element={<RapportsRecus />} />
        <Route path="/finances" element={<Finances />} />
        <Route path="/direction" element={<Direction />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/recherche" element={<Recherche />} />
        <Route path="/personnel" element={<PersonnelAdmin />} />
        <Route path="/courrier" element={<Courrier />} />
        <Route path="/budget" element={<Budget />} />
        <Route path="/bibliotheque" element={<Bibliotheque />} />
        <Route path="/programmes" element={<Programmes />} />
        <Route path="/patrimoine" element={<Patrimoine />} />
        <Route path="/laboratoires" element={<Laboratoires />} />
        <Route path="/achats" element={<Achats />} />
        <Route path="/reunions" element={<Reunions />} />
        <Route path="/communication" element={<Communication />} />
        <Route path="/stages" element={<Stages />} />
        <Route path="/memoires" element={<Memoires />} />
        <Route path="/partenariats" element={<Partenariats />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AppShell>
  );
}
