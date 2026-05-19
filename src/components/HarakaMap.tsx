import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Crosshair,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { healthFacilities, responders, roadClosures } from "../data";
import {
  formatCoords,
  haversineKm,
  KENYA_COUNTY_PRESETS,
  navigationUrl,
  reverseGeocode,
  searchKenyaLocation,
  type LatLng,
} from "../lib/mapUtils";
import type { Incident, MapLayers, MapLocation, Responder, Severity } from "../types";

const KENYA_BOUNDS = L.latLngBounds([-4.9, 33.5], [5.2, 42.2]);
const DEFAULT_CENTER: L.LatLngTuple = [-0.6, 37.9];

export type HarakaMapMode = "citizen" | "responder" | "authority";

type HarakaMapProps = {
  mode: HarakaMapMode;
  incidentsList: Incident[];
  selectedIncident: Incident;
  responder?: Responder;
  className?: string;
  minHeight?: number;
  reportLocation?: MapLocation | null;
  onReportLocationChange?: (location: MapLocation) => void;
  onIncidentSelect?: (incidentId: string) => void;
};

const defaultLayers: Record<HarakaMapMode, MapLayers> = {
  citizen: { incidents: true, responders: true, routes: true, closures: false, facilities: false, userLocation: true },
  responder: { incidents: true, responders: true, routes: true, closures: true, facilities: false, userLocation: true },
  authority: { incidents: true, responders: true, routes: true, closures: true, facilities: true, userLocation: false },
};

function severityColor(severity: Severity) {
  return severity === "Critical" ? "#ef4444" : severity === "High" ? "#f59e0b" : "#38bdf8";
}

function incidentIcon(selected: boolean, color: string) {
  const size = selected ? 40 : 32;
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;border:2px solid ${selected ? "#fff" : "rgba(255,255,255,0.6)"};background:${color};color:#fff;font-weight:700;font-size:${selected ? 18 : 14}px;box-shadow:0 4px 14px rgba(0,0,0,0.4)">${selected ? "!" : "•"}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function incidentPopupHtml(incident: Incident, distanceKm?: number) {
  const nav = navigationUrl(incident.coordinates, incident.title);
  return `
    <div class="haraka-popup">
      <p class="haraka-popup-title">${incident.title}</p>
      <p class="haraka-popup-meta">${incident.county} · ${incident.severity} · ${incident.status}</p>
      <p class="haraka-popup-desc">${incident.description.slice(0, 120)}…</p>
      ${distanceKm != null ? `<p class="haraka-popup-meta">${distanceKm.toFixed(1)} km away</p>` : ""}
      <a href="${nav}" target="_blank" rel="noopener noreferrer" class="haraka-popup-link">Open navigation ↗</a>
    </div>
  `;
}

export function HarakaMap({
  mode,
  incidentsList,
  selectedIncident,
  responder,
  className = "",
  minHeight = 420,
  reportLocation,
  onReportLocationChange,
  onIncidentSelect,
}: HarakaMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const osmLayerRef = useRef<L.TileLayer | null>(null);
  const satelliteLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);

  const [layers, setLayers] = useState<MapLayers>(() => defaultLayers[mode]);
  const [basemap, setBasemap] = useState<"streets" | "satellite">("streets");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ lat: number; lng: number; label: string; county?: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [cursorCoords, setCursorCoords] = useState<LatLng | null>(null);
  const [reverseLabel, setReverseLabel] = useState<string | null>(null);

  const canPick = mode === "citizen" && !!onReportLocationChange;
  const activeResponder = responder ?? responders.find((r) => r.id === selectedIncident.assignedResponderId);

  const visibleIncidents = useMemo(() => {
    let list =
      mode === "citizen"
        ? [selectedIncident]
        : mode === "responder"
          ? incidentsList.filter((i) => i.assignedResponderId)
          : incidentsList;
    if (severityFilter !== "all") list = list.filter((i) => i.severity === severityFilter);
    return list;
  }, [mode, selectedIncident, severityFilter, incidentsList]);

  const distanceToIncident = useMemo(() => {
    if (!userLocation) return null;
    return haversineKm(userLocation, selectedIncident.coordinates);
  }, [userLocation, selectedIncident]);

  const flyTo = useCallback((lat: number, lng: number, zoom = 12) => {
    leafletRef.current?.flyTo([lat, lng], zoom, { duration: 0.8 });
  }, []);

  const fitOperationalView = useCallback(() => {
    const map = leafletRef.current;
    if (!map) return;

    const points: L.LatLngTuple[] = [];
    if (layers.incidents) {
      visibleIncidents.forEach((i) => points.push([i.coordinates.lat, i.coordinates.lng]));
    }
    if (layers.responders && activeResponder) {
      points.push([activeResponder.coordinates.lat, activeResponder.coordinates.lng]);
    }
    if (reportLocation) points.push([reportLocation.lat, reportLocation.lng]);
    if (userLocation && layers.userLocation) points.push([userLocation.lat, userLocation.lng]);

    if (points.length >= 2) {
      map.fitBounds(L.latLngBounds(points).pad(0.35), { animate: true });
    } else if (points.length === 1) {
      map.flyTo(points[0], 12);
    } else {
      map.flyTo(DEFAULT_CENTER, mode === "authority" ? 6 : 7);
    }
  }, [visibleIncidents, activeResponder, reportLocation, userLocation, layers, mode]);

  const setPickMarker = useCallback(
    async (lat: number, lng: number, label?: string) => {
      const map = leafletRef.current;
      if (!map || !onReportLocationChange) return;

      if (pickMarkerRef.current) pickMarkerRef.current.remove();

      const resolvedLabel = label ?? (await reverseGeocode({ lat, lng }));
      setReverseLabel(resolvedLabel);

      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: "",
          html: '<div style="width:22px;height:22px;border-radius:50%;background:#dc2626;border:3px solid #fff;box-shadow:0 0 0 6px rgba(220,38,38,0.35)"></div>',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        }),
        draggable: true,
      })
        .bindTooltip("Drag to adjust report location", { permanent: false })
        .addTo(map);

      marker.on("dragend", async () => {
        const pos = marker.getLatLng();
        const lbl = await reverseGeocode({ lat: pos.lat, lng: pos.lng });
        setReverseLabel(lbl);
        onReportLocationChange({ lat: pos.lat, lng: pos.lng, label: lbl });
      });

      pickMarkerRef.current = marker;
      onReportLocationChange({ lat, lng, label: resolvedLabel });
      flyTo(lat, lng, 14);
    },
    [flyTo, onReportLocationChange],
  );

  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation not supported");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        setLocating(false);
        flyTo(loc.lat, loc.lng, 14);
        if (canPick) void setPickMarker(loc.lat, loc.lng);
      },
      () => {
        setGeoError("Could not get GPS — check permissions");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }, [canPick, flyTo, setPickMarker]);

  useEffect(() => {
    setLayers(defaultLayers[mode]);
    setSeverityFilter("all");
  }, [mode]);

  useEffect(() => {
    if (!mapRef.current || leafletRef.current) return;

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
      maxBounds: KENYA_BOUNDS.pad(0.2),
      maxBoundsViscosity: 0.85,
    }).setView(DEFAULT_CENTER, mode === "authority" ? 6 : 8);

    const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      minZoom: 5,
      attribution: "&copy; OpenStreetMap",
    });
    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      { maxZoom: 18, minZoom: 5, attribution: "&copy; Esri" },
    );

    osm.addTo(map);
    osmLayerRef.current = osm;
    satelliteLayerRef.current = satellite;

    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);

    map.on("mousemove", (e) => setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng }));

    leafletRef.current = map;

    return () => {
      map.remove();
      leafletRef.current = null;
      markersRef.current = null;
      pickMarkerRef.current = null;
      userMarkerRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const map = leafletRef.current;
    if (!map) return;
    const onClick = (e: L.LeafletMouseEvent) => {
      if (canPick) void setPickMarker(e.latlng.lat, e.latlng.lng);
    };
    map.on("click", onClick);
    return () => map.off("click", onClick);
  }, [canPick, setPickMarker]);

  useEffect(() => {
    const map = leafletRef.current;
    const osm = osmLayerRef.current;
    const sat = satelliteLayerRef.current;
    if (!map || !osm || !sat) return;
    if (basemap === "streets") {
      if (!map.hasLayer(osm)) osm.addTo(map);
      if (map.hasLayer(sat)) map.removeLayer(sat);
    } else {
      if (!map.hasLayer(sat)) sat.addTo(map);
      if (map.hasLayer(osm)) map.removeLayer(osm);
    }
  }, [basemap]);

  useEffect(() => {
    const map = leafletRef.current;
    const group = markersRef.current;
    if (!map || !group) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    group.clearLayers();

    L.rectangle(
      [
        [-4.9, 33.5],
        [5.2, 42.2],
      ],
      { color: "#3b82f6", weight: 1, fillOpacity: 0.03, dashArray: "4 5" },
    ).addTo(group);

    if (layers.closures && (mode === "authority" || mode === "responder")) {
      roadClosures.forEach((road) => {
        L.circleMarker([road.coordinates.lat, road.coordinates.lng], {
          radius: road.status === "Impassable" ? 9 : 7,
          color: "#fb923c",
          fillColor: "#f97316",
          fillOpacity: 0.55,
          weight: 2,
        })
          .bindPopup(`<div class="haraka-popup"><p class="haraka-popup-title">${road.roadName}</p><p class="haraka-popup-meta">${road.affectedArea} · ${road.status}</p></div>`)
          .addTo(group);
      });
    }

    if (layers.facilities && mode === "authority") {
      healthFacilities.forEach((facility) => {
        L.circleMarker([facility.coordinates.lat, facility.coordinates.lng], {
          radius: 7,
          color: facility.status === "Flooded" ? "#fca5a5" : "#7dd3fc",
          fillColor: facility.status === "Flooded" ? "#ef4444" : "#0ea5e9",
          fillOpacity: 0.5,
          weight: 2,
        })
          .bindPopup(`<div class="haraka-popup"><p class="haraka-popup-title">${facility.name}</p><p class="haraka-popup-meta">${facility.county} · ${facility.status}</p></div>`)
          .addTo(group);
      });
    }

    if (layers.incidents) {
      visibleIncidents.forEach((incident) => {
        const isSelected = incident.id === selectedIncident.id;
        const dist = userLocation ? haversineKm(userLocation, incident.coordinates) : undefined;

        const marker = L.marker([incident.coordinates.lat, incident.coordinates.lng], {
          icon: incidentIcon(isSelected, severityColor(incident.severity)),
        })
          .bindPopup(incidentPopupHtml(incident, dist), { maxWidth: 280 })
          .addTo(group);

        marker.on("click", () => onIncidentSelect?.(incident.id));
      });
    }

    if (layers.routes && activeResponder && layers.incidents) {
      const incidentLatLng: L.LatLngTuple = [selectedIncident.coordinates.lat, selectedIncident.coordinates.lng];
      const responderLatLng: L.LatLngTuple = [activeResponder.coordinates.lat, activeResponder.coordinates.lng];
      const routeMidpoint: L.LatLngTuple = [
        (selectedIncident.coordinates.lat + activeResponder.coordinates.lat) / 2 + 0.1,
        (selectedIncident.coordinates.lng + activeResponder.coordinates.lng) / 2 - 0.06,
      ];

      L.polyline([responderLatLng, routeMidpoint, incidentLatLng], {
        color: mode === "authority" ? "#22c55e" : "#3b82f6",
        weight: 4,
        opacity: 0.9,
        dashArray: "10 8",
        lineCap: "round",
      }).addTo(group);
    }

    if (layers.responders && activeResponder) {
      L.marker([activeResponder.coordinates.lat, activeResponder.coordinates.lng], {
        icon: L.divIcon({
          className: "",
          html: '<div style="display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;border:2px solid #bfdbfe;background:#2563eb;font-size:18px;box-shadow:0 4px 14px rgba(0,0,0,0.45)">🚑</div>',
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        }),
      })
        .bindPopup(
          `<div class="haraka-popup"><p class="haraka-popup-title">${activeResponder.name}</p><p class="haraka-popup-meta">${activeResponder.agency} · ${activeResponder.etaMinutes} min ETA</p><p class="haraka-popup-desc">${activeResponder.capability}</p></div>`,
        )
        .addTo(group);

      if (mode === "responder") {
        responders
          .filter((r) => r.id !== activeResponder.id && visibleIncidents.some((i) => i.assignedResponderId === r.id))
          .forEach((r) => {
            L.marker([r.coordinates.lat, r.coordinates.lng], {
              icon: L.divIcon({
                className: "",
                html: '<div style="width:28px;height:28px;border-radius:9999px;background:#475569;border:1px solid rgba(255,255,255,0.4);display:flex;align-items:center;justify-content:center;font-size:14px">🚑</div>',
                iconSize: [28, 28],
                iconAnchor: [14, 14],
              }),
            })
              .bindTooltip(r.name)
              .addTo(group);
          });
      }
    }

    if (layers.userLocation && userLocation) {
      if (userMarkerRef.current) userMarkerRef.current.remove();
      userMarkerRef.current = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 10,
        color: "#60a5fa",
        fillColor: "#3b82f6",
        fillOpacity: 0.35,
        weight: 3,
      })
        .bindTooltip("Your location")
        .addTo(map);
    }

    const points: L.LatLngTuple[] = [];
    if (layers.incidents) visibleIncidents.forEach((i) => points.push([i.coordinates.lat, i.coordinates.lng]));
    if (layers.responders && activeResponder) points.push([activeResponder.coordinates.lat, activeResponder.coordinates.lng]);
    if (reportLocation) points.push([reportLocation.lat, reportLocation.lng]);
    if (userLocation && layers.userLocation) points.push([userLocation.lat, userLocation.lng]);
    if (points.length >= 2) map.fitBounds(L.latLngBounds(points).pad(0.35), { animate: true });
    else if (points.length === 1) map.flyTo(points[0], 12);
  }, [layers, visibleIncidents, selectedIncident, activeResponder, mode, userLocation, reportLocation]);

  useEffect(() => {
    if (reportLocation && canPick && leafletRef.current && !pickMarkerRef.current) {
      void setPickMarker(reportLocation.lat, reportLocation.lng, reportLocation.label);
    }
  }, [reportLocation, canPick, setPickMarker]);

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      if (searchQuery.trim().length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      const results = await searchKenyaLocation(searchQuery);
      setSearchResults(results);
      setSearching(false);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const toggleLayer = (key: keyof MapLayers) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen();
      setFullscreen(true);
    } else {
      void document.exitFullscreen();
      setFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col overflow-hidden rounded-lg border border-white/10 bg-[#0a1628] ${className} ${fullscreen ? "z-50" : ""}`}
      style={{ minHeight, height: minHeight }}
    >
      <div className="relative z-20 flex flex-col gap-2 border-b border-white/10 bg-[#0f2744]/95 p-2 backdrop-blur sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searching ? "Searching Kenya…" : "Search county, landmark, road…"}
            className="w-full rounded-lg border border-white/10 bg-black/40 py-2 pl-9 pr-8 text-sm text-white placeholder:text-zinc-500 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/40"
          />
          {searchQuery && (
            <button type="button" onClick={() => { setSearchQuery(""); setSearchResults([]); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          )}
          {searchResults.length > 0 && (
            <ul className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-auto rounded-lg border border-white/10 bg-[#0f2744] shadow-xl">
              {searchResults.map((r) => (
                <li key={`${r.lat}-${r.lng}-${r.label}`}>
                  <button
                    type="button"
                    className="w-full px-3 py-2 text-left text-sm text-zinc-200 hover:bg-white/10"
                    onClick={() => {
                      setSearchQuery(r.label);
                      setSearchResults([]);
                      if (canPick) void setPickMarker(r.lat, r.lng, r.label);
                      else flyTo(r.lat, r.lng, 13);
                    }}
                  >
                    <span className="block font-medium text-white">{r.label}</span>
                    {r.county && <span className="text-xs text-zinc-500">{r.county}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={locateUser} disabled={locating} className="map-btn" title="Use my GPS location">
            <LocateFixed className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`} />
            <span className="hidden sm:inline">GPS</span>
          </button>
          <button type="button" onClick={fitOperationalView} className="map-btn" title="Fit all markers">
            <Crosshair className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => flyTo(DEFAULT_CENTER[0], DEFAULT_CENTER[1], 6)} className="map-btn" title="Reset Kenya view">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setShowLayers((s) => !s)} className={`map-btn ${showLayers ? "map-btn-active" : ""}`}>
            <Layers className="h-4 w-4" />
          </button>
          <button type="button" onClick={toggleFullscreen} className="map-btn">
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          {mode === "responder" && (
            <a
              href={navigationUrl(selectedIncident.coordinates, selectedIncident.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="map-btn map-btn-primary"
            >
              <Navigation className="h-4 w-4" />
              <span className="hidden sm:inline">Navigate</span>
            </a>
          )}
        </div>
      </div>

      {geoError && <p className="relative z-20 bg-amber-500/20 px-3 py-1 text-xs text-amber-100">{geoError}</p>}

      <div className="relative min-h-0 flex-1">
        <div ref={mapRef} className="absolute inset-0 z-0 haraka-leaflet" />

        {showLayers && (
          <div className="absolute right-2 top-2 z-20 w-52 rounded-lg border border-white/10 bg-[#0f2744]/95 p-3 text-sm shadow-xl backdrop-blur">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Layers</p>
            {(
              [
                ["incidents", "Incidents"],
                ["responders", "Responders"],
                ["routes", "Relay routes"],
                ["closures", "Road closures"],
                ["facilities", "Health facilities"],
                ["userLocation", "My GPS position"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="mb-1.5 flex cursor-pointer items-center gap-2 text-zinc-200">
                <input type="checkbox" checked={layers[key]} onChange={() => toggleLayer(key)} className="rounded border-white/20" />
                {label}
              </label>
            ))}
            <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">Basemap</p>
            <select
              value={basemap}
              onChange={(e) => setBasemap(e.target.value as "streets" | "satellite")}
              className="w-full rounded border border-white/10 bg-black/40 px-2 py-1 text-xs text-white"
            >
              <option value="streets">Streets (OSM)</option>
              <option value="satellite">Satellite (Esri)</option>
            </select>
            {mode === "authority" && (
              <>
                <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">Severity</p>
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value as Severity | "all")}
                  className="w-full rounded border border-white/10 bg-black/40 px-2 py-1 text-xs text-white"
                >
                  <option value="all">All severities</option>
                  <option value="Critical">Critical only</option>
                  <option value="High">High only</option>
                  <option value="Medium">Medium only</option>
                </select>
              </>
            )}
          </div>
        )}

        <div className="absolute bottom-14 left-2 z-20 max-w-[200px] rounded-lg border border-white/10 bg-[#0f2744]/90 p-2 text-[10px] backdrop-blur">
          <p className="font-semibold uppercase tracking-wider text-zinc-400">Legend</p>
          <div className="mt-1 space-y-0.5 text-zinc-300">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Critical</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> High</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Medium</span>
            {layers.responders && <span className="flex items-center gap-1.5">🚑 Responder</span>}
            {layers.closures && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Closure</span>}
          </div>
        </div>

        <div className="absolute bottom-2 left-2 right-2 z-20 flex flex-wrap items-end justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap gap-1">
            {KENYA_COUNTY_PRESETS.slice(0, 5).map((c) => (
              <button key={c.name} type="button" onClick={() => flyTo(c.lat, c.lng, c.zoom)} className="rounded bg-black/50 px-2 py-0.5 text-[10px] text-zinc-300 hover:bg-black/70 hover:text-white">
                {c.name}
              </button>
            ))}
          </div>
          <div className="rounded bg-black/60 px-2 py-1 font-mono text-[10px] text-zinc-300">
            {cursorCoords ? formatCoords(cursorCoords, 3) : "—"}
            {distanceToIncident != null && mode !== "authority" && (
              <span className="ml-2 text-blue-300">{distanceToIncident.toFixed(1)} km to incident</span>
            )}
          </div>
        </div>

        {canPick && (
          <div className="absolute left-2 top-2 z-10 max-w-xs rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-xs text-red-100 backdrop-blur">
            <MapPin className="mb-1 inline h-3.5 w-3.5" /> Tap map or search to set SOS location. Drag pin to refine.
            {reverseLabel && <p className="mt-1 text-white">{reverseLabel}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
