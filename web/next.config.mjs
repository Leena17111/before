export default {
  devIndicators: false,
  async rewrites() {
    if (process.env.VERCEL && !process.env.API_URL) return [];
    return [
      {
        source: "/service/:path*",
        destination:
          (process.env.API_URL || "http://127.0.0.1:8000") + "/:path*",
      },
    ];
  },
};
