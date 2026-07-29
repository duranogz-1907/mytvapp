export interface M3UChannel {
  id: string;
  name: string;
  logo: string;
  group: string;
  url: string;
}

function attr(line: string, key: string): string {
  const re = new RegExp(key + '=["\']([^"\']*)["\']');
  const m = line.match(re);
  return m ? m[1] : "";
}

export function parseM3U(text: string): M3UChannel[] {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  const channels: M3UChannel[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("#EXTINF")) {
      const namePart = line.includes(",") ? line.slice(line.lastIndexOf(",") + 1).trim() : "";
      const logo  = attr(line, "tvg-logo");
      const group = attr(line, "group-title") || "Genel";
      const tvgName = attr(line, "tvg-name") || namePart;
      const id    = attr(line, "tvg-id") || String(channels.length + 1);
      const next  = lines[i + 1] ?? "";
      if (next && !next.startsWith("#")) {
        channels.push({ id, name: tvgName || namePart || `Kanal ${channels.length + 1}`, logo, group, url: next });
        i += 2;
        continue;
      }
    }
    i++;
  }
  return channels;
}
