import { useEffect, useState } from 'react';
import { IoAdd, IoChevronForward, IoClose } from 'react-icons/io5';
import ZoneEditorModal from '@/components/ZoneEditorModal';
import { useAppDispatch, useAppSelector } from '@/store';
import { fetchZones } from '@/store/slices/zones-slice';
import type { Zone } from '@/types';

export default function ZonesModal({ onClose }: { onClose: () => void }) {
  const dispatch = useAppDispatch();
  const { items: zones, status } = useAppSelector(s => s.zones);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchZones());
  }, [status, dispatch]);

  const openCreate = () => {
    setEditingZone(null);
    setEditorOpen(true);
  };

  const openEdit = (zone: Zone) => {
    setEditingZone(zone);
    setEditorOpen(true);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-md" onClick={e => e.stopPropagation()}>
        <div className="modal-lg-header">
          <h2 style={{ margin: 0 }}>Mis Zonas</h2>
          <span className="modal-lg-hint" />
          <button className="icon-btn accent" onClick={openCreate} title="Crear zona">
            <IoAdd size={19} />
          </button>
          <button className="icon-btn" onClick={onClose} title="Cerrar">
            <IoClose size={18} />
          </button>
        </div>

        <div className="modal-md-body">
          {status === 'loading' && zones.length === 0 ? (
            <div className="center-loading" style={{ minHeight: 200 }}>
              <span className="spinner" />
              Cargando zonas...
            </div>
          ) : zones.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <h3>Sin zonas creadas</h3>
              <p>Usa el botón + para dibujar tu primera zona segura</p>
            </div>
          ) : (
            zones.map(zone => (
              <div key={zone.id} className="card-row clickable" onClick={() => openEdit(zone)}>
                <div
                  style={{
                    width: 8,
                    alignSelf: 'stretch',
                    borderRadius: 4,
                    background: zone.color,
                    flexShrink: 0,
                  }}
                />
                <div className="card-info">
                  <div className="card-name">{zone.name}</div>
                  <div className="card-sub">{zone.coordinates.length} puntos</div>
                </div>
                <IoChevronForward color="rgba(255,255,255,0.25)" />
              </div>
            ))
          )}
        </div>
      </div>

      {editorOpen && (
        <ZoneEditorModal zone={editingZone} onClose={() => setEditorOpen(false)} />
      )}
    </div>
  );
}
