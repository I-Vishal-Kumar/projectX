/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  serverExternalPackages: [
    "@workspace/server",
    "@trpc/server",
    "mongoose",
    "mongodb",
    "sharp",
    "ioredis",
    "bull",
    "ws",
    "nodemailer",
    "bcryptjs",
    "jsonwebtoken",
    "diff",
  ],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Force native/Node.js packages to be external (pnpm symlinks break serverExternalPackages)
      const externalPackages = [
        "mongoose",
        "mongodb",
        "sharp",
        "ioredis",
        "bull",
        "ws",
        "nodemailer",
        "bcryptjs",
        "jsonwebtoken",
        "diff",
      ]
      config.externals = config.externals || []
      config.externals.push(({ request }, callback) => {
        if (externalPackages.some((pkg) => request === pkg || request?.startsWith(pkg + "/"))) {
          return callback(null, "commonjs " + request)
        }
        callback()
      })
    }
    return config
  },
}

export default nextConfig
