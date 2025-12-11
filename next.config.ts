
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  webpack: (config) => {
    config.externals.push('livekit-server-sdk');
    return config;
  },
  experimental: {
    turbo: {
      rules: {
        '*.ts': {
          loaders: ['@swc/core/lib/index.js'],
          as: '*.js',
        },
      },
      externals: ['livekit-server-sdk'],
    },
  },
};

export default nextConfig;
