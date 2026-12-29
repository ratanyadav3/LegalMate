import "dotenv/config";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set");
}
if (!(process.env.JWT_SECRET?.length >= 32)) {
  throw new Error("JWT_SECRET is missing or too short");
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  isProduction: process.env.NODE_ENV === "production",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
};
