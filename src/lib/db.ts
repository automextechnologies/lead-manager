import mongoose from "mongoose";

const primaryUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/eldroplus";
const fallbackUri = "mongodb://127.0.0.1:27017/eldroplus";

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalWithMongoose = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
const cache = globalWithMongoose.mongooseCache ?? { conn: null, promise: null };
globalWithMongoose.mongooseCache = cache;

async function doConnect(uri: string, timeoutMs: number = 5000): Promise<typeof mongoose> {
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: timeoutMs,
  });
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = (async () => {
      try {
        const db = await doConnect(primaryUri, 4000);
        return db;
      } catch (err) {
        if (primaryUri !== fallbackUri) {
          console.warn("Primary MongoDB connection failed, falling back to local MongoDB:", (err as Error).message);
          return doConnect(fallbackUri, 5000);
        }
        throw err;
      }
    })();
  }

  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (err) {
    cache.promise = null;
    throw err;
  }
}
