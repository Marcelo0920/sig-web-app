import { useState, type FormEvent } from 'react';
import {
  IoAlertCircle,
  IoArrowForward,
  IoCheckmarkCircle,
  IoCloseCircle,
  IoLockClosedOutline,
  IoMailOutline,
  IoPersonOutline,
} from 'react-icons/io5';
import { Link, useNavigate } from 'react-router-dom';
import { BrandColors } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { clearAuthError, register } from '@/store/slices/auth-slice';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { loading, error } = useAppSelector(s => s.auth);

  const mismatch = confirm.length > 0 && confirm !== password;
  const valid = name.trim() && email.trim() && password.length >= 4 && !mismatch;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || loading) return;
    const result = await dispatch(
      register({ name: name.trim(), email: email.trim(), password }),
    );
    if (register.fulfilled.match(result)) navigate('/', { replace: true });
  };

  return (
    <div className="auth-root">
      <div className="auth-card">
        <div className="auth-brand">
          <h1>Crear Cuenta</h1>
          <p>Solo para padres y tutores</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Nombre completo</label>
            <div className="input-row">
              <IoPersonOutline className="input-icon" />
              <input
                type="text"
                placeholder="Tu nombre completo"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label>Correo electrónico</label>
            <div className="input-row">
              <IoMailOutline className="input-icon" />
              <input
                type="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={e => {
                  if (error) dispatch(clearAuthError());
                  setEmail(e.target.value);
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
                type="password"
                placeholder="Mínimo 4 caracteres"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="field">
            <label>Confirmar contraseña</label>
            <div
              className="input-row"
              style={mismatch ? { borderColor: 'rgba(239,68,68,0.6)' } : undefined}
            >
              <IoLockClosedOutline className="input-icon" />
              <input
                type="password"
                placeholder="Repite tu contraseña"
                value={confirm}
                onChange={e => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
              {confirm.length > 0 &&
                (mismatch ? (
                  <IoCloseCircle color={BrandColors.danger} size={18} />
                ) : (
                  <IoCheckmarkCircle color={BrandColors.success} size={18} />
                ))}
            </div>
          </div>

          {error && (
            <div className="error-banner">
              <IoAlertCircle size={16} /> {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={!valid || loading}>
            {loading ? (
              <span className="spinner" />
            ) : (
              <>
                Crear Cuenta <IoArrowForward />
              </>
            )}
          </button>
        </form>

        <div className="auth-divider">¿Ya tienes cuenta?</div>
        <Link to="/login">
          <button type="button" className="btn-outline">Iniciar sesión</button>
        </Link>
      </div>
    </div>
  );
}
