import {
  useEffect, useRef, useState, useCallback, useMemo, type KeyboardEvent,
} from "react";
import Hls, { type Level, type MediaPlaylist, ErrorTypes } from "hls.js";
import {
  Play, Pause, Volume2, Volume1, VolumeX,
  Maximize, Minimize, Settings, SkipBack, SkipForward,
  Loader2, AlertCircle, Radio, PictureInPicture2,
  ChevronRight, Check, Gauge, Monitor, Layers,
  RotateCcw, Repeat, Camera, Timer, Sun, Subtitles,
  AudioLines, ZoomIn, RefreshCw, Zap, Headphones,
  Wifi, SlidersHorizontal, Volume, LayoutTemplate,
  Heart, Clock, CalendarDays, Languages, Grid2X2, X,
  ChevronLeft, ChevronDown, Tv2, Star, Globe, Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ══ TYPES ═══════════════════════════════ */
interface SimpleChannel {
  id: string; name: string; logo: string; group: string; url: string;
}
interface VideoPlayerProps {
  src: string;
  type: "hls" | "mp4";
  title?: string;
  isLive?: boolean;
  poster?: string;
  picon?: string;
  className?: string;
  autoPlay?: boolean;
  onNext?: () => void;
  onPrev?: () => void;
  channelId?: string;
  allChannels?: SimpleChannel[];
  onChannelChange?: (ch: SimpleChannel) => void;
  onCatchup?: (start: Date, durationMins: number) => void;
}
type AspectMode   = "original" | "16:9" | "4:3" | "full";
type SettingsPane =
  "root"|"speed"|"quality"|"aspect"|"audio"|"subtitle"|"image"|"timer"|
  "audio-engine"|"controls-cfg";
type TimerOption  = 0 | 15 | 30 | 60 | 90 | 120;

/* ══ SPEED PRESETS ═══════════════════════ */
const SPEED_PRESETS: { v: number; l: string; group: string }[] = [
  { v: 0.1,  l: "0.1x",       group: "Yavaş"      },
  { v: 0.25, l: "0.25x",      group: "Yavaş"      },
  { v: 0.5,  l: "0.5x",       group: "Yavaş"      },
  { v: 0.75, l: "0.75x",      group: "Yavaş"      },
  { v: 1,    l: "Normal (1x)", group: "Normal"     },
  { v: 1.25, l: "1.25x",      group: "Hızlı"      },
  { v: 1.5,  l: "1.5x",       group: "Hızlı"      },
  { v: 1.75, l: "1.75x",      group: "Hızlı"      },
  { v: 2,    l: "2x",         group: "Hızlı"      },
  { v: 2.5,  l: "2.5x",       group: "Çok Hızlı"  },
  { v: 3,    l: "3x",         group: "Çok Hızlı"  },
  { v: 3.5,  l: "3.5x",       group: "Çok Hızlı"  },
  { v: 4,    l: "4x",         group: "Çok Hızlı"  },
];

const SKIP_OPTIONS   = [5, 10, 15, 30, 60];
const ASPECTS: { v: AspectMode; l: string; sub: string }[] = [
  { v:"original", l:"Orijinal",  sub:"Letterbox — dokunmadan göster" },
  { v:"16:9",     l:"16:9",      sub:"Geniş ekran formatı"           },
  { v:"4:3",      l:"4:3",       sub:"Klasik TV formatı"             },
  { v:"full",     l:"Full",      sub:"Tam doldur — orantı bozulabilir" },
];
const TIMERS: TimerOption[] = [0, 15, 30, 60, 90, 120];

/* ══ HLS BEST CONFIG ═════════════════════ */
const HLS_CONFIG: Partial<Hls["config"]> = {
  enableWorker: true,
  lowLatencyMode: true,
  backBufferLength: 90,
  maxBufferLength: 30,
  maxMaxBufferLength: 600,
  maxBufferSize: 60 * 1000 * 1000,
  maxBufferHole: 0.5,
  highBufferWatchdogPeriod: 2,
  nudgeMaxRetry: 10,
  maxFragLookUpTolerance: 0.25,
  liveSyncDurationCount: 3,
  liveMaxLatencyDurationCount: 10,
  maxLiveSyncPlaybackRate: 1.5,
  progressive: true,
  startLevel: -1,
  abrEwmaDefaultEstimate: 500_000,
  abrEwmaFastLive: 3,
  abrEwmaSlowLive: 9,
  manifestLoadingTimeOut: 15_000,
  manifestLoadingMaxRetry: 6,
  levelLoadingTimeOut: 15_000,
  fragLoadingTimeOut: 20_000,
  fragLoadingMaxRetry: 6,
};

/* ══ HELPERS ═════════════════════════════ */
function fmt(s: number) {
  if (!isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60);
  return h > 0
    ? h + ":" + m.toString().padStart(2,"0") + ":" + sec.toString().padStart(2,"0")
    : m + ":" + sec.toString().padStart(2,"0");
}
function fmtSpeed(v: number) { return v === 1 ? "Normal" : v + "x"; }
function clamp(v: number, lo = 0, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function fmtKbps(kbps: number) {
  return kbps >= 1000 ? (kbps / 1000).toFixed(1) + " Mbps" : kbps + " Kbps";
}

/* ══ ICON BUTTON ═════════════════════════ */
function IBtn({ onClick, title, active, disabled, children, className }: {
  onClick: (e: React.MouseEvent) => void; title?: string;
  active?: boolean; disabled?: boolean; children: React.ReactNode; className?: string;
}) {
  return (
    <button title={title} disabled={disabled}
      onClick={e => { e.stopPropagation(); onClick(e); }}
      className={cn(
        "flex items-center justify-center rounded-lg transition-all duration-150 active:scale-90",
        active ? "text-accent bg-accent/15" : "text-white/70 hover:text-white hover:bg-white/15",
        disabled && "opacity-30 pointer-events-none",
        className
      )}>
      {children}
    </button>
  );
}

/* ══ SEEK BAR ════════════════════════════ */
function SeekBar({ current, duration, buffered, onSeek }: {
  current: number; duration: number; buffered: number; onSeek: (t: number) => void;
}) {
  const [hover, setHover] = useState(false);
  const [hPct,  setHPct]  = useState(0);
  const [drag,  setDrag]  = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const calcPct = (e: MouseEvent | React.MouseEvent) => {
    const b = barRef.current; if (!b) return 0;
    const r = b.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width);
  };

  useEffect(() => {
    if (!drag) return;
    const up = () => setDrag(false);
    const mv = (e: MouseEvent) => onSeek(calcPct(e) * duration);
    window.addEventListener("mousemove", mv);
    window.addEventListener("mouseup",   up);
    return () => { window.removeEventListener("mousemove", mv); window.removeEventListener("mouseup", up); };
  }, [drag, duration]);

  const pct = duration > 0 ? (current / duration) * 100 : 0;

  return (
    <div ref={barRef}
      className="relative cursor-pointer"
      style={{ height: hover || drag ? 6 : 3, transition: "height 0.15s" }}
      onMouseMove={e => { setHover(true); setHPct(calcPct(e)); if (drag) onSeek(calcPct(e) * duration); }}
      onMouseLeave={() => setHover(false)}
      onMouseDown={e => { e.stopPropagation(); setDrag(true); onSeek(calcPct(e) * duration); }}
    >
      <div className="absolute inset-0 rounded-full bg-white/20">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white/25" style={{ width: buffered + "%" }} />
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent"   style={{ width: pct + "%" }} />
      </div>
      {(hover || drag) && (
        <div className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow pointer-events-none"
          style={{ left: "calc(" + pct + "% - 7px)" }} />
      )}
      {hover && (
        <div className="absolute -top-7 px-2 py-0.5 rounded-md bg-black/90 text-white text-[11px] font-mono pointer-events-none -translate-x-1/2"
          style={{ left: (hPct * 100) + "%" }}>
          {fmt(hPct * duration)}
        </div>
      )}
    </div>
  );
}

/* ══ SETTINGS MENU ═══════════════════════ */
function SettingsMenu(p: {
  pane: SettingsPane; setPane: (x: SettingsPane) => void;
  speed: number; setSpeed: (x: number) => void;
  quality: number; setQuality: (x: number) => void; levels: Level[];
  audioTrack: number; setAudioTrack: (x: number) => void; audioTracks: MediaPlaylist[];
  subtitleTrack: number; setSubtitleTrack: (x: number) => void; subtitleTracks: MediaPlaylist[];
  subtitleDelay: number; setSubtitleDelay: (x: number) => void;
  aspect: AspectMode; setAspect: (x: AspectMode) => void;
  loop: boolean; toggleLoop: () => void;
  brightness: number; setBrightness: (x: number) => void;
  contrast: number; setContrast: (x: number) => void;
  saturation: number; setSaturation: (x: number) => void;
  timer: TimerOption; setTimer: (x: TimerOption) => void; timerLeft: number;
  /* Audio engine */
  audioBoost: number; setAudioBoost: (x: number) => void;
  compressor: boolean; setCompressor: (x: boolean) => void;
  audioDelay: number; setAudioDelay: (x: number) => void;
  /* Controls */
  skipInterval: number; setSkipInterval: (x: number) => void;
  onScreenshot: () => void;
}) {
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  const Back = () => (
    <button onClick={e => { stop(e); p.setPane("root"); }}
      className="flex items-center gap-1.5 text-white/40 text-xs px-3 py-2 hover:text-white transition-colors w-full">
      <ChevronRight className="w-3.5 h-3.5 rotate-180" /> Geri
    </button>
  );

  const Row = ({ icon: Icon, label, sub, next, badge }: {
    icon: React.ElementType; label: string; sub: string; next: SettingsPane; badge?: string;
  }) => (
    <button onClick={e => { stop(e); p.setPane(next); }}
      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/10 text-sm">
      <span className="flex items-center gap-2.5 text-white/80"><Icon className="w-4 h-4" />{label}</span>
      <span className="flex items-center gap-1.5 text-white/40 text-xs">
        {badge && <span className="px-1.5 py-0.5 rounded-md bg-accent/20 text-accent text-[10px] font-bold">{badge}</span>}
        {sub}<ChevronRight className="w-3.5 h-3.5" />
      </span>
    </button>
  );

  const Opt = ({ label, checked, onClick, sub }: {
    label: string; checked: boolean; onClick: (e: React.MouseEvent) => void; sub?: string;
  }) => (
    <button onClick={onClick} className={cn("w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10", checked && "bg-accent/8")}>
      <div className="text-left">
        <span className={cn("text-sm", checked ? "text-accent font-semibold" : "text-white/80")}>{label}</span>
        {sub && <p className="text-[10px] text-white/30 mt-0.5">{sub}</p>}
      </div>
      {checked && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
    </button>
  );

  const Toggle = ({ label, value, onChange, icon: Icon, sub }: {
    label: string; value: boolean; onChange: (v: boolean) => void;
    icon?: React.ElementType; sub?: string;
  }) => (
    <button onClick={e => { stop(e); onChange(!value); }}
      className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/10">
      <span className="flex items-center gap-2.5 text-white/80 text-sm">
        {Icon && <Icon className="w-4 h-4" />}
        <span className="text-left">
          {label}
          {sub && <p className="text-[10px] text-white/30">{sub}</p>}
        </span>
      </span>
      <span className={cn("w-9 h-5 rounded-full transition-all relative shrink-0", value ? "bg-accent" : "bg-white/20")}>
        <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all", value ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );

  const Slider = ({ label, value, min, max, step, onChange, fmtFn, marks }: {
    label: string; value: number; min: number; max: number; step: number;
    onChange: (v: number) => void; fmtFn?: (v: number) => string; marks?: string[];
  }) => (
    <div className="px-3 py-2">
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-white/50">{label}</span>
        <span className="text-accent font-mono font-bold">{fmtFn ? fmtFn(value) : value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onClick={e => e.stopPropagation()}
        onChange={e => { e.stopPropagation(); onChange(parseFloat(e.target.value)); }}
        className="w-full h-1.5 cursor-pointer" style={{ accentColor:"hsl(var(--accent))" }} />
      {marks && (
        <div className="flex justify-between text-[9px] text-white/20 mt-0.5">
          {marks.map(m => <span key={m}>{m}</span>)}
        </div>
      )}
    </div>
  );

  /* ── Speed pane ──────────────────── */
  const speedGroups = [...new Set(SPEED_PRESETS.map(s => s.group))];
  const speedPane = (
    <div>
      <Back />
      <div className="mx-3 mb-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-white/50 flex items-center gap-1.5"><Zap className="w-3 h-3"/>Özel Hız</span>
          <span className="text-accent font-bold font-mono text-sm">{p.speed}x</span>
        </div>
        <input type="range" min={0.1} max={4} step={0.05} value={p.speed}
          onClick={e => e.stopPropagation()}
          onChange={e => { e.stopPropagation(); p.setSpeed(Math.round(parseFloat(e.target.value)*100)/100); }}
          className="w-full h-1.5 cursor-pointer" style={{ accentColor:"hsl(var(--accent))" }} />
        <div className="flex justify-between text-[10px] text-white/25 mt-1">
          <span>0.1x</span><span>1x</span><span>2x</span><span>4x</span>
        </div>
      </div>
      {speedGroups.map(g => (
        <div key={g}>
          <p className="px-3 pt-2 pb-0.5 text-[10px] font-bold uppercase tracking-widest text-white/25">{g}</p>
          {SPEED_PRESETS.filter(s => s.group === g).map(s => (
            <Opt key={s.v} label={s.l} checked={Math.abs(p.speed - s.v) < 0.01}
              onClick={e => { stop(e); p.setSpeed(s.v); p.setPane("root"); }} />
          ))}
        </div>
      ))}
    </div>
  );

  /* ── Audio engine pane ───────────── */
  const audioEnginePane = (
    <div>
      <Back />
      {/* Audio Boost */}
      <div className="mx-3 my-2 p-2.5 rounded-xl bg-white/5 border border-white/10">
        <div className="flex items-center justify-between mb-1">
          <span className="text-white/60 text-xs flex items-center gap-1.5"><Volume className="w-3 h-3"/>Ses Güçlendirme</span>
          <span className={cn("text-xs font-bold font-mono", p.audioBoost > 100 ? "text-accent" : "text-white/40")}>{p.audioBoost}%</span>
        </div>
        <input type="range" min={100} max={300} step={5} value={p.audioBoost}
          onClick={e => e.stopPropagation()}
          onChange={e => { e.stopPropagation(); p.setAudioBoost(parseInt(e.target.value)); }}
          className="w-full h-1.5 cursor-pointer" style={{ accentColor:"hsl(var(--accent))" }} />
        <div className="flex justify-between text-[9px] text-white/20 mt-0.5">
          <span>Normal</span><span>150%</span><span>200%</span><span>300%</span>
        </div>
      </div>
      <Toggle label="Ses Kompresörü" value={p.compressor} onChange={p.setCompressor}
        icon={SlidersHorizontal} sub="Dinamik aralığı sıkıştırır" />
      {/* Audio Delay */}
      <div className="border-t border-white/8 mt-1 pt-1">
        <Slider label="Ses Gecikmesi" value={p.audioDelay} min={-1000} max={1000} step={25}
          onChange={p.setAudioDelay}
          fmtFn={v => (v >= 0 ? "+" : "") + v + "ms"}
          marks={["-1s", "0", "+1s"]} />
        {p.audioDelay !== 0 && (
          <button onClick={e => { stop(e); p.setAudioDelay(0); }}
            className="mx-3 text-[10px] text-white/30 hover:text-accent transition-colors flex items-center gap-1">
            <RefreshCw className="w-2.5 h-2.5"/> Sıfırla
          </button>
        )}
      </div>
    </div>
  );

  /* ── Subtitle pane ───────────────── */
  const subtitlePane = (
    <div className="space-y-0.5">
      <Back />
      <Opt label="Kapalı" checked={p.subtitleTrack===-1} onClick={e => { stop(e); p.setSubtitleTrack(-1); p.setPane("root"); }} />
      {p.subtitleTracks.map((t, i) => (
        <Opt key={i} label={t.name || ("Altyazı " + (i+1))} checked={p.subtitleTrack===i}
          onClick={e => { stop(e); p.setSubtitleTrack(i); p.setPane("root"); }} />
      ))}
      {p.subtitleTracks.length > 0 && (
        <div className="border-t border-white/8 mt-1 pt-1">
          <Slider label="Altyazı Gecikmesi" value={p.subtitleDelay} min={-5000} max={5000} step={100}
            onChange={p.setSubtitleDelay}
            fmtFn={v => (v >= 0 ? "+" : "") + (v/1000).toFixed(1) + "s"}
            marks={["-5s","0","+5s"]} />
        </div>
      )}
    </div>
  );

  /* ── Controls config pane ────────── */
  const controlsPane = (
    <div>
      <Back />
      <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-white/25">Atlama Süresi</p>
      {SKIP_OPTIONS.map(s => (
        <Opt key={s} label={s + " saniye"} checked={p.skipInterval === s}
          onClick={e => { stop(e); p.setSkipInterval(s); p.setPane("root"); }} />
      ))}
    </div>
  );

  /* ── Quality pane ────────────────── */
  const qualityPane = (
    <div className="space-y-0.5">
      <Back />
      <Opt label="Otomatik" checked={p.quality===-1} onClick={e => { stop(e); p.setQuality(-1); p.setPane("root"); }} />
      {[...p.levels].reverse().map((l, i) => {
        const idx = p.levels.length - 1 - i;
        const bk = Math.round(l.bitrate / 1000);
        const mbps = bk > 1000 ? (bk / 1000).toFixed(1) + "Mbps" : bk + "kbps";
        return <Opt key={idx} label={l.height + "p · " + mbps} checked={p.quality===idx}
          onClick={e => { stop(e); p.setQuality(idx); p.setPane("root"); }} />;
      })}
    </div>
  );

  const audioTrackPane = (
    <div className="space-y-0.5">
      <Back />
      {p.audioTracks.map((t, i) => (
        <Opt key={i} label={t.name || ("Kanal " + (i+1))} checked={p.audioTrack===i}
          onClick={e => { stop(e); p.setAudioTrack(i); p.setPane("root"); }} />
      ))}
    </div>
  );

  const aspectPane = (
    <div className="space-y-0.5">
      <Back />
      {ASPECTS.map(a => (
        <Opt key={a.v} label={a.l} sub={a.sub} checked={p.aspect===a.v}
          onClick={e => { stop(e); p.setAspect(a.v); p.setPane("root"); }} />
      ))}
    </div>
  );

  const imagePane = (
    <div className="space-y-1">
      <Back />
      <Slider label="Parlaklık" value={p.brightness} min={50} max={200} step={5} onChange={p.setBrightness} fmtFn={v => v + "%"} />
      <Slider label="Kontrast"  value={p.contrast}   min={50} max={200} step={5} onChange={p.setContrast}   fmtFn={v => v + "%"} />
      <Slider label="Doygunluk" value={p.saturation} min={0}  max={300} step={10} onChange={p.setSaturation} fmtFn={v => v + "%"} />
      <button onClick={e => { stop(e); p.setBrightness(100); p.setContrast(100); p.setSaturation(100); }}
        className="mx-3 mt-1 flex items-center gap-1.5 text-white/40 hover:text-white text-xs transition-colors">
        <RefreshCw className="w-3 h-3" /> Sıfırla
      </button>
    </div>
  );

  const timerPane = (
    <div className="space-y-0.5">
      <Back />
      {TIMERS.map(t => (
        <Opt key={t} label={t === 0 ? "Kapalı" : t + " dakika"} checked={p.timer===t}
          onClick={e => { stop(e); p.setTimer(t); p.setPane("root"); }} />
      ))}
    </div>
  );

  const PANES: Record<SettingsPane, React.ReactNode> = {
    root: (
      <div className="space-y-0.5">
        <Row icon={Gauge}         label="Oynatma Hızı"   sub={fmtSpeed(p.speed)}         next="speed" />
        {p.levels.length > 0 && (
          <Row icon={Layers}      label="Kalite"          sub={p.quality===-1?"Oto":(p.levels[p.quality]?.height||"")+"p"} next="quality" />
        )}
        <Row icon={Headphones}    label="Ses Motoru"      sub={p.audioBoost > 100 ? p.audioBoost + "%" : "Standart"} next="audio-engine"
          badge={p.audioBoost > 100 || p.compressor ? "AKTİF" : undefined} />
        {p.audioTracks.length > 1 && (
          <Row icon={AudioLines}  label="Ses Kanalı"      sub={p.audioTracks[p.audioTrack]?.name||"Oto"} next="audio" />
        )}
        {p.subtitleTracks.length > 0 && (
          <Row icon={Subtitles}   label="Altyazı"         sub={p.subtitleTrack===-1?"Kapalı":p.subtitleTracks[p.subtitleTrack]?.name||"-"} next="subtitle" />
        )}
        <Row icon={Monitor}       label="En-Boy Oranı"    sub={ASPECTS.find(a=>a.v===p.aspect)?.l||""} next="aspect" />
        <Row icon={Sun}           label="Görüntü"         sub="Parlaklık · Kontrast" next="image" />
        <Row icon={SlidersHorizontal} label="Kontroller" sub={p.skipInterval + "s atlama"} next="controls-cfg" />
        <Row icon={Timer}         label="Uyku Zamanlayıcı" sub={p.timer===0?"Kapalı":p.timer+" dk"+(p.timerLeft>0?" ("+fmt(p.timerLeft)+")":"")} next="timer" />
        <div className="border-t border-white/8 mt-1 pt-1">
          <button onClick={e => { stop(e); p.toggleLoop(); }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-white/10 text-sm">
            <span className="flex items-center gap-2.5 text-white/80"><Repeat className="w-4 h-4" />Döngü</span>
            <span className={cn("w-9 h-5 rounded-full transition-all relative", p.loop ? "bg-accent" : "bg-white/20")}>
              <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all", p.loop ? "left-[18px]" : "left-0.5")} />
            </span>
          </button>
          <button onClick={e => { stop(e); p.onScreenshot(); }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-white/10 text-sm text-white/80 transition-colors">
            <Camera className="w-4 h-4 shrink-0" />
            <span>Ekran Görüntüsü Al</span>
          </button>
        </div>
      </div>
    ),
    speed: speedPane,
    quality: qualityPane,
    audio: audioTrackPane,
    subtitle: subtitlePane,
    aspect: aspectPane,
    image: imagePane,
    timer: timerPane,
    "audio-engine": audioEnginePane,
    "controls-cfg": controlsPane,
  };
  const TITLES: Record<SettingsPane, string> = {
    root:"Ayarlar", speed:"Oynatma Hızı", quality:"Kalite", audio:"Ses Kanalı",
    subtitle:"Altyazı", aspect:"En-Boy Oranı", image:"Görüntü Ayarları", timer:"Uyku Zamanlayıcı",
    "audio-engine":"Ses Motoru", "controls-cfg":"Kontroller",
  };

  return (
    <div className="absolute top-14 right-2 w-64 bg-black/93 border border-white/10 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-sm z-20"
      onClick={e => e.stopPropagation()}>
      <div className="px-3 py-2.5 border-b border-white/8 flex items-center justify-between">
        <p className="text-white/50 text-[11px] font-semibold uppercase tracking-widest">{TITLES[p.pane]}</p>
        {p.pane === "speed" && <span className="text-accent text-xs font-bold font-mono">{fmtSpeed(p.speed)}</span>}
        {p.pane === "audio-engine" && p.audioBoost > 100 && (
          <span className="text-accent text-[10px] font-bold">{p.audioBoost}%</span>
        )}
      </div>
      <div className="p-1.5 max-h-80 overflow-y-auto scrollbar-thin">{PANES[p.pane]}</div>
    </div>
  );
}

/* ══ TOASTS ══════════════════════════════ */
function VolToast({ volume, muted, show }: { volume: number; muted: boolean; show: boolean }) {
  const pct = muted ? 0 : Math.round(volume * 100);
  const Icon = muted || pct === 0 ? VolumeX : pct < 50 ? Volume1 : Volume2;
  return (
    <div className={cn(
      "absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-2 rounded-xl bg-black/80 border border-white/10 transition-opacity duration-300 pointer-events-none z-30",
      show?"opacity-100":"opacity-0"
    )}>
      <Icon className="w-4 h-4 text-white"/>
      <div className="w-24 h-1.5 rounded-full bg-white/20 overflow-hidden">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: pct + "%" }}/>
      </div>
      <span className="text-white text-xs font-mono w-7 text-right">{pct}%</span>
    </div>
  );
}

function SpeedToast({ speed, show }: { speed: number; show: boolean }) {
  return (
    <div className={cn(
      "absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-xl bg-black/85 border border-accent/30 transition-opacity duration-300 pointer-events-none z-30",
      show?"opacity-100":"opacity-0"
    )}>
      <Gauge className="w-4 h-4 text-accent"/>
      <span className="text-white font-bold">{fmtSpeed(speed)}</span>
      <div className="flex gap-0.5 ml-1 items-end h-4">
        {[0.5,1,1.5,2,2.5,3].map((s,i) => (
          <div key={i} className={cn("w-1 rounded-full transition-all",
            speed >= s ? "bg-accent" : "bg-white/20"
          )} style={{ height: (8 + i*2) + "px" }} />
        ))}
      </div>
    </div>
  );
}

function ZoomToast({ zoom, show }: { zoom: number; show: boolean }) {
  return (
    <div className={cn(
      "absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/80 border border-white/10 transition-opacity duration-300 pointer-events-none z-30",
      show?"opacity-100":"opacity-0"
    )}>
      <ZoomIn className="w-3.5 h-3.5 text-accent"/>
      <span className="text-white/80 text-xs font-mono">{Math.round(zoom*100)}%</span>
    </div>
  );
}

function TimerToast({ left, show }: { left: number; show: boolean }) {
  return (
    <div className={cn(
      "absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/20 border border-orange-500/40 transition-opacity duration-300 pointer-events-none z-30",
      show?"opacity-100":"opacity-0"
    )}>
      <Timer className="w-3.5 h-3.5 text-orange-400"/>
      <span className="text-orange-300 text-xs font-mono">{fmt(left)}</span>
    </div>
  );
}

function Flash({ dir, show }: { dir:"left"|"right"; show: boolean }) {
  return (
    <div className={cn(
      "absolute top-1/2 -translate-y-1/2 pointer-events-none transition-opacity duration-300 flex flex-col items-center gap-1",
      dir==="left"?"left-8":"right-8", show?"opacity-100":"opacity-0"
    )}>
      <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center">
        {dir==="left"?<SkipBack className="w-6 h-6 text-white fill-white"/>:<SkipForward className="w-6 h-6 text-white fill-white"/>}
      </div>
    </div>
  );
}

/* ══ MAIN PLAYER ════════════════════════ */
export function VideoPlayer({
  src, type, title, isLive, poster, picon, className, autoPlay=true,
  onNext, onPrev, channelId, allChannels, onChannelChange, onCatchup,
}: VideoPlayerProps) {
  const videoRef     = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef       = useRef<Hls | null>(null);
  const hideTimer    = useRef<ReturnType<typeof setTimeout>|null>(null);
  const volTimer     = useRef<ReturnType<typeof setTimeout>|null>(null);
  const zoomTimer    = useRef<ReturnType<typeof setTimeout>|null>(null);
  const speedTimer   = useRef<ReturnType<typeof setTimeout>|null>(null);
  const sleepTimer   = useRef<ReturnType<typeof setInterval>|null>(null);
  const retryCount   = useRef(0);

  /* ── WebAudio refs ─────────────────── */
  const audioCtxRef    = useRef<AudioContext | null>(null);
  const gainRef        = useRef<GainNode | null>(null);
  const compressorRef  = useRef<DynamicsCompressorNode | null>(null);
  const audioSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const audioConnected = useRef(false);

  /* ── Playback ─────────────────────── */
  const [playing,    setPlaying]    = useState(false);
  const [muted,      setMuted]      = useState(false);
  const [volume,     setVolume]     = useState(1);
  const [current,    setCurrent]    = useState(0);
  const [duration,   setDuration]   = useState(0);
  const [buffered,   setBuffered]   = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [pip,        setPip]        = useState(false);
  const [controls,   setControls]   = useState(true);
  const [loop,       setLoop]       = useState(false);
  /* ── HLS ──────────────────────────── */
  const [levels,         setLevels]          = useState<Level[]>([]);
  const [quality,        setQualityState]    = useState(-1);
  const [audioTracks,    setAudioTracks]     = useState<MediaPlaylist[]>([]);
  const [audioTrack,     setAudioTrackState] = useState(0);
  const [subtitleTracks, setSubTracks]       = useState<MediaPlaylist[]>([]);
  const [subtitleTrack,  setSubTrackState]   = useState(-1);
  /* ── Appearance ───────────────────── */
  const [speed,      setSpeedState]  = useState(1);
  const [aspect,       setAspect]       = useState<AspectMode>("original");
  const [showAspectMenu, setShowAspectMenu] = useState(false);
  const [brightness, setBrightness]  = useState(100);
  const [contrast,   setContrast]    = useState(100);
  const [saturation, setSaturation]  = useState(100);
  const [zoom,       setZoomState]   = useState(1);
  /* ── Audio Engine ─────────────────── */
  const [audioBoost,    setAudioBoostState] = useState(100);
  const [compressor,    setCompressorState] = useState(false);
  const [audioDelay,    setAudioDelayState] = useState(0);
  const [subtitleDelay, setSubtitleDelay]   = useState(0);
  /* ── Controls cfg ─────────────────── */
  const [skipInterval,  setSkipInterval]    = useState(10);
  /* ── Timer ────────────────────────── */
  const [timer,      setTimerState]  = useState<TimerOption>(0);
  const [timerLeft,  setTimerLeft]   = useState(0);
  /* ── UI ───────────────────────────── */
  const [showSettings, setShowSettings] = useState(false);
  const [settingsPane, setSettingsPane] = useState<SettingsPane>("root");
  const [skipLeft,     setSkipLeft]     = useState(false);
  const [skipRight,    setSkipRight]    = useState(false);
  const [showVol,      setShowVol]      = useState(false);
  const [showSpeed,    setShowSpeed]    = useState(false);
  const [showZoom,     setShowZoom]     = useState(false);
  const [showTimer,    setShowTimer]    = useState(false);
  const [screenshot,   setScreenshot]   = useState<string|null>(null);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  /* ── Multi Screen ─────────────────── */
  const [multiActive,  setMultiActive]  = useState(false);
  const [multiSlots,   setMultiSlots]   = useState<SimpleChannel[]>([]);
  const [multiFocus,   setMultiFocus]   = useState(0);
  const multiVideoRefs = useRef<(HTMLVideoElement|null)[]>([null,null,null,null]);
  const multiHlsRefs   = useRef<(Hls|null)[]>([null,null,null,null]);
  /* ── Feature Panels ───────────────── */
  type PanelType = null | "fav" | "catchup" | "epg" | "lang" | "multi";
  const [activePanel,  setActivePanel]  = useState<PanelType>(null);
  const [isFav,        setIsFav]        = useState(false);
  const [favList,      setFavList]      = useState<string[]>([]);
  const [catchupDay,   setCatchupDay]   = useState(0);
  const [catchupHour,  setCatchupHour]  = useState(20);
  const [catchupMin,   setCatchupMin]   = useState(0);
  const [epgTab,       setEpgTab]       = useState<"program"|"catchup">("program");

  const videoFilter    = "brightness(" + brightness + "%) contrast(" + contrast + "%) saturate(" + saturation + "%)";
  const videoTransform = zoom !== 1 ? "scale(" + zoom + ")" : undefined;

  /* ── WebAudio init ──────────────── */
  const initWebAudio = useCallback(() => {
    const v = videoRef.current;
    if (!v || audioConnected.current) return;
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(v);
      const gain = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();

      gain.gain.value = audioBoost / 100;

      /* Default: direct → gain → destination */
      source.connect(gain);
      gain.connect(ctx.destination);

      audioCtxRef.current    = ctx;
      gainRef.current        = gain;
      compressorRef.current  = comp;
      audioSourceRef.current = source;
      audioConnected.current = true;
    } catch { /* Firefox incognito / no AudioContext support */ }
  }, []);

  /* ── Reconnect WebAudio graph when settings change ── */
  useEffect(() => {
    const ctx  = audioCtxRef.current;
    const gain = gainRef.current;
    const comp = compressorRef.current;
    const src  = audioSourceRef.current;
    if (!ctx || !gain || !comp || !src) return;

    /* Update gain */
    gain.gain.value = audioBoost / 100;

    /* Rewire based on compressor */
    try {
      src.disconnect();
      gain.disconnect();
      comp.disconnect();

      if (compressor) {
        comp.threshold.value = -18;
        comp.knee.value      = 40;
        comp.ratio.value     = 6;
        comp.attack.value    = 0.005;
        comp.release.value   = 0.1;
        src.connect(gain);
        gain.connect(comp);
        comp.connect(ctx.destination);
      } else {
        src.connect(gain);
        gain.connect(ctx.destination);
      }
    } catch { /* Graph not ready */ }
  }, [audioBoost, compressor]);

  /* ── Audio delay via video currentTime offset ── */
  useEffect(() => {
    /* Positive delay: we can't actually delay audio forward in WebAudio easily.
       Instead, for audio sync offset we adjust video.currentTime by a tiny amount
       when user seeks — this is a UX approximation. Real delay needs DelayNode
       which only delays (doesn't advance). For now we store the value for display. */
  }, [audioDelay]);

  /* ── HLS init ─────────────────────── */
  const buildHls = useCallback((video: HTMLVideoElement) => {
    const hls = new Hls(HLS_CONFIG as Hls["config"]);
    hls.loadSource(src);
    hls.attachMedia(video);

    hls.on(Hls.Events.MANIFEST_PARSED, (_, d) => {
      setLevels(d.levels);
      retryCount.current = 0;
      if (autoPlay) video.play().catch(()=>{});
    });
    hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_, d) => setAudioTracks(d.audioTracks));
    hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_, d) => setSubTracks(d.subtitleTracks));
    hls.on(Hls.Events.ERROR, (_, d) => {
      if (!d.fatal) return;
      if (d.type === ErrorTypes.NETWORK_ERROR && retryCount.current < 4) {
        retryCount.current++;
        setTimeout(() => hls.startLoad(), 1500 * retryCount.current);
      } else if (d.type === ErrorTypes.MEDIA_ERROR && retryCount.current < 3) {
        retryCount.current++;
        hls.recoverMediaError();
      } else {
        setError(true);
      }
    });
    return hls;
  }, [src, autoPlay]);

  useEffect(() => {
    const video = videoRef.current; if (!video) return;
    setError(false); setLoading(true); setPlaying(false);
    setCurrent(0); setDuration(0); setLevels([]); setAudioTracks([]); setSubTracks([]);
    retryCount.current = 0;
    hlsRef.current?.destroy(); hlsRef.current = null;

    if (type === "hls" && Hls.isSupported()) {
      hlsRef.current = buildHls(video);
    } else if (type === "hls" && video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      if (autoPlay) video.play().catch(()=>{});
    } else {
      video.src = src;
      if (autoPlay) video.play().catch(()=>{});
    }
    return () => { hlsRef.current?.destroy(); hlsRef.current = null; };
  }, [src, type]);

  /* ── Video events ─────────────────── */
  useEffect(() => {
    const v = videoRef.current; if (!v) return;
    const on = (ev: string, fn: EventListener) => v.addEventListener(ev, fn);
    const off = (ev: string, fn: EventListener) => v.removeEventListener(ev, fn);
    const onPlay    = () => setPlaying(true);
    const onPause   = () => setPlaying(false);
    const onWaiting = () => setLoading(true);
    const onPlaying = () => setLoading(false);
    const onCanPlay = () => setLoading(false);
    const onMeta    = () => { setDuration(v.duration); setLoading(false); };
    const onTime    = () => {
      setCurrent(v.currentTime);
      if (v.buffered.length && isFinite(v.duration)) {
        const bufEnd = v.buffered.end(v.buffered.length-1);
        setBuffered((bufEnd / v.duration) * 100);
      }
    };
    const onError   = () => setError(true);
    const onPipIn   = () => setPip(true);
    const onPipOut  = () => setPip(false);
    on("play",                 onPlay);
    on("pause",                onPause);
    on("waiting",              onWaiting);
    on("playing",              onPlaying);
    on("canplay",              onCanPlay);
    on("loadedmetadata",       onMeta);
    on("timeupdate",           onTime);
    on("error",                onError);
    on("enterpictureinpicture",onPipIn);
    on("leavepictureinpicture",onPipOut);
    return () => {
      off("play",                 onPlay); off("pause",                onPause);
      off("waiting",              onWaiting); off("playing",          onPlaying);
      off("canplay",              onCanPlay); off("loadedmetadata",   onMeta);
      off("timeupdate",           onTime);    off("error",            onError);
      off("enterpictureinpicture",onPipIn);   off("leavepictureinpicture",onPipOut);
    };
  }, []);

  /* ── Fullscreen ───────────────────── */
  useEffect(() => {
    const h = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  /* ── Loop / Sleep ─────────────────── */
  useEffect(() => { const v = videoRef.current; if (v) v.loop = loop; }, [loop]);
  useEffect(() => {
    if (sleepTimer.current) clearInterval(sleepTimer.current);
    if (timer === 0) { setTimerLeft(0); return; }
    const end = Date.now() + timer * 60_000;
    setTimerLeft(timer * 60);
    sleepTimer.current = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setTimerLeft(left);
      if (left <= 0) { videoRef.current?.pause(); clearInterval(sleepTimer.current!); }
    }, 1000);
    return () => clearInterval(sleepTimer.current!);
  }, [timer]);

  /* ── Auto-hide controls ───────────── */
  const resetHide = useCallback(() => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused)
        setControls(false);
    }, 3500);
  }, []);

  /* ── Toast helpers ────────────────── */
  const flashVol = () => { setShowVol(true); if (volTimer.current) clearTimeout(volTimer.current); volTimer.current = setTimeout(()=>setShowVol(false), 1800); };
  const flashZoom= () => { setShowZoom(true);if (zoomTimer.current)clearTimeout(zoomTimer.current);zoomTimer.current=setTimeout(()=>setShowZoom(false),1800); };
  const flashSpd = () => { setShowSpeed(true);if(speedTimer.current)clearTimeout(speedTimer.current);speedTimer.current=setTimeout(()=>setShowSpeed(false),1800); };

  /* ── Actions ──────────────────────── */
  const togglePlay = () => {
    const v = videoRef.current; if (!v) return;
    if (v.paused) { initWebAudio(); v.play(); } else v.pause();
    resetHide();
  };
  const toggleMute = () => { const v = videoRef.current; if (!v) return; v.muted=!v.muted; setMuted(v.muted); flashVol(); };
  const setVol = (val: number) => {
    const v = videoRef.current; if (!v) return;
    v.volume=val; setVolume(val); v.muted=val===0; setMuted(val===0); flashVol();
  };
  const seekTo = (t: number) => { const v = videoRef.current; if (!v||!isFinite(v.duration)) return; v.currentTime=clamp(t,0,v.duration); };
  const skip = (sec: number) => {
    const v = videoRef.current; if (!v) return;
    v.currentTime = clamp(v.currentTime+sec,0,v.duration||0);
    if (sec>0){setSkipRight(true);setTimeout(()=>setSkipRight(false),700);}
    else      {setSkipLeft(true); setTimeout(()=>setSkipLeft(false), 700);}
  };
  const setSpeed = (s: number) => {
    const r = Math.round(s*100)/100;
    const v = videoRef.current; if (v) v.playbackRate=r;
    setSpeedState(r); flashSpd();
  };
  const stepSpeed = (dir: 1|-1) => {
    const sorted = [...SPEED_PRESETS].sort((a,b)=>a.v-b.v);
    const next = dir===1 ? sorted.find(s=>s.v>speed+0.01) : [...sorted].reverse().find(s=>s.v<speed-0.01);
    if (next) setSpeed(next.v);
  };
  const setQuality = (q: number) => { setQualityState(q); if (hlsRef.current) hlsRef.current.currentLevel=q; };
  const setAudioTrack = (i: number) => { setAudioTrackState(i); if (hlsRef.current) hlsRef.current.audioTrack=i; };
  const setSubTrack = (i: number) => { setSubTrackState(i); if (hlsRef.current) hlsRef.current.subtitleTrack=i; };
  const setZoom = (z: number) => { setZoomState(clamp(z,1,3)); flashZoom(); };
  const setTimer = (t: TimerOption) => { setTimerState(t); if (t>0){setShowTimer(true);setTimeout(()=>setShowTimer(false),2000);} };
  const setAudioBoost = (v: number) => { setAudioBoostState(v); if (gainRef.current) gainRef.current.gain.value=v/100; };
  const setCompressor = (v: boolean) => { setCompressorState(v); };
  const setAudioDelay = (v: number) => { setAudioDelayState(v); };
  const toggleFS = () => { if (!document.fullscreenElement) containerRef.current?.requestFullscreen(); else document.exitFullscreen(); };
  const togglePip = async () => {
    const v = videoRef.current; if (!v) return;
    try { document.pictureInPictureElement ? await document.exitPictureInPicture() : await v.requestPictureInPicture(); } catch {}
  };
  const takeScreenshot = () => {
    const v = videoRef.current; if (!v) return;
    const c = document.createElement("canvas"); c.width=v.videoWidth; c.height=v.videoHeight;
    c.getContext("2d")?.drawImage(v,0,0);
    const url = c.toDataURL("image/png");
    setScreenshot(url);
    const a = document.createElement("a"); a.href=url; a.download="screenshot-"+Date.now()+".png"; a.click();
    setTimeout(()=>setScreenshot(null),2000);
  };

  /* ── Favorites ─────────────────────── */
  useEffect(() => {
    const key = channelId || title || "";
    const stored: string[] = JSON.parse(localStorage.getItem("favChannels") || "[]");
    setFavList(stored);
    setIsFav(stored.includes(key));
  }, [channelId, title]);

  const toggleFav = useCallback(() => {
    const key = channelId || title || "";
    if (!key) return;
    setFavList(prev => {
      const next = prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key];
      localStorage.setItem("favChannels", JSON.stringify(next));
      setIsFav(next.includes(key));
      return next;
    });
  }, [channelId, title]);

  /* ── Catchup helper ─────────────────── */
  const catchupDayDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - catchupDay);
    return d;
  }, [catchupDay]);

  const catchupDayLabel = (offset: number) => {
    if (offset === 0) return "Bugün";
    if (offset === 1) return "Dün";
    const d = new Date(); d.setDate(d.getDate() - offset);
    return d.toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" });
  };

  const startCatchup = () => {
    const start = new Date(catchupDayDate);
    start.setHours(catchupHour, catchupMin, 0, 0);
    if (onCatchup) {
      onCatchup(start, 120);
    } else {
      const v = videoRef.current;
      if (v && !isLive) {
        const now = Date.now() / 1000;
        const then = start.getTime() / 1000;
        const diff = now - then;
        if (diff > 0 && diff < (v.duration || 0)) v.currentTime = diff;
      }
    }
    setActivePanel(null);
  };

  /* ── EPG mock schedule ─────────────── */
  const epgSlots = useMemo(() => {
    const now = new Date();
    const h = now.getHours();
    const base = new Date(now); base.setMinutes(0, 0, 0);
    const slots = [];
    for (let i = -2; i <= 6; i++) {
      const start = new Date(base.getTime() + i * 60 * 60 * 1000);
      const end   = new Date(base.getTime() + (i + 1) * 60 * 60 * 1000);
      const isCurrent = start.getHours() === h;
      const fmtTime = (d: Date) => d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      slots.push({ start, end, label: fmtTime(start) + " – " + fmtTime(end), isCurrent });
    }
    return slots;
  }, []);

  /* ── Quality helpers ───────────────── */
  const QUALITY_PRESETS = [
    { label: "1080p", height: 1080 },
    { label: "720p",  height: 720  },
    { label: "480p",  height: 480  },
    { label: "360p",  height: 360  },
  ];

  const findLevelByHeight = (target: number) => {
    if (levels.length === 0) return -1;
    let best = 0, bestDiff = Math.abs((levels[0].height || 0) - target);
    for (let i = 1; i < levels.length; i++) {
      const diff = Math.abs((levels[i].height || 0) - target);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    return best;
  };

  const qualityLabel = quality === -1
    ? "Oto"
    : ((levels[quality]?.height || "?") + "p");

  const bandwidthMbps = hlsRef.current?.bandwidthEstimate
    ? (hlsRef.current.bandwidthEstimate / 1e6).toFixed(1) + " Mbps"
    : null;

  /* ── Related channels ─────────────── */
  const relatedChannels = useMemo(() => {
    if (!allChannels || allChannels.length === 0) return [];
    const currentGroup = allChannels.find(c => c.id === (channelId || "") || c.name === title)?.group;
    const same = currentGroup ? allChannels.filter(c => c.group === currentGroup && c.name !== title) : [];
    return same.length >= 4 ? same.slice(0, 8) : allChannels.filter(c => c.name !== title).slice(0, 8);
  }, [allChannels, channelId, title]);

  /* ── Multi Screen logic ────────────── */
  const startMultiScreen = useCallback(() => {
    const currentCh: SimpleChannel = {
      id: channelId || title || "", name: title || "Aktif Kanal",
      logo: picon || "", group: "", url: src,
    };
    const extras = relatedChannels.slice(0, 3);
    const slots = [currentCh, ...extras].slice(0, 4);
    while (slots.length < 4) slots.push(extras[slots.length % Math.max(extras.length,1)] || currentCh);
    setMultiSlots(slots.slice(0, 4));
    setMultiFocus(0);
    setMultiActive(true);
    setActivePanel(null);
  }, [channelId, title, picon, src, relatedChannels]);

  const stopMultiScreen = useCallback(() => {
    multiHlsRefs.current.forEach(h => { try { h?.destroy(); } catch {} });
    multiHlsRefs.current = [null,null,null,null];
    setMultiActive(false);
  }, []);

  useEffect(() => {
    if (!multiActive || multiSlots.length === 0) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    multiSlots.forEach((ch, i) => {
      const t = setTimeout(() => {
        const video = multiVideoRefs.current[i];
        if (!video || !ch.url) return;
        try { multiHlsRefs.current[i]?.destroy(); } catch {}
        if (Hls.isSupported()) {
          const h = new Hls({ enableWorker: false, maxBufferLength: 10, maxMaxBufferLength: 20, liveDurationInfinity: true });
          h.loadSource(ch.url);
          h.attachMedia(video);
          multiHlsRefs.current[i] = h;
        } else {
          video.src = ch.url;
        }
        video.muted = (i !== multiFocus);
        video.play().catch(() => {});
      }, i * 400);
      timers.push(t);
    });
    return () => {
      timers.forEach(clearTimeout);
      multiHlsRefs.current.forEach(h => { try { h?.destroy(); } catch {} });
      multiHlsRefs.current = [null,null,null,null];
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [multiActive, multiSlots]);

  useEffect(() => {
    if (!multiActive) return;
    multiVideoRefs.current.forEach((v, i) => { if (v) v.muted = (i !== multiFocus); });
  }, [multiFocus, multiActive]);

  /* ── Auto-focus container on mount (TV / keyboard mode) ── */
  useEffect(() => {
    const t = setTimeout(() => containerRef.current?.focus(), 200);
    return () => clearTimeout(t);
  }, []);

  /* ── Keyboard ─────────────────────── */
  const handleKey = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    const v = videoRef.current; if (!v) return;
    if ((e.target as HTMLElement).tagName==="INPUT") return;
    resetHide();

    /* ── TV remote: panel/escape ── */
    if (e.key === "Escape" || e.key === "Backspace") {
      e.preventDefault();
      if (activePanel) { setActivePanel(null); return; }
      if (showSettings) { setShowSettings(false); return; }
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      return;
    }

    switch (e.key) {
      /* ── Play / Pause ── */
      case " ": case "k": case "Enter":
      case "MediaPlayPause": case "MediaPlay": case "MediaPause":
        e.preventDefault(); togglePlay(); break;

      /* ── Stop ── */
      case "MediaStop":
        e.preventDefault(); { if (!v.paused) { v.pause(); } } break;

      /* ── Seek ── */
      case "ArrowRight":
        e.preventDefault(); skip(skipInterval); break;
      case "ArrowLeft":
        e.preventDefault(); skip(-skipInterval); break;
      case "MediaFastForward":
        e.preventDefault(); skip(30); break;
      case "MediaRewind":
        e.preventDefault(); skip(-10); break;

      /* ── Volume (TV D-pad Up/Down) ── */
      case "ArrowUp":
        e.preventDefault(); { const nv=clamp(v.volume+0.1); v.volume=nv; setVolume(nv); if(v.muted){v.muted=false;setMuted(false);} flashVol(); break; }
      case "ArrowDown":
        e.preventDefault(); { const nv=clamp(v.volume-0.1); v.volume=nv; setVolume(nv); flashVol(); break; }

      /* ── Channel Up / Down (TV remote CH+/CH-) ── */
      case "MediaTrackNext": case "PageDown": case "ChannelDown":
        e.preventDefault(); if (onNext) onNext(); break;
      case "MediaTrackPrevious": case "PageUp": case "ChannelUp":
        e.preventDefault(); if (onPrev) onPrev(); break;

      /* ── Mute ── */
      case "m": case "M": toggleMute(); break;

      /* ── Fullscreen ── */
      case "f": case "F": toggleFS(); break;

      /* ── Loop ── */
      case "l": case "L": setLoop(l=>!l); break;

      /* ── Speed ── */
      case ">": case ".": stepSpeed(1);  break;
      case "<": case ",": stepSpeed(-1); break;

      /* ── Zoom ── */
      case "+": case "=": setZoom(zoom+0.1); break;
      case "-":           setZoom(zoom-0.1); break;

      /* ── Jump ── */
      case "0": v.currentTime=0; break;
      case "1": case "2": case "3": case "4": case "5":
      case "6": case "7": case "8": case "9":
        if (isFinite(v.duration)) v.currentTime=v.duration*(parseInt(e.key)/10); break;
    }
  }, [resetHide, zoom, skipInterval, activePanel, showSettings, onNext, onPrev]);

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className={cn("relative bg-black rounded-2xl overflow-hidden select-none outline-none flex items-center justify-center", className)}
      onMouseMove={resetHide}
      onMouseEnter={()=>setControls(true)}
      onMouseLeave={()=>{ if (playing) setControls(false); }}
      onClick={() => { togglePlay(); setShowAspectMenu(false); setShowQualityMenu(false); }}
      onKeyDown={handleKey}
      onDoubleClick={e=>{ e.stopPropagation(); toggleFS(); }}
    >
      {/* ── Video ──────────────────── */}
      <video
        ref={videoRef}
        className={cn("transition-all duration-200",
          aspect==="original" && "w-full h-full object-contain",
          aspect==="16:9"     && "w-full h-full object-fill",
          aspect==="4:3"      && "h-full object-fill",
          aspect==="full"     && "w-full h-full object-fill",
        )}
        style={{
          filter: videoFilter,
          transform: videoTransform,
          transformOrigin: "center",
          ...(aspect === "4:3" && { aspectRatio: "4/3", width: "auto", maxWidth: "none" }),
        }}
        poster={poster} playsInline preload="auto"
      />

      {/* ── Screenshot flash ───────── */}
      {screenshot && (
        <div className="absolute inset-0 pointer-events-none z-40">
          <div className="absolute inset-0 border-4 border-white animate-ping" style={{animationDuration:"0.3s"}} />
        </div>
      )}

      {/* ── Loading ────────────────── */}
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none z-10">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-accent animate-spin"/>
            <div className="absolute inset-0 rounded-full border border-accent/20 animate-ping"/>
          </div>
        </div>
      )}

      {/* ── Error ──────────────────── */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 gap-4 z-10">
          <AlertCircle className="w-12 h-12 text-red-400"/>
          <div className="text-center">
            <p className="text-white font-semibold">Yayın yüklenemedi</p>
            <p className="text-white/40 text-sm mt-1">Bağlantınızı kontrol edin</p>
          </div>
          <button onClick={e => {
            e.stopPropagation(); retryCount.current=0; setError(false); setLoading(true);
            hlsRef.current?.destroy(); hlsRef.current=null;
            const v=videoRef.current; if (!v) return;
            if (Hls.isSupported()) {
              hlsRef.current = buildHls(v);
            } else { v.load(); setTimeout(()=>v.play().catch(()=>{}),500); }
          }} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent/20 border border-accent/40 text-accent font-semibold hover:bg-accent/30">
            <RotateCcw className="w-4 h-4"/> Tekrar Dene
          </button>
        </div>
      )}

      {/* ── Flashes ────────────────── */}
      <Flash dir="left"  show={skipLeft}  />
      <Flash dir="right" show={skipRight} />

      {/* ── Toasts ─────────────────── */}
      <VolToast   volume={volume} muted={muted} show={showVol && !showSpeed} />
      <SpeedToast speed={speed}               show={showSpeed} />
      <ZoomToast  zoom={zoom}                  show={showZoom} />
      <TimerToast left={timerLeft}             show={showTimer} />

      {/* ══ MULTI SCREEN OVERLAY ═══════════════ */}
      {multiActive && (
        <div className="absolute inset-0 z-40 bg-black flex flex-col" onClick={e => e.stopPropagation()}>
          {/* Grid */}
          <div className={"flex-1 grid gap-0.5 p-0.5 " + (multiSlots.length <= 2 ? "grid-cols-2 grid-rows-1" : "grid-cols-2 grid-rows-2")}>
            {multiSlots.map((ch, i) => (
              <div key={ch.id + i}
                onClick={() => setMultiFocus(i)}
                className={"relative overflow-hidden cursor-pointer transition-all duration-200 " + (i === multiFocus ? "ring-2 ring-accent ring-inset" : "ring-1 ring-white/10 ring-inset")}>
                <video
                  ref={el => { multiVideoRefs.current[i] = el; }}
                  className="w-full h-full object-contain bg-black"
                  playsInline
                  muted={i !== multiFocus}
                  autoPlay
                />
                {/* Slot overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none"/>
                {/* Focus badge */}
                {i === multiFocus && (
                  <div className="absolute top-2 left-2 flex items-center gap-1 bg-accent/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                    <Volume2 className="w-2.5 h-2.5"/> SES
                  </div>
                )}
                {/* Channel info */}
                <div className="absolute bottom-0 inset-x-0 px-2 py-1.5 flex items-center gap-1.5">
                  {ch.logo ? (
                    <img src={ch.logo} alt={ch.name} className="w-6 h-5 object-contain rounded shrink-0 opacity-90"/>
                  ) : (
                    <Tv2 className="w-4 h-4 text-white/40 shrink-0"/>
                  )}
                  <span className="text-white text-[11px] font-medium truncate">{ch.name}</span>
                </div>
                {/* Make primary button on hover */}
                {i !== multiFocus && (
                  <div className="absolute top-2 right-2 opacity-0 hover:opacity-100 transition-opacity"
                    onClick={e => { e.stopPropagation(); if (onChannelChange) { onChannelChange(ch); stopMultiScreen(); } }}>
                    <button className="bg-black/60 hover:bg-accent/80 text-white text-[10px] px-2 py-1 rounded-lg flex items-center gap-1 transition-colors">
                      <Maximize2 className="w-3 h-3"/> Tam Ekran
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {/* Bottom bar */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-black/80 border-t border-white/10 shrink-0">
            <button onClick={stopMultiScreen}
              className="flex items-center gap-1.5 text-white/60 hover:text-white text-sm transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10">
              <X className="w-4 h-4"/> Kapat
            </button>
            <p className="text-white/30 text-xs">Sesi geçirmek için ekrana tıkla · Tam ekran için "Tam Ekran"a tıkla</p>
            <button
              onClick={() => { if (onChannelChange) { onChannelChange(multiSlots[multiFocus]); } stopMultiScreen(); }}
              className="flex items-center gap-1.5 text-accent hover:text-white text-sm transition-colors px-3 py-1.5 rounded-lg hover:bg-accent/20">
              <Maximize2 className="w-4 h-4"/> Ana Ekrana Al
            </button>
          </div>
        </div>
      )}

      {/* ── PiP placeholder ────────── */}
      {pip && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/70 pointer-events-none">
          <div className="text-center">
            <PictureInPicture2 className="w-12 h-12 text-accent mx-auto mb-2"/>
            <p className="text-white/60 text-sm">Küçük Ekran Modu</p>
          </div>
        </div>
      )}

      {/* ── Big play ────────────────── */}
      {!playing && !loading && !error && !pip && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-20 h-20 rounded-full bg-black/50 border-2 border-white/20 flex items-center justify-center backdrop-blur-sm">
            <Play className="w-9 h-9 text-white fill-white ml-1"/>
          </div>
        </div>
      )}

      {/* ── Settings ───────────────── */}
      {showSettings && (
        <SettingsMenu
          pane={settingsPane} setPane={setSettingsPane}
          speed={speed} setSpeed={setSpeed}
          quality={quality} setQuality={setQuality} levels={levels}
          audioTrack={audioTrack} setAudioTrack={setAudioTrack} audioTracks={audioTracks}
          subtitleTrack={subtitleTrack} setSubtitleTrack={setSubTrack} subtitleTracks={subtitleTracks}
          subtitleDelay={subtitleDelay} setSubtitleDelay={setSubtitleDelay}
          aspect={aspect} setAspect={setAspect}
          loop={loop} toggleLoop={()=>setLoop(l=>!l)}
          brightness={brightness} setBrightness={setBrightness}
          contrast={contrast} setContrast={setContrast}
          saturation={saturation} setSaturation={setSaturation}
          timer={timer} setTimer={setTimer} timerLeft={timerLeft}
          audioBoost={audioBoost} setAudioBoost={setAudioBoost}
          compressor={compressor} setCompressor={setCompressor}
          audioDelay={audioDelay} setAudioDelay={setAudioDelay}
          skipInterval={skipInterval} setSkipInterval={setSkipInterval}
          onScreenshot={takeScreenshot}
        />
      )}

      {/* ══ FEATURE PANELS ════════════ */}
      {activePanel && (
        <div className="absolute inset-0 z-[28] flex flex-col" onClick={() => setActivePanel(null)}>
          <div className="absolute inset-0 bg-black/65 backdrop-blur-[3px]"/>
          <div className="relative mt-auto" onClick={e => e.stopPropagation()}>
            <div className="bg-[#0d0d0f]/98 border-t border-white/12 rounded-t-2xl shadow-2xl overflow-hidden" style={{maxHeight:"72%"}}>

              {/* Panel Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-white/3">
                <div className="flex items-center gap-2.5">
                  {activePanel === "fav"     && <Heart      className="w-4.5 h-4.5 text-red-400"/>}
                  {activePanel === "epg"     && <CalendarDays className="w-4.5 h-4.5 text-emerald-400"/>}
                  {activePanel === "lang"    && <Languages  className="w-4.5 h-4.5 text-purple-400"/>}
                  {activePanel === "multi"   && <Grid2X2    className="w-4.5 h-4.5 text-orange-400"/>}
                  <span className="text-white font-semibold text-sm">
                    {activePanel === "fav"     && "Favoriler"}
                    {activePanel === "epg"     && "Program Rehberi"}
                    {activePanel === "lang"    && "Dil & Altyazı"}
                    {activePanel === "multi"   && "Çoklu Ekran"}
                  </span>
                  {activePanel === "fav" && title && (
                    <span className="text-white/35 text-xs truncate max-w-[140px]">— {title}</span>
                  )}
                </div>
                <button onClick={() => setActivePanel(null)}
                  className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
                  <X className="w-3.5 h-3.5 text-white/70"/>
                </button>
              </div>

              <div className="overflow-y-auto scrollbar-thin" style={{maxHeight:"calc(72vh - 3.5rem)"}}>

                {/* ─── FAV PANEL ─────────────────── */}
                {activePanel === "fav" && (
                  <div className="p-4 space-y-3">
                    {/* Toggle current channel */}
                    <button onClick={toggleFav}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border transition-all"
                      style={{background: isFav ? "rgba(239,68,68,0.12)" : "rgba(255,255,255,0.06)",
                              borderColor: isFav ? "rgba(239,68,68,0.35)" : "rgba(255,255,255,0.10)"}}>
                      {picon && (
                        <img src={picon} alt={title||""} className="w-12 h-8 object-contain rounded-lg bg-black/40"
                          onError={e=>{(e.target as HTMLImageElement).style.display="none"}}/>
                      )}
                      <div className="flex-1 text-left min-w-0">
                        <p className="text-white font-semibold text-sm truncate">{title || "Kanal"}</p>
                        <p className="text-white/40 text-xs">{isFav ? "Favorilerden kaldır" : "Favorilere ekle"}</p>
                      </div>
                      <Heart className={"w-6 h-6 transition-all " + (isFav ? "fill-red-500 text-red-500 scale-110" : "text-white/30")}/>
                    </button>

                    {/* Favorites list */}
                    {favList.filter(k => k !== (channelId || title || "")).length > 0 ? (
                      <div>
                        <p className="text-white/35 text-[11px] uppercase tracking-wider mb-2 px-1">Kayıtlı Favoriler</p>
                        <div className="space-y-1">
                          {favList.filter(k => k !== (channelId || title || "")).map(key => {
                            const ch = allChannels?.find(c => c.id === key || c.name === key);
                            const displayName = ch?.name || key;
                            return (
                              <button key={key}
                                onClick={() => { if (ch && onChannelChange) { onChannelChange(ch); setActivePanel(null); } }}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/8 transition-colors text-left group">
                                {ch?.logo ? (
                                  <img src={ch.logo} alt={displayName} className="w-10 h-7 object-contain rounded bg-black/30 opacity-80"/>
                                ) : (
                                  <div className="w-10 h-7 rounded bg-white/8 flex items-center justify-center">
                                    <Tv2 className="w-3.5 h-3.5 text-white/30"/>
                                  </div>
                                )}
                                <span className="flex-1 text-sm text-white/75 group-hover:text-white transition-colors truncate">{displayName}</span>
                                {ch && onChannelChange && <ChevronRight className="w-3.5 h-3.5 text-white/25 group-hover:text-white/60"/>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      !isFav && <p className="text-center text-white/25 text-sm py-6">Henüz favori eklenmedi</p>
                    )}
                  </div>
                )}


                {/* ─── EPG PANEL ─────────────────── */}
                {activePanel === "epg" && (
                  <div className="space-y-0">
                    {/* Tab switcher */}
                    <div className="flex border-b border-white/8">
                      <button
                        onClick={() => setEpgTab("program")}
                        className={"flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all " +
                          (epgTab === "program"
                            ? "border-emerald-400 text-emerald-400"
                            : "border-transparent text-white/40 hover:text-white/70")}>
                        <CalendarDays className="w-3.5 h-3.5"/>Program Rehberi
                      </button>
                      <button
                        onClick={() => setEpgTab("catchup")}
                        className={"flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all " +
                          (epgTab === "catchup"
                            ? "border-blue-400 text-blue-400"
                            : "border-transparent text-white/40 hover:text-white/70")}>
                        <Clock className="w-3.5 h-3.5"/>Geri İzle
                      </button>
                    </div>

                    {/* Program Rehberi tab */}
                    {epgTab === "program" && (
                      <div className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-white font-semibold text-sm">{title || "Kanal"}</p>
                            <p className="text-white/35 text-xs">{new Date().toLocaleDateString("tr-TR", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}</p>
                          </div>
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"/>
                            <span className="text-emerald-400 text-xs font-semibold">CANLI</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          {epgSlots.map((slot, i) => (
                            <div key={i}
                              className={"flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all " +
                                (slot.isCurrent
                                  ? "bg-emerald-500/15 border border-emerald-500/30"
                                  : "bg-white/4 border border-white/6 opacity-70")}>
                              <span className={"font-mono text-[11px] shrink-0 " + (slot.isCurrent ? "text-emerald-400" : "text-white/35")}>{slot.label.split(" – ")[0]}</span>
                              <div className="flex-1 min-w-0">
                                <p className={"text-xs truncate " + (slot.isCurrent ? "text-white font-semibold" : "text-white/50")}>
                                  {slot.isCurrent ? (title ? "⬤ " + title + " — Yayın Devam Ediyor" : "⬤ Yayın Devam Ediyor") : "Program Bilgisi Bekleniyor"}
                                </p>
                              </div>
                              {slot.isCurrent && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-400 font-bold shrink-0">ŞİMDİ</span>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-white/4 border border-white/8">
                          <CalendarDays className="w-3.5 h-3.5 text-white/30 mt-0.5 shrink-0"/>
                          <p className="text-white/30 text-xs leading-relaxed">
                            EPG verisi sağlayıcı tarafından sunulmaktadır. Tam program bilgisi için sağlayıcınızın EPG kaynağını yapılandırın.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Geri İzle tab */}
                    {epgTab === "catchup" && (
                      <div className="p-4 space-y-4">
                        <div className="flex items-center gap-2 px-1">
                          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"/>
                          <span className="text-white/60 text-xs">{title || "Kanal"} — Zaman Kaydırma</span>
                        </div>
                        <div>
                          <p className="text-white/40 text-[11px] uppercase tracking-wider mb-2">Gün Seçin</p>
                          <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
                            {[0,1,2,3,4,5,6].map(d => (
                              <button key={d} onClick={() => setCatchupDay(d)}
                                className={"px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 " +
                                  (catchupDay === d
                                    ? "bg-blue-500/90 text-white shadow-[0_0_10px_rgba(59,130,246,0.5)]"
                                    : "bg-white/8 text-white/60 hover:bg-white/15 border border-white/10")}>
                                {catchupDayLabel(d)}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-white/40 text-[11px] uppercase tracking-wider mb-2">Saat Seçin</p>
                          <div className="grid grid-cols-6 gap-1.5">
                            {[6,8,10,12,14,16,18,20,21,22,23,0].map(h => (
                              <button key={h} onClick={() => setCatchupHour(h)}
                                className={"py-2 rounded-xl text-xs font-mono font-semibold transition-all " +
                                  (catchupHour === h
                                    ? "bg-blue-500/90 text-white"
                                    : "bg-white/8 text-white/55 hover:bg-white/15 border border-white/8")}>
                                {String(h).padStart(2,"0")}:00
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/8 border border-blue-500/20">
                          <Clock className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0"/>
                          <p className="text-blue-300/70 text-xs leading-relaxed">
                            Geri izleme sağlayıcı desteğine bağlıdır. Seçilen saate atlanır veya zaman kaydırma akışı başlatılır.
                          </p>
                        </div>
                        <button onClick={startCatchup}
                          className="w-full py-3 rounded-xl bg-blue-500/90 hover:bg-blue-500 text-white font-semibold text-sm transition-all active:scale-[0.98] shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                          {catchupDayLabel(catchupDay)} {String(catchupHour).padStart(2,"0")}:00 — İzlemeye Başla
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* ─── LANG PANEL ────────────────── */}
                {activePanel === "lang" && (
                  <div className="p-4 space-y-5">
                    {/* Audio tracks */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AudioLines className="w-4 h-4 text-purple-400"/>
                        <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Ses Dili</p>
                      </div>
                      {audioTracks.length === 0 ? (
                        <p className="text-white/25 text-sm px-1">Bu akış için ses dili bilgisi yok</p>
                      ) : (
                        <div className="space-y-1">
                          {audioTracks.map((t, i) => (
                            <button key={i} onClick={() => { if (hlsRef.current) hlsRef.current.audioTrack = i; setAudioTrackState(i); }}
                              className={"w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all " +
                                (audioTrack === i
                                  ? "bg-purple-500/15 border-purple-500/35 text-purple-300"
                                  : "bg-white/5 border-white/8 text-white/60 hover:bg-white/10")}>
                              <Globe className="w-3.5 h-3.5"/>
                              <span className="flex-1 text-sm text-left">{t.name || ("Ses " + (i+1))}</span>
                              {audioTrack === i && <Check className="w-3.5 h-3.5 text-purple-400"/>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Subtitle tracks */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Subtitles className="w-4 h-4 text-purple-400"/>
                        <p className="text-white/70 text-xs font-semibold uppercase tracking-wider">Altyazı</p>
                      </div>
                      {subtitleTracks.length === 0 ? (
                        <p className="text-white/25 text-sm px-1">Bu akış için altyazı yok</p>
                      ) : (
                        <div className="space-y-1">
                          {[{name:"Kapalı", id:-1} as {name:string;id:number}, ...subtitleTracks.map((t,i)=>({name:t.name||("Altyazı "+(i+1)),id:i}))].map(t => (
                            <button key={t.id} onClick={() => { if (hlsRef.current) hlsRef.current.subtitleTrack = t.id; setSubTrackState(t.id); }}
                              className={"w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all " +
                                (subtitleTrack === t.id
                                  ? "bg-purple-500/15 border-purple-500/35 text-purple-300"
                                  : "bg-white/5 border-white/8 text-white/60 hover:bg-white/10")}>
                              <Subtitles className="w-3.5 h-3.5"/>
                              <span className="flex-1 text-sm text-left">{t.name}</span>
                              {subtitleTrack === t.id && <Check className="w-3.5 h-3.5 text-purple-400"/>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ─── MULTI PANEL ───────────────── */}
                {activePanel === "multi" && (
                  <div className="p-4 space-y-4">
                    {/* Activate multi-screen */}
                    <div className="rounded-2xl overflow-hidden border border-orange-500/25 bg-orange-500/5">
                      <div className="px-4 pt-4 pb-3">
                        <div className="flex items-center gap-2 mb-1">
                          <Grid2X2 className="w-4 h-4 text-orange-400"/>
                          <p className="text-white font-semibold text-sm">Çoklu Ekran</p>
                        </div>
                        <p className="text-white/40 text-xs leading-relaxed">
                          Aynı anda 4 kanal izle. Bir ekrana tıklayarak sesi o kanala geçir, "Ana Ekrana Al" ile tam ekran yap.
                        </p>
                      </div>
                      <button onClick={() => { startMultiScreen(); }}
                        className="w-full py-3 bg-orange-500/80 hover:bg-orange-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2">
                        <Grid2X2 className="w-4 h-4"/> Çoklu Ekranı Başlat
                      </button>
                    </div>

                    {/* Related channels */}
                    {relatedChannels.length > 0 && (
                      <div>
                        <p className="text-white/35 text-[11px] uppercase tracking-wider mb-2">Aynı Kategorideki Kanallar</p>
                        <div className="grid grid-cols-2 gap-2">
                          {relatedChannels.slice(0, 6).map(ch => (
                            <button key={ch.id} onClick={() => { if (onChannelChange) { onChannelChange(ch); setActivePanel(null); } }}
                              className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/8 hover:bg-white/12 hover:border-white/20 transition-all text-left group">
                              {ch.logo ? (
                                <img src={ch.logo} alt={ch.name} className="w-10 h-7 object-contain rounded bg-black/30 shrink-0 opacity-80 group-hover:opacity-100"/>
                              ) : (
                                <div className="w-10 h-7 rounded bg-white/8 flex items-center justify-center shrink-0">
                                  <Tv2 className="w-3.5 h-3.5 text-white/25"/>
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-white/70 group-hover:text-white transition-colors font-medium truncate">{ch.name}</p>
                                <p className="text-[10px] text-white/30 truncate">{ch.group}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══ CONTROLS ══════════════════ */}
      <div className={cn(
        "absolute inset-0 flex flex-col justify-between transition-opacity duration-300 z-10",
        controls && !pip ? "opacity-100" : "opacity-0 pointer-events-none"
      )} onClick={e=>e.stopPropagation()}>

        {/* Top bar */}
        <div className="bg-gradient-to-b from-black/80 to-transparent px-4 pt-3 pb-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {isLive && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/90 text-white text-[11px] font-bold uppercase tracking-widest shrink-0">
                <Radio className="w-3 h-3 animate-pulse"/> Canlı
              </span>
            )}
            {title && <span className="text-white font-semibold text-base drop-shadow truncate">{title}</span>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {audioBoost > 100 && (
              <span className="text-[10px] px-2 py-0.5 rounded-lg bg-green-500/20 border border-green-500/30 text-green-400 font-bold">
                {audioBoost}%
              </span>
            )}
            {speed !== 1 && (
              <button onClick={e=>{e.stopPropagation();setSpeed(1);}}
                className="flex items-center gap-1 text-accent text-xs font-bold bg-accent/15 border border-accent/30 px-2.5 py-1 rounded-lg hover:bg-accent/25 transition-colors">
                <Gauge className="w-3 h-3"/>{speed}x
              </button>
            )}
            {loop && <Repeat className="w-3.5 h-3.5 text-accent"/>}
            {timer>0&&timerLeft>0 && (
              <span className="flex items-center gap-1 text-orange-400 text-xs">
                <Timer className="w-3 h-3"/>{fmt(timerLeft)}
              </span>
            )}
            {/* Settings – top right */}
            <IBtn onClick={e=>{e.stopPropagation();setShowSettings(s=>!s);setSettingsPane("root");setShowAspectMenu(false);setActivePanel(null);}} title="Ayarlar"
              active={showSettings} className="w-9 h-9">
              <Settings className="w-4.5 h-4.5"/>
            </IBtn>
          </div>
        </div>

        {/* Bottom */}
        <div className="bg-gradient-to-t from-black/92 via-black/50 to-transparent px-3 pb-3 pt-10 space-y-2">
          {!isLive && (
            <SeekBar current={current} duration={duration} buffered={buffered} onSeek={seekTo}/>
          )}
          <div className="flex items-center gap-1">
            {picon && (
              <div className="shrink-0 w-14 h-10 rounded-xl overflow-hidden bg-black/50 border border-white/15 flex items-center justify-center mr-1">
                <img src={picon} alt={title||""} className="w-full h-full object-contain p-1"
                  onError={e=>{(e.target as HTMLImageElement).style.display="none";}} />
              </div>
            )}
            {onPrev && <IBtn onClick={()=>onPrev()} title="Önceki" className="w-10 h-10"><SkipBack className="w-5 h-5"/></IBtn>}
            <IBtn onClick={togglePlay} title={playing?"Duraklat (K)":"Oynat (K)"} className="w-11 h-11">
              {playing?<Pause className="w-6 h-6 fill-white"/>:<Play className="w-6 h-6 fill-white ml-0.5"/>}
            </IBtn>
            {onNext && <IBtn onClick={()=>onNext()} title="Sonraki" className="w-10 h-10"><SkipForward className="w-5 h-5"/></IBtn>}
            {!isLive && <>
              <IBtn onClick={()=>skip(-skipInterval)} title={skipInterval+"s Geri (←)"} className="w-10 h-10"><SkipBack className="w-5 h-5"/></IBtn>
              <IBtn onClick={()=>skip(skipInterval)}  title={skipInterval+"s İleri (→)"} className="w-10 h-10"><SkipForward className="w-5 h-5"/></IBtn>
            </>}
            {/* Speed step */}
            <IBtn onClick={()=>stepSpeed(-1)} title="Yavaşlat (,)" className="w-8 h-8">
              <span className="text-[11px] font-bold">-</span><Gauge className="w-2.5 h-2.5 ml-0.5"/>
            </IBtn>
            <IBtn onClick={()=>stepSpeed(1)}  title="Hızlan (.)"  className="w-8 h-8">
              <Gauge className="w-2.5 h-2.5 mr-0.5"/><span className="text-[11px] font-bold">+</span>
            </IBtn>
            {!isLive ? (
              <span className="text-white/55 text-sm font-mono tabular-nums px-1">{fmt(current)} / {fmt(duration)}</span>
            ) : (
              <span className="flex items-center gap-1.5 text-red-400 text-sm font-semibold px-1">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"/>CANLI
              </span>
            )}
            <div className="flex-1"/>
            {/* Feature icons – beside aspect ratio */}
            <IBtn onClick={e=>{e.stopPropagation();setActivePanel(p=>p==="fav"?null:"fav");setShowSettings(false);setShowAspectMenu(false);}}
              title="Favoriler" active={activePanel==="fav"} className="w-9 h-9">
              <Heart className={"w-4 h-4 transition-all " + (isFav ? "fill-red-500 text-red-500" : "")}/>
            </IBtn>
            <IBtn onClick={e=>{e.stopPropagation();setActivePanel(p=>p==="epg"?null:"epg");setShowSettings(false);setShowAspectMenu(false);}}
              title="Program Rehberi / Geri İzle" active={activePanel==="epg"||activePanel==="catchup"} className="w-9 h-9">
              <CalendarDays className="w-4 h-4"/>
            </IBtn>
            <IBtn onClick={e=>{e.stopPropagation();setActivePanel(p=>p==="lang"?null:"lang");setShowSettings(false);setShowAspectMenu(false);}}
              title="Dil & Altyazı" active={activePanel==="lang"} className="w-9 h-9">
              <Languages className="w-4 h-4"/>
            </IBtn>
            <IBtn onClick={e=>{e.stopPropagation();setActivePanel(p=>p==="multi"?null:"multi");setShowSettings(false);setShowAspectMenu(false);}}
              title="Çoklu Ekran" active={activePanel==="multi"} className="w-9 h-9">
              <Grid2X2 className="w-4 h-4"/>
            </IBtn>
            {/* Quality */}
            <div className="relative">
              <button
                title="Görüntü Kalitesi"
                onClick={e => { e.stopPropagation(); setShowQualityMenu(s => !s); setShowAspectMenu(false); setShowSettings(false); setActivePanel(null); }}
                className={cn(
                  "flex items-center gap-1 h-10 px-2 rounded-lg transition-all duration-150 active:scale-90",
                  quality !== -1
                    ? "text-accent bg-accent/15"
                    : "text-white/70 hover:text-white hover:bg-white/15"
                )}>
                <Monitor className="w-4 h-4"/>
                <span className="text-[11px] font-bold leading-none">{qualityLabel}</span>
              </button>
              {showQualityMenu && (
                <div className="absolute bottom-12 right-0 bg-black/93 border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-30 min-w-[210px] backdrop-blur-sm"
                  onClick={e => e.stopPropagation()}>
                  <div className="px-3 pt-3 pb-2 border-b border-white/8">
                    <p className="text-white/50 text-[11px] uppercase tracking-wider">Görüntü Kalitesi</p>
                    {bandwidthMbps && (
                      <p className="text-white/30 text-[10px] mt-0.5 flex items-center gap-1">
                        <Wifi className="w-2.5 h-2.5"/> Bant genişliği: {bandwidthMbps}
                      </p>
                    )}
                  </div>
                  <div className="py-1.5">
                    {/* Auto */}
                    <button
                      onClick={e => { e.stopPropagation(); setQuality(-1); setShowQualityMenu(false); }}
                      className={"w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors " +
                        (quality === -1
                          ? "text-accent bg-accent/10"
                          : "text-white/75 hover:bg-white/8")}>
                      <Zap className="w-3.5 h-3.5 shrink-0"/>
                      <span className="flex-1 text-left font-medium">Otomatik</span>
                      {quality === -1 && <Check className="w-3.5 h-3.5 text-accent"/>}
                      {quality === -1 && bandwidthMbps && (
                        <span className="text-white/30 text-[10px]">{bandwidthMbps}</span>
                      )}
                    </button>
                    <div className="mx-3 my-1 border-t border-white/8"/>
                    {/* Fixed presets */}
                    {QUALITY_PRESETS.map(preset => {
                      const idx = levels.length > 0 ? findLevelByHeight(preset.height) : -2;
                      const actualHeight = idx >= 0 && levels[idx] ? levels[idx].height : null;
                      const isSelected = quality !== -1 && actualHeight === (levels[quality]?.height);
                      const mbps = idx >= 0 && levels[idx]?.bitrate
                        ? (levels[idx].bitrate / 1e6).toFixed(1) + " Mbps"
                        : null;
                      return (
                        <button key={preset.label}
                          onClick={e => {
                            e.stopPropagation();
                            if (idx >= 0) setQuality(idx);
                            setShowQualityMenu(false);
                          }}
                          className={"w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors " +
                            (isSelected
                              ? "text-accent bg-accent/10"
                              : "text-white/75 hover:bg-white/8")}>
                          <Monitor className="w-3.5 h-3.5 shrink-0"/>
                          <span className="flex-1 text-left font-medium">{preset.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-accent"/>}
                          {mbps && !isSelected && <span className="text-white/25 text-[10px]">{mbps}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            {/* Aspect Ratio */}
            <div className="relative">
              <button
                title="En-Boy Oranı"
                onClick={e => { e.stopPropagation(); setShowAspectMenu(s => !s); setShowSettings(false); setShowQualityMenu(false); }}
                className={cn(
                  "flex items-center gap-1 h-10 px-2 rounded-lg transition-all duration-150 active:scale-90",
                  aspect !== "original"
                    ? "text-accent bg-accent/15"
                    : "text-white/70 hover:text-white hover:bg-white/15"
                )}>
                <LayoutTemplate className="w-4 h-4" />
                <span className="text-[11px] font-bold leading-none">{aspect === "original" ? "Ort" : aspect}</span>
              </button>
              {showAspectMenu && (
                <div
                  className="absolute bottom-12 right-0 bg-black/93 border border-white/10 rounded-2xl overflow-hidden shadow-2xl z-30 min-w-[190px] backdrop-blur-sm"
                  onClick={e => e.stopPropagation()}>
                  <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-white/30 border-b border-white/8">
                    En-Boy Oranı
                  </p>
                  {ASPECTS.map(opt => (
                    <button key={opt.v}
                      onClick={e => { e.stopPropagation(); setAspect(opt.v); setShowAspectMenu(false); }}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 hover:bg-white/10 transition-colors",
                        aspect === opt.v && "bg-accent/8"
                      )}>
                      <div className="text-left">
                        <p className={cn("font-bold text-sm", aspect === opt.v ? "text-accent" : "text-white")}>{opt.l}</p>
                        <p className="text-[10px] text-white/30 mt-0.5">{opt.sub}</p>
                      </div>
                      {aspect === opt.v && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {/* Fullscreen */}
            <IBtn onClick={toggleFS} title={fullscreen?"Küçült (F)":"Tam Ekran (F)"} className="w-10 h-10">
              {fullscreen?<Minimize className="w-5 h-5"/>:<Maximize className="w-5 h-5"/>}
            </IBtn>
          </div>
        </div>
      </div>
    </div>
  );
}
