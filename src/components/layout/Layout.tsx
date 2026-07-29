import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { MiniPlayer } from "./MiniPlayer";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile();
  const { overlayOpacity, backgroundImageUrl } = useTheme();

  return (
    <div className="relative min-h-screen bg-black overflow-hidden flex text-foreground font-sans">
      {/* Cinematic Background */}
      <img
        src={backgroundImageUrl}
        alt="Background"
        className="absolute inset-0 w-full h-full object-cover transition-[background-image] duration-700"
        key={backgroundImageUrl}
      />

      {/* Configurable Overlay */}
      <div
        className="absolute inset-0 bg-black transition-opacity duration-500"
        style={{ opacity: overlayOpacity }}
      />

      {/* Navigation */}
      {!isMobile && <Sidebar />}

      {/* Main Content Area */}
      <main className={cn(
        "flex-1 relative z-10 overflow-y-auto overflow-x-hidden h-screen",
        !isMobile && "ml-[92px]"
      )}>
        <div className={cn(
          "w-full max-w-[1800px] mx-auto",
          isMobile ? "pb-24 pt-6 px-4" : "p-8 lg:p-12 pb-24"
        )}>
          {children}
        </div>
      </main>

      {isMobile && <BottomNav />}
      <MiniPlayer />
    </div>
  );
}
