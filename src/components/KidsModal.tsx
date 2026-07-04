import { useEffect, useState, type FormEvent } from 'react';
import {
  IoAdd,
  IoClose,
  IoPencilOutline,
  IoTrashOutline,
} from 'react-icons/io5';
import { BrandColors, PaletteColors } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { addKid, deleteKid, fetchKids, updateKid } from '@/store/slices/kids-slice';
import { isKidStale, timeAgo, type Kid } from '@/types';

export default function KidsModal({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { items: kids, status, saving, deletingId } = useAppSelector(s => s.kids);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Kid | null>(null);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [color, setColor] = useState<string>(PaletteColors[0]);

  useEffect(() => {
    dispatch(fetchKids());
  }, [dispatch]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAge('');
    setUsername('');
    setPassword('');
    setColor(PaletteColors[0]);
    setFormOpen(true);
  };

  const openEdit = (kid: Kid) => {
    setEditing(kid);
    setName(kid.name);
    setAge(String(kid.age));
    setUsername(kid.username);
    setPassword('');
    setColor(kid.color);
    setFormOpen(true);
  };

  const ageNum = parseInt(age, 10);
  const valid =
    name.trim() &&
    !isNaN(ageNum) &&
    ageNum >= 1 &&
    ageNum <= 17 &&
    username.trim() &&
    (editing ? true : password.trim().length >= 4);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    if (editing) {
      await dispatch(
        updateKid({
          kid: { ...editing, name: name.trim(), username: username.trim(), age: ageNum, color },
          password: password.trim() || undefined,
        }),
      );
    } else {
      await dispatch(
        addKid({
          name: name.trim(),
          username: username.trim(),
          password: password.trim(),
          age: ageNum,
          color,
        }),
      );
    }
    setFormOpen(false);
  };

  const handleDelete = (kid: Kid) => {
    if (confirm(`¿Eliminar el perfil de ${kid.name}? Esta acción no se puede deshacer.`)) {
      dispatch(deleteKid(kid.id));
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-md" onClick={e => e.stopPropagation()}>
        <div className="modal-lg-header">
          <h2 style={{ margin: 0 }}>Mis Niños</h2>
          <span className="modal-lg-hint" />
          <button className="icon-btn accent" onClick={openCreate} title="Agregar niño">
            <IoAdd size={19} />
          </button>
          <button className="icon-btn" onClick={onClose} title="Cerrar">
            <IoClose size={18} />
          </button>
        </div>

        <div className="modal-md-body">
          {status === 'loading' && kids.length === 0 ? (
            <div className="center-loading" style={{ minHeight: 200 }}>
              <span className="spinner" />
              Cargando niños...
            </div>
          ) : kids.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <h3>Sin niños registrados</h3>
              <p>Usa el botón + para agregar tu primer niño</p>
            </div>
          ) : (
            kids.map(kid => {
              const stale = isKidStale(kid);
              const statusColor = stale ? '#666' : kid.safe ? BrandColors.success : BrandColors.danger;
              const statusLabel = stale ? 'Sin señal' : kid.safe ? 'En zona segura' : 'Fuera de zona';
              return (
                <div
                  key={kid.id}
                  className="card-row"
                  style={deletingId === kid.id ? { opacity: 0.45 } : undefined}
                >
                  <div className="avatar" style={{ borderColor: stale ? '#555' : kid.color }}>
                    {kid.name[0]}
                  </div>
                  <div className="card-info">
                    <div className="card-name">{kid.name}</div>
                    <div className="card-sub">
                      {kid.age} años · @{kid.username}
                    </div>
                    <span
                      className="status-badge"
                      style={{ background: `${statusColor}26`, color: statusColor }}
                    >
                      <span className="dot" style={{ background: statusColor }} />
                      {statusLabel}
                      <span style={{ color: 'rgba(255,255,255,0.28)', fontWeight: 500 }}>
                        · {kid.lastSeen ? timeAgo(kid.lastSeen) : 'Sin datos'}
                      </span>
                    </span>
                  </div>
                  <button className="icon-btn" onClick={() => openEdit(kid)} title="Editar">
                    <IoPencilOutline size={16} color={BrandColors.accentLink} />
                  </button>
                  <button className="icon-btn" onClick={() => handleDelete(kid)} title="Eliminar">
                    <IoTrashOutline size={16} color={BrandColors.dangerLight} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {formOpen && (
        <div
          className="modal-backdrop"
          onClick={e => {
            e.stopPropagation();
            setFormOpen(false);
          }}
        >
          <form className="modal" onClick={e => e.stopPropagation()} onSubmit={handleSave}>
            <h2>{editing ? 'Editar niño' : 'Agregar niño'}</h2>

            <div className="field">
              <label>Nombre completo</label>
              <div className="input-row">
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Nombre del niño" />
              </div>
            </div>

            <div className="field">
              <label>Edad (1 – 17 años)</label>
              <div className="input-row">
                <input
                  value={age}
                  onChange={e => setAge(e.target.value.replace(/\D/g, ''))}
                  placeholder="Edad"
                  inputMode="numeric"
                />
              </div>
            </div>

            <div className="field">
              <label>Usuario</label>
              <div className="input-row">
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                  placeholder="Usuario del niño"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="field">
              <label>{editing ? 'Nueva contraseña (opcional)' : 'Contraseña (mín. 4 caracteres)'}</label>
              <div className="input-row">
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder={editing ? 'Dejar en blanco para no cambiar' : 'Contraseña'}
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div className="field">
              <label>Color</label>
              <div className="color-row">
                {PaletteColors.map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`color-swatch${c === color ? ' selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="btn-cancel" onClick={() => setFormOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="btn-save" disabled={!valid || saving}>
                {saving ? <span className="spinner" /> : editing ? 'Guardar cambios' : 'Agregar'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
