import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Define clean, accurate dictionaries for your app
const resources = {
  en: {
    translation: {
      brand: "SBDN Network",
      portal: "Portal",
      dashboard: "Control Center",
      logout: "Logout Session",
      inventory: "Blood Bank Inventory",
      broadcast: "Broadcast Emergency",
      tracker: "Active Tracker",
      transfers: "Blood Exchange"
    }
  },
  am: {
    translation: {
      brand: "የደም ልገሳ አውታር",
      portal: "ፖርታል",
      dashboard: "መቆጣጠሪያ ማዕከል",
      logout: "ውጣ",
      inventory: "የደም ባንክ እቃዎች",
      broadcast: "አടിയቋ አደጋ ማሳወቂያ",
      tracker: "የክትትል ማዕከል",
      transfers: "የደም ልውውጥ"
    }
  },
  om: {
    translation: {
      brand: "Marii Dhiigaa",
      portal: "Poortali",
      dashboard: "Giddugala To'annoo",
      logout: "Ba'i",
      inventory: "Kuusaa Baankii Dhiigaa",
      broadcast: "Labsii Ariifachiisaa",
      tracker: "Hordoffii",
      transfers: "Jijjiirraa Dhiigaa"
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorage.getItem('app_lang') || 'en', // Remembers user choice
    fallbackLng: 'en',
    interpolation: { escapeValue: false }
  });

export default i18n;