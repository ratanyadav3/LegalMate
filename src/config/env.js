import "dotenv/config";

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set");
}

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI,
};
