import type { MetadataRoute } from 'next';

const ROOT = 'https://www.infinitswap.ai';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [
    ['', 1],
    ['/personal', 0.9],
    ['/business', 0.9],
    ['/developers', 0.9],
    ['/about', 0.6],
    ['/campusambassador', 0.5],
    ['/press', 0.5],
    ['/legal/privacy', 0.3],
    ['/legal/terms', 0.3],
    ['/legal/refund', 0.3],
  ];
  return pages.map(([path, priority]) => ({ url: ROOT + path, priority }));
}
