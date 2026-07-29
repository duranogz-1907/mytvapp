import { createContext, useContext, useEffect, useState } from "react";

export const ACCENT_COLORS = [
  { name: "Cyan",      value: "186 100% 50%", hex: "#00E5FF" },
  { name: "Purple",    value: "280 100% 50%", hex: "#AA00FF" },
  { name: "Green",     value: "166 100% 50%", hex: "#00FFC4" },
  { name: "Orange",    value: "26 100% 50%",  hex: "#FF6D00" },
  { name: "Pink",      value: "340 100% 63%", hex: "#FF4081" },
  { name: "Red",       value: "348 100% 55%", hex: "#FF1744" },
  { name: "Blue",      value: "218 100% 58%", hex: "#2979FF" },
  { name: "Gold",      value: "50 100% 50%",  hex: "#FFD600" },
  { name: "Lime",      value: "82 100% 50%",  hex: "#AEEA00" },
  { name: "Indigo",    value: "252 100% 67%", hex: "#651FFF" },
  { name: "Rose",      value: "330 100% 71%", hex: "#FF80AB" },
  { name: "Beyaz",     value: "0 0% 95%",     hex: "#F2F2F2" },
  { name: "Teal",      value: "174 100% 42%", hex: "#00BFA5" },
  { name: "Amber",     value: "36 100% 50%",  hex: "#FF8F00" },
  { name: "Sky",       value: "200 100% 60%", hex: "#29B6F6" },
  { name: "Violet",    value: "265 100% 60%", hex: "#7C4DFF" },
  { name: "Coral",     value: "14 100% 60%",  hex: "#FF5252" },
  { name: "Mint",      value: "155 100% 55%", hex: "#00E676" },
  { name: "Magenta",   value: "300 100% 55%", hex: "#E040FB" },
  { name: "Altın",     value: "43 100% 60%",  hex: "#FFC400" },
  { name: "Crimson",   value: "350 90% 50%",  hex: "#D50000" },
  { name: "Aqua",      value: "180 100% 45%", hex: "#00B8D4" },
];

export const BACKGROUND_THEMES = [
  { id: 1,  name: "Altın Dalga",      file: "tema1.jpg"  },
  { id: 2,  name: "Altın Işık",       file: "tema2.jpg"  },
  { id: 3,  name: "Siyah Doku",       file: "tema3.jpg"  },
  { id: 4,  name: "Altın Tül",        file: "tema4.jpg"  },
  { id: 5,  name: "Bokeh Dalga",      file: "tema5.jpg"  },
  { id: 6,  name: "Spiral Dalga",     file: "tema6.jpg"  },
  { id: 7,  name: "Sarı Akış",        file: "tema7.jpg"  },
  { id: 8,  name: "Altın Patlama",    file: "tema8.jpg"  },
  { id: 9,  name: "Yıldız Yağmuru",   file: "tema9.jpg"  },
  { id: 10, name: "Çift Şerit",       file: "tema10.jpg" },
  { id: 11, name: "Parlak Yay",       file: "tema11.jpg" },
  { id: 12, name: "Galaksi Yayı",     file: "tema12.jpg" },
  { id: 13, name: "Sonsuz Dalga",     file: "tema13.jpg" },
  { id: 14, name: "Işık Noktası",     file: "tema14.jpg" },
  { id: 15, name: "Altın Fırtına",    file: "tema15.jpg" },
  { id: 16, name: "Yıldız Çizgisi",   file: "tema16.jpg" },
];

interface ThemeContextType {
  accentColor: string;
  setAccentColor: (color: string) => void;
  overlayOpacity: number;
  setOverlayOpacity: (opacity: number) => void;
  backgroundThemeId: number;
  setBackgroundThemeId: (id: number) => void;
  backgroundImageUrl: string;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [accentColor, setAccentColor] = useState(() =>
    localStorage.getItem("mytvapp-accent") || ACCENT_COLORS[0].value
  );

  const [overlayOpacity, setOverlayOpacity] = useState(() =>
    parseFloat(localStorage.getItem("mytvapp-opacity") || "0.72")
  );

  const [backgroundThemeId, setBackgroundThemeId] = useState(() =>
    parseInt(localStorage.getItem("mytvapp-bg-theme") || "1", 10)
  );

  const activeTheme = BACKGROUND_THEMES.find((t) => t.id === backgroundThemeId) ?? BACKGROUND_THEMES[0];
  const backgroundImageUrl = `${import.meta.env.BASE_URL}images/${activeTheme.file}`;

  useEffect(() => {
    localStorage.setItem("mytvapp-accent", accentColor);
    document.documentElement.style.setProperty("--accent", accentColor);
  }, [accentColor]);

  useEffect(() => {
    localStorage.setItem("mytvapp-opacity", overlayOpacity.toString());
  }, [overlayOpacity]);

  useEffect(() => {
    localStorage.setItem("mytvapp-bg-theme", backgroundThemeId.toString());
  }, [backgroundThemeId]);

  return (
    <ThemeContext.Provider
      value={{
        accentColor, setAccentColor,
        overlayOpacity, setOverlayOpacity,
        backgroundThemeId, setBackgroundThemeId,
        backgroundImageUrl,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
