// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
  // Vercelの実行環境はESM専用パッケージのrequire()に対応しないため、jsdomをビルドに含める
  transpilePackages: ['isomorphic-dompurify', 'jsdom'],
  images: {
    unoptimized: true,
  },
}

export default nextConfig
