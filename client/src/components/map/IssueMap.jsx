import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { STATUS_STYLES, DEFAULT_CENTER } from '../../utils/constants.js';

// Coloured dot markers (avoids the broken default-icon image paths under Vite)
const pin = (color) =>
  L.divIcon({
    className: '',
    html: `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
const ICONS = Object.fromEntries(Object.entries(STATUS_STYLES).map(([s, v]) => [s, pin(v.color)]));

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40] });
    else if (points.length === 1) map.setView(points[0], 15);
  }, [points, map]);
  return null;
}

// Shows many issues (or one) as markers with a popup linking to the detail page
export default function IssueMap({ issues = [], height = 420 }) {
  const points = useMemo(() => issues.map((i) => [i.latitude, i.longitude]), [issues]);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200" style={{ height }}>
      <MapContainer center={points[0] || DEFAULT_CENTER} zoom={12} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <FitBounds points={points} />
        {issues.map((i) => (
          <Marker key={i._id} position={[i.latitude, i.longitude]} icon={ICONS[i.status] || ICONS.Submitted}>
            <Popup>
              <p className="font-semibold">{i.title}</p>
              <p className="text-xs text-slate-500">{i.category} - {i.status}</p>
              <Link to={`/issues/${i._id}`} className="text-xs font-semibold text-brand-700">View details</Link>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}
function Recenter({ value }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16));
  }, [value, map]);
  return null;
}

// Click-to-pick map used in the report form (the pin can also be dragged)
export function LocationPicker({ value, onChange, height = 300 }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-300" style={{ height }}>
      <MapContainer center={value ? [value.lat, value.lng] : DEFAULT_CENTER} zoom={value ? 16 : 12} className="h-full w-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <ClickHandler onPick={onChange} />
        <Recenter value={value} />
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={ICONS.Submitted}
            draggable
            eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onChange({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }); } }}
          />
        )}
      </MapContainer>
    </div>
  );
}