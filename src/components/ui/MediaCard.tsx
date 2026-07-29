import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface MediaCardProps {
  title: string;
  subtitle?: string;
  imageUrl: string;
  isLive?: boolean;
  progress?: number;
  className?: string;
  aspectRatio?: "video" | "poster" | "square";
  onClick?: () => void;
}

export function MediaCard({ 
  title, 
  subtitle, 
  imageUrl, 
  isLive, 
  progress, 
  className,
  aspectRatio = "poster",
  onClick
}: MediaCardProps) {
  
  const aspectClass = {
    "video": "aspect-video",
    "poster": "aspect-[2/3]",
    "square": "aspect-square"
  }[aspectRatio];

  return (
    <motion.div
      whileHover={{ scale: 1.05, y: -5 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "group relative rounded-2xl overflow-hidden cursor-pointer",
        "border border-white/10 hover:border-accent/50 transition-colors duration-300",
        "shadow-lg hover:shadow-[0_0_25px_hsl(var(--accent)/0.3)]",
        className
      )}
      onClick={onClick}
    >
      <div className={cn("w-full relative bg-secondary", aspectClass)}>
        <img 
          src={imageUrl} 
          alt={title} 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Play Button Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-14 h-14 rounded-full bg-accent/20 backdrop-blur-md flex items-center justify-center border border-accent/50 text-accent">
            <Play className="w-6 h-6 ml-1" fill="currentColor" />
          </div>
        </div>

        {/* Live Badge */}
        {isLive && (
          <div className="absolute top-3 right-3 px-2 py-1 rounded-md bg-red-500/90 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </div>
        )}

        {/* Content */}
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h3 className="text-white font-semibold text-sm md:text-base leading-tight line-clamp-1">{title}</h3>
          {subtitle && (
            <p className="text-white/60 text-xs mt-1 line-clamp-1">{subtitle}</p>
          )}
          
          {/* Progress Bar */}
          {progress !== undefined && (
            <div className="w-full h-1 bg-white/20 rounded-full mt-3 overflow-hidden">
              <div 
                className="h-full bg-accent rounded-full" 
                style={{ width: `${progress}%` }} 
              />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
