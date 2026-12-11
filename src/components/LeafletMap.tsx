import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { CATEGORY_LABELS, VIJAYAWADA_CENTER } from '../data/mock';
import { isSampleIncident } from '../lib/api';
import type { IncidentRow, SeverityLevel } from '../types/civic';

interface LeafletMapProps {
  incidents?: IncidentRow[];
  center?: { lat: number; lng: number };
  zoom?: number;
  interactivePin?: { lat: number; lng: number } | null;
  selectedIncidentId?: string | null;
  onSelectLocation?: (coords: { lat: number; lng: number }) => void;
  onSelectIncident?: (incident: IncidentRow) => void;
  className?: string;
  showPopups?: boolean;
}

function getMarkerColor(severity: SeverityLevel): string {
  if (severity <= 2) return '#10B981';
  if (severity === 3) return '#F97316';
  return '#EF4444';
}

function createIncidentIcon(severity: SeverityLevel, isSelected: boolean): L.DivIcon {
  const color = getMarkerColor(severity);
  const baseSize = severity >= 4 ? 18 : severity === 3 ? 15 : 13;
  const size = isSelected ? baseSize + 8 : baseSize;
  const ring = isSelected ? '0 0 0 4px rgba(13,148,136,0.35), ' : '';

  return L.divIcon({
    className: 'civic-custom-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      border-radius:9999px;
      background:${color};
      border:2.5px solid #ffffff;
      box-shadow:${ring}0 3px 10px rgba(15,23,42,0.32);
      cursor:pointer;
      transition:all 150ms ease;
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const selectedPinIcon = L.divIcon({
  className: 'civic-selected-pin',
  html: `<div style="
    width:28px;
    height:28px;
    border-radius:9999px;
    background:#0D9488;
    border:3px solid #ffffff;
    box-shadow:0 6px 16px rgba(13,148,136,0.45);
    display:flex;
    align-items:center;
    justify-content:center;
  "><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function MapViewportSync({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();

  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
  }, [map, center.lat, center.lng]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [map]);

  return null;
}

function MapClickHandler({
  onSelectLocation,
}: {
  onSelectLocation?: (coords: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(e) {
      if (onSelectLocation) {
        onSelectLocation({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    },
  });
  return null;
}

export function LeafletMap({
  incidents = [],
  center = VIJAYAWADA_CENTER,
  zoom = 13,
  interactivePin = null,
  selectedIncidentId = null,
  onSelectLocation,
  onSelectIncident,
  className = 'h-full w-full',
  showPopups = true,
}: LeafletMapProps) {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={zoom}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapViewportSync center={center} />
        <MapClickHandler onSelectLocation={onSelectLocation} />

        {incidents.map((incident) => {
          const isSelected = incident.id === selectedIncidentId;
          const sevColor = getMarkerColor(incident.severity);
          const categoryLabel = CATEGORY_LABELS[incident.category] ?? incident.category;
          const sample = isSampleIncident(incident);

          return (
            <Marker
              key={incident.id}
              position={[incident.lat, incident.lng]}
              icon={createIncidentIcon(incident.severity, isSelected)}
              eventHandlers={{
                click: () => {
                  onSelectIncident?.(incident);
                },
              }}
            >
              {showPopups ? (
                <Popup className="civic-leaflet-popup">
                  <div className="bg-white p-3.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-civic-primaryDark">
                        {categoryLabel}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                        style={{ backgroundColor: sevColor }}
                      >
                        Severity {incident.severity}/5
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600">
                      <p>
                        <strong className="text-civic-navy">Department:</strong>{' '}
                        {incident.department}
                      </p>
                      <p>
                        <strong className="text-civic-navy">Complaint count:</strong>{' '}
                        {incident.complaint_count} report
                        {incident.complaint_count === 1 ? '' : 's'}
                      </p>
                      <p>
                        <strong className="text-civic-navy">Status:</strong> {incident.status}
                      </p>
                    </div>

                    {sample ? (
                      <p className="mt-2 inline-block rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                        Sample data
                      </p>
                    ) : null}
                  </div>
                </Popup>
              ) : null}
            </Marker>
          );
        })}

        {interactivePin ? (
          <Marker
            position={[interactivePin.lat, interactivePin.lng]}
            icon={selectedPinIcon}
          />
        ) : null}
      </MapContainer>
    </div>
  );
}
