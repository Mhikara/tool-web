export type DownloaderTool = {
  slug: string;
  title: string;
  description: string;
  tag: string;
  icon: string;
};

export const downloaderTools: DownloaderTool[] = [
  {
    slug: "twitter",
    title: "X/Twitter Downloader",
    description: "Download video dari postingan X/Twitter publik",
    tag: "MP4",
    icon: "𝕏",
  },
  {
    slug: "instagram",
    title: "Instagram",
    description: "Tampilkan embed resmi postingan/Reels publik",
    tag: "Embed",
    icon: "📷",
  },
  {
    slug: "tiktok",
    title: "TikTok",
    description: "Video, foto & audio",
    tag: "MP4/MP3/JPG",
    icon: "🎵",
  },
  {
    slug: "youtube",
    title: "YouTube",
    description: "Video & audio",
    tag: "MP4/MP3",
    icon: "▶️",
  },
  {
    slug: "spotify",
    title: "Spotify Downloader",
    description: "Tempel link track, dengar & unduh preview resmi 30 detik",
    tag: "MP3",
    icon: "🎧",
  },
  {
    slug: "facebook",
    title: "Facebook",
    description: "Download video & foto dari postingan publik",
    tag: "MP4/JPG",
    icon: "f",
  },
  {
    slug: "pinterest",
    title: "Pinterest",
    description: "Download video & gambar pin publik",
    tag: "MP4/JPG",
    icon: "P",
  },
  {
    slug: "reddit",
    title: "Reddit",
    description: "Download video & gambar postingan publik",
    tag: "MP4/JPG",
    icon: "R",
  },
  {
    slug: "soundcloud",
    title: "SoundCloud",
    description: "Putar track publik lewat pemutar embed resmi",
    tag: "Embed",
    icon: "☁",
  },
];

export function getDownloaderBySlug(slug: string) {
  return downloaderTools.find((t) => t.slug === slug);
}
