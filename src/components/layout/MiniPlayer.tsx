import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Square, Radio as RadioIcon, Mic } from "lucide-react";
import { usePlayer } from "@/hooks/use-player";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export function MiniPlayer() {
  const { currentStation, isPlaying, toggle, stop } = usePlayer();
  const isMobile = useIsMobile();

  return (
    <AnimatePresence>
      {currentStation && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className={cn(
            "fixed z-40 glass-panel shadow-2xl overflow-hidden",
            isMobile 
              ? "bottom-[72px] left-2 right-2 rounded-2xl" 
              : "bottom-6 right-8 w-96 rounded-2xl"
          )}
        >
          {/* Progress Indication (simulated) */}
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-white/10">
            <motion.div 
              className="h-full bg-accent"
              animate={isPlaying ? { width: ["0%", "100%"] } : {}}
              transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            />
          </div>

          <div className="p-3 flex items-center gap-3">
            {/* Thumbnail */}
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center shrink-0 overflow-hidden relative">
              {currentStation.image ? (
                <img src={currentStation.image} alt="Station" className="w-full h-full object-cover" />
              ) : (
                currentStation.type === "radio" ? <RadioIcon className="text-accent w-6 h-6" /> : <Mic className="text-accent w-6 h-6" />
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h4 className="text-white font-semibold text-sm truncate">{currentStation.title}</h4>
              <p className="text-white/60 text-xs truncate mt-0.5">{currentStation.host}</p>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-2 pr-1 shrink-0">
              <button 
                onClick={toggle}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button 
                onClick={stop}
                className="w-10 h-10 rounded-full hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
