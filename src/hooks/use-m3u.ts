import { useState, useEffect } from "react";
import { type M3UChannel } from "@/lib/m3u-parser";

const M3U_URL = "http://x1.vtpidd.net/get.php?username=Mft0524Hg&password=Dg24054gdk&type=m3u_plus&output=ts";
const PROXY   = "/api/m3u-proxy?url=" + encodeURIComponent(M3U_URL);

function toProxiedHls(url: string): string {
  if (!url) return url;
  try {
    const u    = new URL(url);
    const path = u.pathname;

    let hlsUrl: string;
    if (/\.(mkv|mp4|avi|mov|ts)(\?|$)/i.test(path)) {
      // VOD or TS — proxy as-is
      hlsUrl = url;
    } else if (path.startsWith("/live/") || path.startsWith("/movie/") || path.startsWith("/series/")) {
      // already has Xtream prefix
      hlsUrl = url.replace(/\.ts(\?|$)/, ".m3u8$1");
      if (!hlsUrl.includes(".m3u8")) hlsUrl = hlsUrl.replace(/(\?|$)/, ".m3u8$1");
    } else {
      // raw Xtream live channel: /user/pass/channelid → /live/user/pass/channelid.m3u8
      hlsUrl = u.protocol + "//" + u.hostname + (u.port ? ":" + u.port : "") + "/live" + path + ".m3u8";
    }

    return "/api/hls-proxy?url=" + encodeURIComponent(hlsUrl);
  } catch {
    return "/api/hls-proxy?url=" + encodeURIComponent(url);
  }
}

export type M3UState = {
  channels: M3UChannel[];
  loading: boolean;
  error: string | null;
};

export function useM3U(): M3UState {
  const [state, setState] = useState<M3UState>({ channels: [], loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ channels: [], loading: true, error: null });

    fetch(PROXY)
      .then(r => {
        if (!r.ok) return r.json().then(j => Promise.reject(new Error(j.error ?? "HTTP " + r.status)));
        return r.json() as Promise<{ channels: M3UChannel[] }>;
      })
      .then(data => {
        if (cancelled) return;
        const channels = (data.channels ?? []).map(c => ({
          ...c,
          url: toProxiedHls(c.url),
        }));
        setState({ channels, loading: false, error: null });
      })
      .catch(err => {
        if (cancelled) return;
        setState({ channels: [], loading: false, error: err.message });
      });

    return () => { cancelled = true; };
  }, []);

  return state;
}

export { M3U_URL };
