/**
 * Append Aliyun OSS on-the-fly resize + WebP conversion parameters
 * so high-res PNG/JPG uploads (~1.8MB) drop to ~150KB WebP in grids.
 */
export function ossImageUrl(
  url?: string,
  width = 960,
  quality = 82
): string {
  if (!url) return "";
  if (url.includes("x-oss-process=")) return url;

  try {
    const parsed = new URL(url);
    if (!parsed.hostname.endsWith(".aliyuncs.com")) {
      return url;
    }
    const lowerPath = parsed.pathname.toLowerCase();
    if (lowerPath.endsWith(".svg") || lowerPath.endsWith(".gif")) {
      return url;
    }
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}x-oss-process=image/resize,w_${width},m_lfit/format,webp/quality,q_${quality}`;
  } catch {
    return url;
  }
}
