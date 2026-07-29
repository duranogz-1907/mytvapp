import { useState, useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";

import { ThemeProvider } from "./hooks/use-theme";
import { PlayerProvider } from "./hooks/use-player";
import { Layout } from "./components/layout/Layout";

import Home from "./pages/Home";
import LiveTv from "./pages/LiveTv";
import Search from "./pages/Search";
import Shows from "./pages/Shows";
import Movies from "./pages/Movies";
import MyList from "./pages/MyList";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import NotFound from "./pages/not-found";

const queryClient = new QueryClient();

// Module-level flag: resets on every true page reload (F5 / new tab)
// persists only during client-side navigation within the same session
let _splashShown = false;

/* ── Splash Overlay ─────────────────────────────────────────── */
const SPARKS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: Math.random() * 100,
  top: Math.random() * 100,
  size: Math.random() * 3 + 1.5,
  delay: 0.4 + Math.random() * 2.4,
  dur: 1.2 + Math.random() * 1.2,
}));

function SplashOverlay({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(true);
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(false), 4200);
    const t2 = setTimeout(() => { _splashShown = true; onDone(); }, 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
          className="fixed inset-0 z-[9999] bg-black overflow-hidden"
        >
          {/* Ken Burns slow zoom */}
          <motion.img
            src={base + "images/splash-bg.png"}
            alt="Splash"
            className="absolute inset-0 w-full h-full object-cover"
            draggable={false}
            initial={{ scale: 1.0, x: 0, y: 0 }}
            animate={{ scale: 1.08, x: "-1.5%", y: "-1%" }}
            transition={{ duration: 5.5, ease: "easeInOut" }}
          />

          {/* Radial vignette */}
          <div className="absolute inset-0"
            style={{ background: "radial-gradient(ellipse at center, transparent 30%, rgba(0,0,0,0.65) 100%)" }} />

          {/* Cinematic top bar */}
          <motion.div className="absolute top-0 left-0 right-0 bg-black"
            initial={{ height: "0%" }}
            animate={{ height: "8%" }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }} />

          {/* Cinematic bottom bar */}
          <motion.div className="absolute bottom-0 left-0 right-0 bg-black"
            initial={{ height: "0%" }}
            animate={{ height: "8%" }}
            transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }} />

          {/* Diagonal light sweep */}
          <motion.div className="absolute pointer-events-none"
            style={{
              top: "-50%", left: "-60%", width: "60%", height: "200%",
              background: "linear-gradient(105deg, transparent 40%, rgba(255,220,80,0.12) 50%, transparent 60%)",
              transform: "skewX(-15deg)",
            }}
            initial={{ x: "0%" }}
            animate={{ x: "380%" }}
            transition={{ delay: 1.2, duration: 1.8, ease: "easeInOut" }} />

          {/* Second sweep */}
          <motion.div className="absolute pointer-events-none"
            style={{
              top: "-50%", left: "-60%", width: "30%", height: "200%",
              background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.06) 50%, transparent 70%)",
              transform: "skewX(-15deg)",
            }}
            initial={{ x: "0%" }}
            animate={{ x: "500%" }}
            transition={{ delay: 1.6, duration: 1.6, ease: "easeInOut" }} />

          {/* Gold sparkles */}
          {SPARKS.map((s) => (
            <motion.div key={s.id}
              className="absolute rounded-full pointer-events-none"
              style={{
                width: s.size, height: s.size,
                left: s.left + "%", top: s.top + "%",
                backgroundColor: "rgba(255, 210, 60, 0.95)",
                boxShadow: "0 0 6px 2px rgba(255,200,40,0.5)",
              }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: [0, 1, 0], scale: [0, 1.6, 0] }}
              transition={{ delay: s.delay, duration: s.dur, ease: "easeInOut", repeat: 1, repeatDelay: 0.4 }}
            />
          ))}

          {/* Horizontal gold streak */}
          <motion.div className="absolute pointer-events-none"
            style={{
              top: "50%", left: "-100%", width: "300%", height: "1px",
              background: "linear-gradient(to right, transparent 15%, rgba(255,210,60,0.5) 50%, transparent 85%)",
              transform: "translateY(-50%)",
            }}
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{ delay: 0.8, duration: 2.0, ease: "easeInOut" }} />

          {/* Bottom ambient glow */}
          <motion.div className="absolute bottom-0 left-0 right-0 pointer-events-none"
            style={{ height: "35%", background: "linear-gradient(to top, rgba(180,120,0,0.18) 0%, transparent 100%)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 2.0, delay: 0.5 }} />

          {/* Turkish subtitle — cinematic entrance */}
          <motion.div
            className="absolute left-0 right-0 flex flex-col items-center pointer-events-none"
            style={{ top: "58%" }}
            initial={{ opacity: 0, y: 14, letterSpacing: "0.55em" }}
            animate={{ opacity: 1, y: 0, letterSpacing: "0.28em" }}
            transition={{ delay: 1.6, duration: 1.4, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <motion.span
              className="tracking-[0.28em] uppercase font-light select-none"
              style={{
                fontSize: "clamp(10px, 1.4vw, 16px)",
                color: "rgba(212,165,0,0.0)",
                fontFamily: "'Poppins', sans-serif",
              }}
              animate={{ color: ["rgba(212,165,0,0.0)", "rgba(255,210,60,1)", "rgba(212,165,0,0.85)"] }}
              transition={{ delay: 1.6, duration: 1.8, times: [0, 0.5, 1], ease: "easeOut" }}
            >
              Yeni Nesil Yayın Deneyimi
            </motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Router ─────────────────────────────────────────────────── */
function Router() {
  return (
    <Switch>
      <Route path="/" component={Settings} />
      <Route path="/settings" component={Settings} />
      <Route path="/home" component={Home} />
      <Route path="/live-tv" component={LiveTv} />
      <Route path="/search" component={Search} />
      <Route path="/shows" component={Shows} />
      <Route path="/movies" component={Movies} />
      <Route path="/my-list" component={MyList} />
      <Route path="/profile" component={Profile} />
      <Route component={NotFound} />
    </Switch>
  );
}

/* ── App ────────────────────────────────────────────────────── */
function App() {
  const [splashDone, setSplashDone] = useState(() => _splashShown);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <PlayerProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Layout>
                <Router />
              </Layout>
              {!splashDone && (
                <SplashOverlay onDone={() => setSplashDone(true)} />
              )}
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </PlayerProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
