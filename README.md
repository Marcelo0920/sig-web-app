# KidSafe Web — Panel de Padres

Panel web en React (Vite + TypeScript) para padres. Mismo tema y funcionalidad
que la app móvil: login (solo padres), mapa en vivo con Google Maps, CRUD de
niños y zonas, recorrido diario y notificaciones en tiempo real vía Socket.IO
(toasts en la app — sin push web).

## Desarrollo

```bash
cp .env.example .env   # completar VITE_API_URL y VITE_GOOGLE_MAPS_KEY
npm install
npm run dev
```

## Variables de entorno

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL del backend (https://sig-server-api.onrender.com) |
| `VITE_GOOGLE_MAPS_KEY` | API key con **Maps JavaScript API** habilitada |

> La key de Android no sirve tal cual si está restringida a apps Android:
> en Google Cloud Console habilitar *Maps JavaScript API* y permitir el
> dominio del sitio (o crear una key de navegador aparte).

## Deploy en Render (Static Site)

- **Root Directory**: `frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment**: agregar `VITE_API_URL` y `VITE_GOOGLE_MAPS_KEY`
- **Redirects/Rewrites**: agregar regla `/*` → `/index.html` (Rewrite) para
  que las rutas del SPA funcionen al recargar.

## Estructura

```
src/
  constants/   tema y estilo de mapa (espejo de la app móvil)
  services/    http (fetch + JWT), socket.io, sesión en localStorage
  store/       Redux Toolkit: auth, kids, zones, events (reset total al logout)
  pages/       Login, Register, Dashboard (mapa), Kids, Zones, ZoneEditor
  components/  ToastStack (notificaciones en pantalla)
```
