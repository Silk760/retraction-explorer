import { resolve } from 'path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3'],
    outputFileTracingIncludes: {
      '/api/search': ['./data/retraction-explorer.db'],
      '/api/map-data': ['./data/retraction-explorer.db'],
      '/api/universities/\\[id\\]': ['./data/retraction-explorer.db'],
      '/api/universities/\\[id\\]/retractions': ['./data/retraction-explorer.db'],
      '/api/institutions': ['./data/retraction-explorer.db'],
      '/api/institutions/\\[id\\]': ['./data/retraction-explorer.db'],
      '/api/retractions': ['./data/retraction-explorer.db'],
      '/api/stats/countries': ['./data/retraction-explorer.db'],
      '/api/stats/reasons': ['./data/retraction-explorer.db'],
      '/api/stats/timeline': ['./data/retraction-explorer.db'],
      '/university/\\[id\\]': ['./data/retraction-explorer.db'],
      '/institution/\\[id\\]': ['./data/retraction-explorer.db'],
    },
  },
};

export default nextConfig;
