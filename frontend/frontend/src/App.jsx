import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { TimerProvider } from './timer';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Planning from './pages/Planning';
import Interventions from './pages/Interventions';
import Solutions from './pages/Solutions';
import Formation from './pages/Formation';
import Clients from './pages/Clients';
import ClientFiche from './pages/ClientFiche';
import Rapport from './pages/Rapport';
import RapportPrint from './pages/RapportPrint';
import Users from './pages/Users';

/** Redirige vers /login si non connecté ; vers / si la page est réservée à l'admin. */
function Protected({ children, admin = false }) {
  const { user, ready, isAdmin } = useAuth();
  const location = useLocation();
  if (!ready) return <div className="state">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/rapport/imprimer" element={<Protected><RapportPrint /></Protected>} />

      <Route element={<Protected><TimerProvider><Layout /></TimerProvider></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="planning" element={<Planning />} />
        <Route path="interventions" element={<Interventions />} />
        <Route path="solutions" element={<Solutions />} />
        <Route path="formation" element={<Formation />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientFiche />} />
        <Route path="rapport" element={<Rapport />} />
        <Route path="utilisateurs" element={<Protected admin><Users /></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
