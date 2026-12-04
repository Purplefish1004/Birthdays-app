/** @type {import('next').NextConfig} */
const nextConfig = {
  // The floating dev badge sits exactly on top of the bottom tab bar.
  devIndicators: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
    ],
  },
};

export default nextConfig;
