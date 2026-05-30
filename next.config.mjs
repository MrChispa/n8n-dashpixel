/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  env: {
    N8N_API_URL: process.env.N8N_API_URL,
    N8N_API_KEY: process.env.N8N_API_KEY,
    NEXT_PUBLIC_N8N_URL: process.env.NEXT_PUBLIC_N8N_URL,
  },
};
export default nextConfig;
