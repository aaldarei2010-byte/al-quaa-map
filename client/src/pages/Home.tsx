import { useEffect, useState, useCallback } from "react";
import MapView from "@/components/MapView";
import Sidebar from "@/components/Sidebar";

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

export default function Home() {
  const [pois, setPois] = useState<POI[]>([]);
  const [activeFilters, setActiveFilters] = useState<Set<string>>(
    new Set(["stargazing", "town", "recreation", "services", "culture", "activities", "accommodation"])
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/data/al-quaa-poi.geojson")
      .then(res => res.json())
      .then(data => {
        setPois(data.features);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to load POI data:", err);
        setLoading(false);
      });
  }, []);

  const handleFilterChange = useCallback((category: string, checked: boolean) => {
    setActiveFilters(prev => {
      const newFilters = new Set(prev);
      if (checked) {
        newFilters.add(category);
      } else {
        newFilters.delete(category);
      }
      return newFilters;
    });
  }, []);

  const [selectedPOI, setSelectedPOI] = useState<POI | null>(null);

  const handlePOIClick = useCallback((poi: POI) => {
    setSelectedPOI(poi);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <Sidebar
        pois={pois}
        activeFilters={activeFilters}
        onFilterChange={handleFilterChange}
        onPOIClick={handlePOIClick}
      />
      <main className="flex-1">
        <MapView
          pois={pois}
          activeFilters={activeFilters}
          selectedPOI={selectedPOI}
          onMarkerClick={handlePOIClick}
        />
      </main>
    </div>
  );
}

