import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  Search,
  Home,
  Tv,
  Film,
  Bookmark,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Canlı TV",   icon: Radio,    path: "/live-tv" },
  { label: "Ara",        icon: Search,   path: "/search" },
  { label: "Ana Sayfa",  icon: Home,     path: "/home" },
  { label: "Diziler",    icon: Tv,       path: "/shows" },
  { label: "Filmler",    icon: Film,     path: "/movies" },
  { label: "Listem",     icon: Bookmark, path: "/my-list" },
];

export function Sidebar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [location] = useLocation();

  return (
    <motion.aside
      initial={{ width: 92 }}
      animate={{ width: isExpanded ? 280 : 92 }}
      transition={{ duration: 0.4, ease: [0.25, 1, 0.5, 1] }}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      onFocusCapture={() => setIsExpanded(true)}
      onBlurCapture={() => setIsExpanded(false)}
      className="fixed top-0 left-0 bottom-0 z-50 glass-panel border-y-0 border-l-0 flex flex-col pt-6 pb-6 overflow-hidden"
    >
      {/* Profile Section */}
      <Link href="/profile" className="px-6 block">
        <motion.div
          className="flex items-center gap-4 p-2 rounded-2xl hover:bg-white/5 cursor-pointer transition-colors"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent/40 to-black/20 border border-white/10 flex items-center justify-center shrink-0">
            <span className="text-white font-bold text-lg">K</span>
          </div>
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="flex-1 whitespace-nowrap overflow-hidden"
              >
                <div className="text-white font-semibold text-sm">Kullanıcı</div>
                <div className="text-white/50 text-xs">Profil Değiştir</div>
              </motion.div>
            )}
          </AnimatePresence>
          {isExpanded && <ChevronRight className="w-4 h-4 text-accent shrink-0" />}
        </motion.div>
      </Link>

      <div className="mt-8 flex-1 px-4 space-y-2 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.path;
          return (
            <Link key={item.path} href={item.path} className="block">
              <div
                className={cn(
                  "relative flex items-center h-14 rounded-xl cursor-pointer group transition-all duration-300",
                  isActive ? "bg-accent/10" : "hover:bg-white/5"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-indicator"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-accent rounded-r-full shadow-[0_0_15px_hsl(var(--accent))]"
                  />
                )}

                <div className="w-[60px] h-full flex items-center justify-center shrink-0">
                  <item.icon
                    className={cn(
                      "w-6 h-6 transition-all duration-300",
                      isActive ? "text-accent scale-110" : "text-white/60 group-hover:text-white"
                    )}
                  />
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.span
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className={cn(
                        "whitespace-nowrap font-medium text-sm",
                        isActive ? "text-white text-glow" : "text-white/60 group-hover:text-white"
                      )}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Footer */}
      <div className="px-4 space-y-2 mt-auto pt-4">
        <Link href="/settings" className="block">
          <div className={cn(
            "relative flex items-center h-14 rounded-xl cursor-pointer group transition-all duration-300",
            location === "/settings" ? "bg-accent/10" : "hover:bg-white/5"
          )}>
            <div className="w-[60px] h-full flex items-center justify-center shrink-0">
              <Settings className={cn("w-6 h-6", location === "/settings" ? "text-accent" : "text-white/60 group-hover:text-white")} />
            </div>
            <AnimatePresence>
              {isExpanded && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className={cn("whitespace-nowrap font-medium text-sm", location === "/settings" ? "text-white" : "text-white/60")}
                >
                  Ayarlar
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </Link>
        <div className="relative flex items-center h-14 rounded-xl cursor-pointer group hover:bg-white/5 transition-all duration-300">
          <div className="w-[60px] h-full flex items-center justify-center shrink-0">
            <LogOut className="w-6 h-6 text-white/60 group-hover:text-white" />
          </div>
          <AnimatePresence>
            {isExpanded && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="whitespace-nowrap font-medium text-sm text-white/60 group-hover:text-white"
              >
                Çıkış Yap
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.aside>
  );
}
