/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3'],
    outputFileTracingIncludes: {
      '/api/**': ['./data/**'],
      '/university/**': ['./data/**'],
      '/institution/**': ['./data/**'],
    },
  },
};

export default nextConfig;
