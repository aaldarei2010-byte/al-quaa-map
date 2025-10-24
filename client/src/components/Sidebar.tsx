import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Globe } from "lucide-react";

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

interface SidebarProps {
  pois: POI[];
  activeFilters: Set<string>;
  onFilterChange: (category: string, checked: boolean) => void;
  onPOIClick: (poi: POI) => void;
}

const categories = ["stargazing", "town", "recreation", "services", "culture", "activities", "accommodation"];

export default function Sidebar({ pois, activeFilters, onFilterChange, onPOIClick }: SidebarProps) {
  const { language, setLanguage, t } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "ar" : "en");
  };

  const filteredPOIs = pois.filter(poi => activeFilters.has(poi.properties.category));

  return (
    <aside className="w-full lg:w-80 bg-background border-r border-border p-4 overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">{t.title}</h1>
        <Button
          variant="outline"
          size="icon"
          onClick={toggleLanguage}
          aria-label={language === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
        >
          <Globe className="h-5 w-5" />
        </Button>
      </div>

      <p className="text-sm text-muted-foreground mb-6">{t.subtitle}</p>

      <div className="mb-6">
        <h2 className="text-sm font-semibold mb-3">{t.filterTitle}</h2>
        <div className="space-y-2">
          {categories.map(category => (
            <div key={category} className="flex items-center gap-2">
              <Checkbox
                id={`filter-${category}`}
                checked={activeFilters.has(category)}
                onCheckedChange={(checked) => onFilterChange(category, checked as boolean)}
              />
              <label
                htmlFor={`filter-${category}`}
                className="text-sm cursor-pointer select-none"
              >
                {t.categories[category as keyof typeof t.categories]}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold mb-3">{t.highlightsTitle}</h2>
        <ul className="space-y-2">
          {filteredPOIs.map(poi => (
            <li key={poi.id}>
              <Button
                variant="outline"
                className="w-full justify-start text-left h-auto py-3 px-3"
                onClick={() => onPOIClick(poi)}
              >
                <span className="line-clamp-2">
                  {language === "ar" ? poi.properties.name_ar : poi.properties.name_en}
                </span>
              </Button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 pt-6 border-t border-border text-xs text-muted-foreground">
        <p className="mb-1">{t.copyright}</p>
        <p>
          {t.attribution}{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            © OpenStreetMap
          </a>
        </p>
      </div>
    </aside>
  );
}

