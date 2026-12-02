import mongoose from "mongoose";

/**
 * Connects to MongoDB Atlas.
 *
 * The API stays usable without a database: until MONGODB_URI is set, routes
 * serve the sample data in src/data/sampleData.js.
 */
export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.warn("[db] MONGODB_URI is not set — serving sample data only.");
    return false;
  }

  try {
    await mongoose.connect(uri);
    console.log("[db] Connected to MongoDB Atlas.");
    return true;
  } catch (error) {
    console.error("[db] MongoDB connection failed:", error.message);
    return false;
  }
}

export function databaseStatus() {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
