import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useLanguage } from "@/contexts/LanguageContext";

interface POI {
  id: number;
  geometry: {
    type: string;
    coordinates: [number, number];
  };
  properties: {
    name_en: string;
    name_ar: string;
    category: string;
    description_en: string;
    description_ar: string;
    links: string[];
  };
}

interface MapViewProps {
  pois: POI[];
  activeFilters: Set<string>;
  selectedPOI: POI | null;
  onMarkerClick: (poi: POI) => void;
}

const categoryColors: Record<string, string> = {
  stargazing: "#10b981",
  town: "#f59e0b",
  recreation: "#3b82f6",
  services: "#8b5cf6",
  culture: "#ec4899",
  activities: "#ef4444",
  accommodation: "#14b8a6"
};

export default function MapView({ pois, activeFilters, selectedPOI, onMarkerClick }: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<Map<number, maplibregl.Marker>>(new Map());
  const { language } = useLanguage();
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: [55.10, 23.50],
      zoom: 8.5,
      attributionControl: {}
    });

    map.current.addControl(new maplibregl.NavigationControl(), "top-right");

    map.current.once("load", () => {
      setMapLoaded(true);
    });

    return () => {
      markers.current.forEach(marker => marker.remove());
      markers.current.clear();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Add/update markers
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Remove all existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current.clear();

    // Add markers for filtered POIs
    pois.forEach(poi => {
      if (!activeFilters.has(poi.properties.category)) return;

      const el = document.createElement("button");
      el.className = "map-marker";
      el.type = "button";
      el.style.width = "24px";
      el.style.height = "24px";
      el.style.borderRadius = "50%";
      el.style.border = "3px solid #fff";
      el.style.boxShadow = "0 2px 8px rgba(0,0,0,0.3)";
      el.style.cursor = "pointer";
      el.style.backgroundColor = categoryColors[poi.properties.category] || "#6b7280";
      el.setAttribute("aria-label", language === "ar" ? poi.properties.name_ar : poi.properties.name_en);

      const popupContent = `
        <div style="min-width: 200px;">
          <strong style="font-size: 1.1em; display: block; margin-bottom: 8px;">
            ${language === "ar" ? poi.properties.name_ar : poi.properties.name_en}
          </strong>
          <p style="margin: 8px 0; line-height: 1.5;">
            ${language === "ar" ? poi.properties.description_ar : poi.properties.description_en}
          </p>
          ${poi.properties.links.length > 0 ? `
            <a href="${poi.properties.links[0]}" target="_blank" rel="noopener" 
               style="color: #2563eb; text-decoration: underline;">
              ${language === "ar" ? "المزيد من المعلومات" : "More info"}
            </a>
          ` : ""}
        </div>
      `;

      const popup = new maplibregl.Popup({ offset: 15 })
        .setHTML(popupContent);

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(poi.geometry.coordinates)
        .setPopup(popup)
        .addTo(map.current!);

      el.addEventListener("click", () => {
        onMarkerClick(poi);
      });

      markers.current.set(poi.id, marker);
    });
  }, [pois, activeFilters, mapLoaded, language, onMarkerClick]);

  // Fly to selected POI and open its popup
  useEffect(() => {
    if (!map.current || !mapLoaded || !selectedPOI) return;

    const marker = markers.current.get(selectedPOI.id);
    if (!marker) return;

    map.current.flyTo({
      center: selectedPOI.geometry.coordinates,
      zoom: Math.max(map.current.getZoom(), 12),
      duration: 1000,
    });

    // Close any open popups first, then open the selected one
    markers.current.forEach(m => m.getPopup()?.remove());
    marker.togglePopup();
  }, [selectedPOI, mapLoaded]);

  return (
    <div
      ref={mapContainer}
      className="w-full h-full min-h-[60vh]"
      role="region"
      aria-label={language === "ar" ? "خريطة القوع" : "Map of Al Qua'a"}
    />
  );
}

