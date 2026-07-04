import { BrandColors } from './theme';

// Same dark style as the mobile app
export const DARK_MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: BrandColors.mapGeometry }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: BrandColors.mapLabel }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: BrandColors.mapLabelStroke }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: BrandColors.mapAdmin }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: BrandColors.mapRoad }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: BrandColors.mapRoadStroke }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: BrandColors.mapHighway }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: BrandColors.mapWater }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: BrandColors.mapWaterLabel }] },
];

export const DEFAULT_CENTER = { lat: -17.7833, lng: -63.1821 };
export const DEFAULT_ZOOM = 14;

export const MAP_OPTIONS: google.maps.MapOptions = {
  styles: DARK_MAP_STYLE,
  disableDefaultUI: true,
  zoomControl: true,
  clickableIcons: false,
};

export const toLatLng = (c: { latitude: number; longitude: number }) => ({
  lat: c.latitude,
  lng: c.longitude,
});
