import { createContext, useContext, useState } from "react";

export interface RadioStation {
  id: string;
  title: string;
  host: string;
  isLive: boolean;
  image: string;
  type: "radio" | "podcast";
}

interface PlayerContextType {
  currentStation: RadioStation | null;
  isPlaying: boolean;
  play: (station: RadioStation) => void;
  toggle: () => void;
  stop: () => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const play = (station: RadioStation) => {
    setCurrentStation(station);
    setIsPlaying(true);
  };

  const toggle = () => {
    if (currentStation) setIsPlaying(!isPlaying);
  };

  const stop = () => {
    setCurrentStation(null);
    setIsPlaying(false);
  };

  return (
    <PlayerContext.Provider value={{ currentStation, isPlaying, play, toggle, stop }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer must be used within PlayerProvider");
  return context;
}
