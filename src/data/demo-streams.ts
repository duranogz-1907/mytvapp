export type StreamType = "hls" | "mp4";

export interface Channel {
  id: number;
  name: string;
  category: string;
  desc: string;
  img: string;
  streamUrl: string;
  streamType: StreamType;
  isLive: boolean;
}

export interface Movie {
  id: number;
  title: string;
  year: number;
  genre: string;
  duration: string;
  rating: string;
  img: string;
  streamUrl: string;
  streamType: StreamType;
  desc: string;
}

export interface Show {
  id: number;
  title: string;
  season: number;
  episodes: number;
  genre: string;
  img: string;
  streamUrl: string;
  streamType: StreamType;
  progress?: number;
  desc: string;
}

/* ─── LIVE CHANNELS ─────────────────────── */
export const DEMO_CHANNELS: Channel[] = [
  {
    id: 1, name: "Big Buck Bunny TV", category: "Animasyon", isLive: true,
    desc: "Canlı animasyon yayını",
    img: "https://images.unsplash.com/photo-1560505189-bc82a17277b0?w=800&h=450&fit=crop",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    streamType: "hls",
  },
  {
    id: 2, name: "Haber Kanalı", category: "Haber", isLive: true,
    desc: "Son dakika haberleri",
    img: "https://images.unsplash.com/photo-1495020689067-958852a7765e?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    streamType: "mp4",
  },
  {
    id: 3, name: "Spor Kanalı", category: "Spor", isLive: true,
    desc: "Canlı spor yayınları",
    img: "https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    streamType: "mp4",
  },
  {
    id: 4, name: "Belgesel Pro", category: "Belgesel", isLive: true,
    desc: "Doğa ve bilim belgeselleri",
    img: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    streamType: "mp4",
  },
  {
    id: 5, name: "Müzik Hits", category: "Müzik", isLive: true,
    desc: "En iyi müzik klipleri",
    img: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    streamType: "mp4",
  },
  {
    id: 6, name: "Sinema HD", category: "Sinema", isLive: true,
    desc: "HD film yayını",
    img: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    streamType: "mp4",
  },
  {
    id: 7, name: "Çizgi Film TV", category: "Çocuk", isLive: true,
    desc: "Çocuklar için eğlence",
    img: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=450&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    streamType: "mp4",
  },
  {
    id: 8, name: "Demo HLS", category: "Test", isLive: true,
    desc: "HLS test yayını",
    img: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&h=450&fit=crop",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    streamType: "hls",
  },
];

/* ─── MOVIES ────────────────────────────── */
export const DEMO_MOVIES: Movie[] = [
  {
    id: 1, title: "Büyük Buck Bunny", year: 2008, genre: "Animasyon", duration: "9 dk", rating: "8.1",
    desc: "Kötü kemirgenlerle karşılaşan sevecen bir tavşanın destansı hikâyesi.",
    img: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    streamType: "mp4",
  },
  {
    id: 2, title: "Filler Rüyası", year: 2006, genre: "Bilim Kurgu", duration: "11 dk", rating: "7.4",
    desc: "Açık kaynaklı animasyon filmi — gizemin peşinden giden bir yolculuk.",
    img: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    streamType: "mp4",
  },
  {
    id: 3, title: "Büyük Kaçış", year: 2012, genre: "Macera", duration: "5 dk", rating: "7.8",
    desc: "Macera dolu bir kaçış yolculuğu.",
    img: "https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    streamType: "mp4",
  },
  {
    id: 4, title: "Hız Yarışı", year: 2013, genre: "Aksiyon", duration: "6 dk", rating: "7.2",
    desc: "Sınırları zorlayan bir araba yarışı.",
    img: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    streamType: "mp4",
  },
  {
    id: 5, title: "Alev Gecesi", year: 2013, genre: "Gerilim", duration: "4 dk", rating: "6.9",
    desc: "Karanlığın içinde sönmez bir ateş.",
    img: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    streamType: "mp4",
  },
  {
    id: 6, title: "Eğlenceli Sürgün", year: 2013, genre: "Komedi", duration: "5 dk", rating: "7.5",
    desc: "Beklenmedik bir eğlence yolculuğu.",
    img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    streamType: "mp4",
  },
  {
    id: 7, title: "Özgür Yollar", year: 2013, genre: "Drama", duration: "6 dk", rating: "7.0",
    desc: "Sınırsız yollarda özgürlük arayışı.",
    img: "https://images.unsplash.com/photo-1500099817043-86d46000d58f?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    streamType: "mp4",
  },
  {
    id: 8, title: "Meltdown", year: 2013, genre: "Belgesel", duration: "4 dk", rating: "6.8",
    desc: "Çevre ve iklim üzerine çarpıcı bir belgesel.",
    img: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
    streamType: "mp4",
  },
];

/* ─── SHOWS ─────────────────────────────── */
export const DEMO_SHOWS: Show[] = [
  {
    id: 1, title: "Animasyon Dünyası", season: 1, episodes: 8, genre: "Animasyon", progress: 35,
    desc: "Nefes kesen animasyon karakterlerinin macerası.",
    img: "https://images.unsplash.com/photo-1560505189-bc82a17277b0?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    streamType: "mp4",
  },
  {
    id: 2, title: "Bilim Kurgu", season: 2, episodes: 12, genre: "Bilim Kurgu", progress: 68,
    desc: "Geleceğin karanlık derinliklerinde geçen bir seri.",
    img: "https://images.unsplash.com/photo-1535016120720-40c646be5580?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    streamType: "mp4",
  },
  {
    id: 3, title: "Aksiyon Serisi", season: 1, episodes: 6, genre: "Aksiyon",
    desc: "Kalp atışlarını yükseltecek bir aksiyon serisi.",
    img: "https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    streamType: "mp4",
  },
  {
    id: 4, title: "Hız ve Öfke", season: 3, episodes: 10, genre: "Drama", progress: 15,
    desc: "Şehrin altındaki yeraltı dünyasını keşfedin.",
    img: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    streamType: "mp4",
  },
  {
    id: 5, title: "Gece Ateşi", season: 1, episodes: 8, genre: "Gerilim",
    desc: "Karanliğin içinden gelen gerçeği arayan dedektif.",
    img: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    streamType: "mp4",
  },
  {
    id: 6, title: "Komedi Kulübü", season: 2, episodes: 20, genre: "Komedi", progress: 82,
    desc: "Her bölümde gülmekten kırıp geçirecek anlara hazır olun.",
    img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=900&fit=crop",
    streamUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    streamType: "mp4",
  },
];
