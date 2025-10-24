export const translations = {
  en: {
    title: "Al Qua'a Interactive Map",
    subtitle: "Explore stargazing, heritage sites, and desert adventures in Al Qua'a, Abu Dhabi",
    filterTitle: "Filter by Category",
    highlightsTitle: "Highlights",
    categories: {
      all: "All",
      stargazing: "Stargazing",
      town: "Town",
      recreation: "Recreation",
      services: "Services",
      culture: "Culture & Heritage",
      activities: "Activities",
      accommodation: "Accommodation"
    },
    moreInfo: "More info",
    copyright: "© Al Qua'a Interactive Map • Data: Local sources",
    attribution: "Map data © OpenStreetMap contributors"
  },
  ar: {
    title: "خريطة القوع التفاعلية",
    subtitle: "استكشف مراقبة النجوم والمواقع التراثية ومغامرات الصحراء في القوع، أبوظبي",
    filterTitle: "تصفية حسب الفئة",
    highlightsTitle: "أبرز المعالم",
    categories: {
      all: "الكل",
      stargazing: "مراقبة النجوم",
      town: "البلدة",
      recreation: "الترفيه",
      services: "الخدمات",
      culture: "الثقافة والتراث",
      activities: "الأنشطة",
      accommodation: "الإقامة"
    },
    moreInfo: "المزيد من المعلومات",
    copyright: "© خريطة القوع التفاعلية • البيانات: مصادر محلية",
    attribution: "بيانات الخريطة © مساهمو OpenStreetMap"
  }
};

export type Language = keyof typeof translations;

