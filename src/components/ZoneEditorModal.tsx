import { GoogleMap, MarkerF, PolygonF, PolylineF } from '@react-google-maps/api';
import { useCallback, useRef, useState } from 'react';
import {
  IoArrowUndoOutline,
  IoClose,
  IoSaveOutline,
  IoTrashOutline,
} from 'react-icons/io5';
import { DEFAULT_CENTER, DEFAULT_ZOOM, MAP_OPTIONS, toLatLng } from '@/constants/map';
import { PaletteColors } from '@/constants/theme';
import { useAppDispatch, useAppSelector } from '@/store';
import { addZone, deleteZone, updateZone } from '@/store/slices/zones-slice';
import type { Zone } from '@/types';

type Coord = { latitude: number; longitude: number };

// Small colored dot instead of the default Google Maps pin
const dotIcon = (color: string): google.maps.Symbol => ({
  path: google.maps.SymbolPath.CIRCLE,
  scale: 7,
  fillColor: color,
  fillOpacity: 1,
  strokeColor: '#FFFFFF',
  strokeWeight: 2.5,
});

export default function ZoneEditorModal({
  zone,
  onClose,
}: {
  zone: Zone | null; // null = create
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { saving, deletingId } = useAppSelector(s => s.zones);

  const [coordinates, setCoordinates] = useState<Coord[]>(zone?.coordinates ?? []);
  const [name, setName] = useState(zone?.name ?? '');
  const [color, setColor] = useState<string>(zone?.color ?? PaletteColors[0]);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  const polygonRef = useRef<google.maps.Polygon | null>(null);

  const onMapLoad = useCallback(
    (map: google.maps.Map) => {
      mapRef.current = map;
      if (zone && zone.coordinates.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        zone.coordinates.forEach(c => bounds.extend(toLatLng(c)));
        map.fitBounds(bounds, 60);
      }
    },
    [zone],
  );

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (colorPickerOpen) {
      setColorPickerOpen(false);
      return;
    }
    if (!e.latLng) return;
    setCoordinates(prev => [...prev, { latitude: e.latLng!.lat(), longitude: e.latLng!.lng() }]);
  };

  // Sync vertex drags / midpoint inserts from the editable polygon back to state
  const syncFromPolygon = () => {
    const poly = polygonRef.current;
    if (!poly) return;
    const path = poly.getPath();
    const next: Coord[] = [];
    for (let i = 0; i < path.getLength(); i++) {
      const p = path.getAt(i);
      next.push({ latitude: p.lat(), longitude: p.lng() });
    }
    setCoordinates(next);
  };

  const handleSave = async () => {
    if (coordinates.length < 3) {
      alert('Necesitas al menos 3 puntos para crear una zona. Haz clic en el mapa para agregar más.');
      return;
    }
    if (!name.trim()) {
      alert('Ingresa un nombre para identificar esta zona.');
      return;
    }
    if (zone) {
      await dispatch(updateZone({ ...zone, name: name.trim(), color, coordinates }));
    } else {
      await dispatch(addZone({ name: name.trim(), color, coordinates }));
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!zone) return;
    if (confirm(`¿Eliminar la zona "${zone.name}"? Esta acción no se puede deshacer.`)) {
      await dispatch(deleteZone(zone.id));
      onClose();
    }
  };

  const isDeleting = deletingId === zone?.id;
  const busy = saving || isDeleting;

  return (
    // stopPropagation: this modal can be nested inside the zones-list modal
    <div
      className="modal-backdrop"
      onClick={e => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-lg-header">
          <h2 style={{ margin: 0 }}>{zone ? 'Editar zona' : 'Nueva zona'}</h2>
          <span className="modal-lg-hint">
            {coordinates.length === 0
              ? 'Haz clic en el mapa para agregar puntos'
              : coordinates.length < 3
                ? `${3 - coordinates.length} punto${3 - coordinates.length !== 1 ? 's' : ''} más para cerrar la zona`
                : 'Arrastra los puntos para ajustar el polígono'}
          </span>
          <button className="icon-btn" onClick={onClose} title="Cerrar">
            <IoClose size={18} />
          </button>
        </div>

        <div className="modal-lg-map">
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={DEFAULT_CENTER}
            zoom={DEFAULT_ZOOM}
            options={MAP_OPTIONS}
            onLoad={onMapLoad}
            onClick={handleMapClick}
          >
            {coordinates.length >= 3 && (
              <PolygonF
                key={`poly-${coordinates.length}-${color}`}
                paths={coordinates.map(toLatLng)}
                editable
                onLoad={poly => {
                  polygonRef.current = poly;
                }}
                onUnmount={() => {
                  polygonRef.current = null;
                }}
                onMouseUp={syncFromPolygon}
                options={{
                  fillColor: color,
                  fillOpacity: 0.2,
                  strokeColor: color,
                  strokeWeight: 2.5,
                }}
              />
            )}

            {coordinates.length === 2 && (
              <PolylineF
                path={coordinates.map(toLatLng)}
                options={{ strokeColor: color, strokeWeight: 2.5 }}
              />
            )}

            {coordinates.length < 3 &&
              coordinates.map((c, i) => (
                <MarkerF
                  key={i}
                  position={toLatLng(c)}
                  icon={dotIcon(color)}
                  draggable
                  onDragEnd={e => {
                    if (!e.latLng) return;
                    const moved = { latitude: e.latLng.lat(), longitude: e.latLng.lng() };
                    setCoordinates(prev => prev.map((p, j) => (j === i ? moved : p)));
                  }}
                />
              ))}
          </GoogleMap>
        </div>

        <div className="modal-lg-footer">
          <input
            className="name-input"
            placeholder="Nombre de la zona"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <div style={{ position: 'relative' }}>
            <button
              className="pill-btn subtle"
              onClick={() => setColorPickerOpen(v => !v)}
              title="Color de la zona"
            >
              <span className="color-dot" style={{ background: color, width: 16, height: 16 }} />
              Color
            </button>
            {colorPickerOpen && (
              <div
                className="dropdown-panel"
                style={{ bottom: 54, top: 'auto', left: 0, padding: 12, width: 200 }}
              >
                <div className="color-row">
                  {PaletteColors.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={`color-swatch${c === color ? ' selected' : ''}`}
                      style={{ background: c, width: 30, height: 30 }}
                      onClick={() => {
                        setColor(c);
                        setColorPickerOpen(false);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            className="pill-btn subtle"
            onClick={() => setCoordinates(prev => prev.slice(0, -1))}
            disabled={coordinates.length === 0}
          >
            <IoArrowUndoOutline size={15} /> Deshacer
          </button>

          <div style={{ flex: 1 }} />

          {zone && (
            <button className="pill-btn danger" onClick={handleDelete} disabled={busy}>
              {isDeleting ? <span className="spinner" /> : <><IoTrashOutline size={15} /> Eliminar</>}
            </button>
          )}
          <button className="pill-btn primary" onClick={handleSave} disabled={busy}>
            {saving ? <span className="spinner" /> : <><IoSaveOutline size={15} /> Guardar</>}
          </button>
        </div>
      </div>
    </div>
  );
}
