import { useState, type FormEvent } from 'react';
import {
  IoAlertCircle,
  IoArrowForward,
  IoEyeOffOutline,
  IoEyeOutline,
  IoLockClosedOutline,
  IoMailOutline,
  IoPersonAddOutline,
} from 'react-icons/io5';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/store';
import { clearAuthError, login } from '@/store/slices/auth-slice';

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector(s => s.auth);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password || loading) return;
    const result = await dispatch(login({ identifier: identifier.trim(), password }));
    if (login.fulfilled.match(result)) navigate('/', { replace: true });
  };

  return (
    <div className="auth-root">
      <div className="auth-card">
        <div className="auth-brand">
          <h1>KidSafe</h1>
          <p>Panel web para padres</p>
        </div>

        <div className="auth-title">Bienvenido de vuelta</div>
        <div className="auth-sub">Ingresa tus credenciales para continuar</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Correo electrónico</label>
            <div className="input-row">
              <IoMailOutline className="input-icon" />
              <input
                type="text"
                placeholder="tu@correo.com"
                value={identifier}
                onChange={e => {
                  if (error) dispatch(clearAuthError());
                  setIdentifier(e.target.value);
                }}
                autoComplete="username"
              />
            </div>
          </div>

          <div className="field">
            <label>Contraseña</label>
            <div className="input-row">
              <IoLockClosedOutline className="input-icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => {
                  if (error) dispatch(clearAuthError());
                  setPassword(e.target.value);
                }}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="input-icon-btn"
                onClick={() => setShowPassword(v => !v)}
                title={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <IoEyeOffOutline /> : <IoEyeOutline />}
              </button>
            </div>
          </div>

          {error && (
            <div className="error-banner">
              <IoAlertCircle size={16} /> {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? (
              <span className="spinner" />
            ) : (
              <>
                Ingresar <IoArrowForward />
              </>
            )}
          </button>
        </form>

        <div className="auth-divider">¿No tienes cuenta?</div>
        <Link to="/register">
          <button type="button" className="btn-outline">
            <IoPersonAddOutline /> Crear cuenta de padre
          </button>
        </Link>
      </div>
    </div>
  );
}
