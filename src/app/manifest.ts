import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BA8AKA · 子谦的数字空间",
    short_name: "BA8AKA",
    description: "摄影、科技、乒乓球与业余无线电——BA8AKA 个人数字电台",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0a0c",
    theme_color: "#0a0a0c",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
