import { Link, useLocation } from "wouter";
import { Home, Radio, Film, Tv, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Ana Sayfa", icon: Home,  path: "/home" },
  { label: "Canlı",    icon: Radio, path: "/live-tv" },
  { label: "Filmler",  icon: Film,  path: "/movies" },
  { label: "Diziler",  icon: Tv,    path: "/shows" },
  { label: "Profil",   icon: User,  path: "/profile" },
];

export function BottomNav() {
  const [location] = useLocation();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 glass-panel-heavy border-x-0 border-b-0 pb-safe">
      <div className="flex items-center justify-around h-16 px-2">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.path;
          return (
            <Link key={item.path} href={item.path} className="flex-1">
              <div className="flex flex-col items-center justify-center h-full space-y-1">
                <item.icon
                  className={cn(
                    "w-5 h-5 transition-all duration-300",
                    isActive ? "text-accent scale-110" : "text-white/50"
                  )}
                />
                <span className={cn(
                  "text-[10px] transition-all duration-300",
                  isActive ? "text-accent font-semibold" : "text-white/50 font-medium"
                )}>
                  {item.label}
                </span>
                {isActive && (
                  <div className="absolute top-0 w-8 h-0.5 bg-accent rounded-b-full shadow-[0_0_8px_hsl(var(--accent))]" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
