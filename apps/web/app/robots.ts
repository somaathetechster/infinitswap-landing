import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/kyc', '/account-recovery', '/payment-complete', '/api/'] },
    sitemap: 'https://www.infinitswap.ai/sitemap.xml',
  };
}
