import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Layers, LogIn } from 'lucide-react';
import { useAuth } from '../auth';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [f, setF] = useState({ login: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={location.state?.from || '/'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      await login(f.login.trim(), f.password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand"><Layers size={30} /> <span>SupportBook</span></div>
        <p className="muted">Connectez-vous pour accéder à l'espace de l'équipe.</p>

        <label>Identifiant
          <input autoFocus autoComplete="username" required value={f.login}
                 onChange={(e) => setF({ ...f, login: e.target.value })} />
        </label>
        <label>Mot de passe
          <input type="password" autoComplete="current-password" required value={f.password}
                 onChange={(e) => setF({ ...f, password: e.target.value })} />
        </label>

        {error && <p className="login-error">{error}</p>}

        <button className="btn btn-primary btn-block" disabled={busy}>
          <LogIn size={16} /> {busy ? 'Connexion…' : 'Se connecter'}
        </button>
        <p className="muted small center">Mot de passe oublié ? Demandez à l'administrateur de le réinitialiser.</p>
      </form>
    </div>
  );
}
