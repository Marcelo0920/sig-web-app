import { GoogleMap, OverlayViewF, OverlayView, PolygonF, PolylineF } from '@react-google-maps/api';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IoAlertCircle,
  IoChevronDown,
  IoChevronUp,
  IoClose,
  IoFootstepsOutline,
  IoLogInOutline,
  IoLogOutOutline,
  IoMapOutline,
  IoMenu,
  IoNotifications,
  IoNotificationsOffOutline,
  IoNotificationsOutline,
  IoPeople,
  IoPeopleOutline,
} from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';
import KidsModal from '@/components/KidsModal';
import ToastStack from '@/components/ToastStack';
import ZonesModal from '@/components/ZonesModal';
import { DEFAULT_CENTER, DEFAULT_ZOOM, MAP_OPTIONS, toLatLng } from '@/constants/map';
import { BrandColors } from '@/constants/theme';
import { api } from '@/services/http';
import { connectSocket, disconnectSocket } from '@/services/socket';
import { useAppDispatch, useAppSelector } from '@/store';
import { logout } from '@/store/slices/auth-slice';
import { eventReceived, fetchEvents, markEventsSeen } from '@/store/slices/events-slice';
import { fetchKids, kidLocationUpdated } from '@/store/slices/kids-slice';
import { fetchZones } from '@/store/slices/zones-slice';
import {
  isKidStale,
  timeAgo,
  type AppEvent,
  type Kid,
  type KidLocationUpdate,
} from '@/types';

const EVENT_STYLES: Record<AppEvent['type'], { Icon: typeof IoAlertCircle; color: string }> = {
  zone_enter: { Icon: IoLogInOutline, color: BrandColors.success },
  zone_exit: { Icon: IoLogOutOutline, color: BrandColors.warning },
  panic: { Icon: IoAlertCircle, color: BrandColors.danger },
};

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const mapRef = useRef<google.maps.Map | null>(null);

  const token = useAppSelector(s => s.auth.token);
  const user = useAppSelector(s => s.auth.user);
  const kids = useAppSelector(s => s.kids.items);
  const zones = useAppSelector(s => s.zones.items);
  const events = useAppSelector(s => s.events.items);
  const hasUnread = useAppSelector(s => s.events.unread);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [kidsModalOpen, setKidsModalOpen] = useState(false);
  const [zonesModalOpen, setZonesModalOpen] = useState(false);
  const [selectedKidId, setSelectedKidId] = useState<string | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [myPosition, setMyPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [historyKidId, setHistoryKidId] = useState<string | null>(null);
  const [historyPath, setHistoryPath] = useState<google.maps.LatLngLiteral[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const selectedKid = kids.find(k => k.id === selectedKidId) ?? null;
  const selectedZone = zones.find(z => z.id === selectedZoneId) ?? null;

  // Initial data
  useEffect(() => {
    dispatch(fetchKids());
    dispatch(fetchZones());
    dispatch(fetchEvents());
  }, [dispatch]);

  // Realtime socket
  useEffect(() => {
    if (!token) return;
    const socket = connectSocket(token);
    socket.on('location:update', (u: KidLocationUpdate) => dispatch(kidLocationUpdated(u)));
    socket.on('zone:enter', (ev: AppEvent) => dispatch(eventReceived(ev)));
    socket.on('zone:exit', (ev: AppEvent) => dispatch(eventReceived(ev)));
    socket.on('panic', (ev: AppEvent) => dispatch(eventReceived(ev)));
    return () => disconnectSocket();
  }, [token, dispatch]);

  // Parent's own location (browser geolocation)
  useEffect(() => {
    if (!navigator.geolocation) return;
    let centered = false;
    const watchId = navigator.geolocation.watchPosition(
      pos => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyPosition(p);
        if (!centered) {
          centered = true;
          mapRef.current?.panTo(p);
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
  }, []);

  const closePanels = () => {
    setDropdownOpen(false);
    setNotifOpen(false);
  };

  const closeBubble = () => {
    setSelectedKidId(null);
    setSelectedZoneId(null);
    setHistoryKidId(null);
    setHistoryPath(null);
  };

  const selectKid = (kid: Kid) => {
    closePanels();
    setSelectedZoneId(null);
    setSelectedKidId(kid.id);
    if (kid.coordinate) {
      mapRef.current?.panTo(toLatLng(kid.coordinate));
      mapRef.current?.setZoom(16);
    }
  };

  const selectZone = (zoneId: string) => {
    closePanels();
    setSelectedKidId(null);
    setHistoryKidId(null);
    setHistoryPath(null);
    setSelectedZoneId(zoneId);
  };

  const toggleHistory = async (kid: Kid) => {
    if (historyKidId === kid.id) {
      setHistoryKidId(null);
      setHistoryPath(null);
      return;
    }
    setHistoryLoading(true);
    try {
      const res = await api<{ coordinates: Array<{ latitude: number; longitude: number }> }>(
        `/api/kids/${kid.id}/history`,
      );
      if (!res.coordinates || res.coordinates.length < 2) {
        alert(`${kid.name} aún no tiene recorrido registrado hoy.`);
        return;
      }
      const path = res.coordinates.map(toLatLng);
      setHistoryKidId(kid.id);
      setHistoryPath(path);
      const bounds = new google.maps.LatLngBounds();
      path.forEach(p => bounds.extend(p));
      mapRef.current?.fitBounds(bounds, 80);
    } catch {
      alert('No se pudo cargar el recorrido.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login', { replace: true });
  };

  const activeKids = kids.length;

  return (
    <div className="map-page">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        options={MAP_OPTIONS}
        onLoad={onMapLoad}
        onClick={() => {
          if (dropdownOpen || notifOpen) closePanels();
          else if (selectedKidId || selectedZoneId) closeBubble();
        }}
      >
        {/* Zones */}
        {zones.map(zone => (
          <PolygonF
            key={zone.id}
            paths={zone.coordinates.map(toLatLng)}
            onClick={() =>
              selectedZoneId === zone.id ? closeBubble() : selectZone(zone.id)
            }
            options={{
              fillColor: zone.color,
              fillOpacity: 0.2,
              strokeColor: zone.color,
              strokeWeight: 2.5,
              clickable: true,
            }}
          />
        ))}

        {/* Today's route */}
        {historyPath && historyKidId && (
          <PolylineF
            path={historyPath}
            options={{
              strokeColor: kids.find(k => k.id === historyKidId)?.color ?? BrandColors.accentBlue,
              strokeWeight: 3.5,
            }}
          />
        )}

        {/* Parent's own position */}
        {myPosition && (
          <OverlayViewF position={myPosition} mapPaneName={OverlayView.OVERLAY_LAYER}>
            <div className="parent-dot" title={user?.name ?? 'Tú'} />
          </OverlayViewF>
        )}

        {/* Kids */}
        {kids
          .filter(k => k.coordinate != null)
          .map(kid => (
            <OverlayViewF
              key={kid.id}
              position={toLatLng(kid.coordinate!)}
              mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
            >
              <div
                className={`kid-marker${isKidStale(kid) ? ' stale' : ''}`}
                style={{ borderColor: kid.color }}
                onMouseDown={e => e.stopPropagation()}
                onClick={e => {
                  e.stopPropagation();
                  if (selectedKidId === kid.id) closeBubble();
                  else selectKid(kid);
                }}
              >
                {kid.name[0]}
                {!kid.safe && !isKidStale(kid) && <span className="alert-dot" />}
              </div>
            </OverlayViewF>
          ))}
      </GoogleMap>

      {/* ── Top bar ── */}
      <div className="topbar">
        <button className="chip-btn" onClick={() => setSidebarOpen(true)} title="Menú">
          <IoMenu size={20} />
        </button>

        <div className="kids-wrap">
          <button
            className={`kids-pill${activeKids > 0 ? ' active' : ''}`}
            onClick={() => {
              setNotifOpen(false);
              if (activeKids > 0) setDropdownOpen(v => !v);
            }}
          >
            {activeKids > 0 ? <IoPeople size={15} /> : <IoPeopleOutline size={15} />}
            <span>
              {activeKids === 0
                ? '0 niños registrados'
                : `${activeKids} niño${activeKids !== 1 ? 's' : ''} activo${activeKids !== 1 ? 's' : ''}`}
            </span>
            {activeKids > 0 &&
              (dropdownOpen ? <IoChevronUp size={13} /> : <IoChevronDown size={13} />)}
          </button>

          {dropdownOpen && (
            <div className="dropdown-panel" style={{ left: 0, right: 0, top: 52 }}>
              {kids.map(kid => (
                <button key={kid.id} className="dropdown-item" onClick={() => selectKid(kid)}>
                  <span className="color-dot" style={{ background: kid.color }} />
                  <span style={{ flex: 1 }}>{kid.name}</span>
                  <span style={{ color: 'rgba(255,255,255,0.38)', fontSize: 12 }}>
                    {kid.age} años
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ flex: 1 }} />

        <button
          className="chip-btn"
          title="Notificaciones"
          onClick={() => {
            setDropdownOpen(false);
            setNotifOpen(v => {
              if (!v) dispatch(markEventsSeen());
              return !v;
            });
          }}
        >
          {notifOpen ? <IoNotifications size={19} /> : <IoNotificationsOutline size={19} />}
          {hasUnread && !notifOpen && <span className="badge-dot" />}
        </button>
      </div>

      {/* ── Notifications panel ── */}
      {notifOpen && (
        <div className="notif-panel">
          <div className="notif-title">Notificaciones</div>
          {events.length === 0 ? (
            <div className="notif-empty">
              <IoNotificationsOffOutline size={26} style={{ opacity: 0.5 }} />
              <div>Sin notificaciones</div>
            </div>
          ) : (
            <div className="notif-list">
              {events.map(ev => {
                const { Icon, color } = EVENT_STYLES[ev.type];
                return (
                  <div key={ev.id} className="notif-row">
                    <div className="notif-icon" style={{ background: `${color}22`, color }}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <div className="notif-msg">{ev.message}</div>
                      <div className="notif-time">{timeAgo(ev.createdAt)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Zone bubble ── */}
      {selectedZone && !selectedKid && (
        <div className="kid-bubble">
          <div className="kid-bubble-top">
            <span className="color-dot" style={{ background: selectedZone.color }} />
            <div className="kid-bubble-name" style={{ flex: 1 }}>
              {selectedZone.name}
            </div>
            <button className="bubble-close" onClick={closeBubble} title="Cerrar">
              <IoClose size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Kid bubble ── */}
      {selectedKid && (
        <div className="kid-bubble">
          <div className="kid-bubble-top">
            <span className="color-dot" style={{ background: selectedKid.color }} />
            <div style={{ flex: 1 }}>
              <div className="kid-bubble-name">
                {selectedKid.name}, {selectedKid.age} años
              </div>
              <div className="kid-bubble-time">
                {selectedKid.lastSeen != null
                  ? `Última ubicación: ${timeAgo(selectedKid.lastSeen).toLowerCase()}`
                  : 'Sin ubicación todavía'}
              </div>
            </div>
            <button className="bubble-close" onClick={closeBubble} title="Cerrar">
              <IoClose size={16} />
            </button>
          </div>
          <button
            className={`history-btn${historyKidId === selectedKid.id ? ' active' : ''}`}
            disabled={historyLoading}
            onClick={() => toggleHistory(selectedKid)}
          >
            {historyLoading ? (
              <span className="spinner" />
            ) : (
              <>
                <IoFootstepsOutline size={15} />
                {historyKidId === selectedKid.id ? 'Ocultar recorrido' : 'Ver recorrido de hoy'}
              </>
            )}
          </button>
        </div>
      )}

      {/* ── Sidebar ── */}
      {sidebarOpen && (
        <>
          <div className="backdrop" onClick={() => setSidebarOpen(false)} />
          <aside className="sidebar">
            <div className="sidebar-brand">
              <h2>KidSafe</h2>
              <p>Panel de padre — {user?.name}</p>
            </div>

            <div style={{ marginTop: 12, flex: 1 }}>
              <button
                className="menu-item"
                onClick={() => {
                  setSidebarOpen(false);
                  setKidsModalOpen(true);
                }}
              >
                <span className="menu-icon">
                  <IoPeopleOutline size={18} />
                </span>
                <span>
                  <div className="menu-label">Mis Niños</div>
                  <div className="menu-desc">Ver, editar y registrar</div>
                </span>
              </button>
              <button
                className="menu-item"
                onClick={() => {
                  setSidebarOpen(false);
                  setZonesModalOpen(true);
                }}
              >
                <span className="menu-icon">
                  <IoMapOutline size={18} />
                </span>
                <span>
                  <div className="menu-label">Mis Zonas</div>
                  <div className="menu-desc">Crea y gestiona zonas seguras</div>
                </span>
              </button>
            </div>

            <button className="menu-item danger" onClick={handleLogout}>
              <span className="menu-icon">
                <IoLogOutOutline size={18} color={BrandColors.dangerLight} />
              </span>
              <span className="menu-label">Cerrar sesión</span>
            </button>
          </aside>
        </>
      )}

      {kidsModalOpen && <KidsModal onClose={() => setKidsModalOpen(false)} />}
      {zonesModalOpen && <ZonesModal onClose={() => setZonesModalOpen(false)} />}

      <ToastStack />
    </div>
  );
}
