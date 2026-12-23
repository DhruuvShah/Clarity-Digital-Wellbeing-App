import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from "mongoose";

let connectPromise: Promise<typeof mongoose> | null = null;

// A dropped wifi connection or a paused Atlas free-tier cluster should not
// take the whole desktop app down with it — the static frontend and
// /api/health must keep working either way. So this never throws; callers
// that need the database check isMongoConnected() and fail that one request
// with a 503 instead of the entire process crashing on startup.
export function connectMongo() {
  if (!connectPromise) {
    const uri = process.env.MONGO_DB_URI;
    if (!uri) {

      connectPromise = Promise.resolve(mongoose);
      return connectPromise;
    }
    connectPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000 })
      .catch((error) => {
        console.error("[Mongo] Connection failed:", error.message || error);
        return mongoose;
      });
  }
  return connectPromise;
}

export function isMongoConnected() {
  return !process.env.MONGO_DB_URI || mongoose.connection.readyState === 1;
}

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  profession: { type: String, default: "" },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  onboarded: { type: Boolean, default: false },
  createdAt: { type: Date, default: () => new Date() },
});

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

const browserTabSchema = new Schema(
  {
    name: String,
    url: String,
    iconUrl: String,
    timeSpentMs: { type: Number, default: 0 },
    // Actual bytes transferred for this domain, reported by the browser
    // extension (webRequest response sizes) — distinct from timeSpentMs,
    // which is a duration, not a data volume.
    dataUsageBytes: { type: Number, default: 0 },
    notifications: { type: Number, default: 0 },
    limitMs: Number,
  },
  { _id: false }
);

const appUsageSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: "Application" },
    iconUrl: { type: String, default: "" },
    timeSpentMs: { type: Number, default: 0 },
    // Time this app had at least one established network connection.
    // Not a byte count — see the "no admin" tracking decision: real
    // per-process byte counts on Windows require ETW kernel tracing,
    // which needs admin elevation. This is the safe, no-elevation signal.
    networkActiveMs: { type: Number, default: 0 },
    openCount: { type: Number, default: 0 },
    notifications: { type: Number, default: 0 },
    limitMs: Number,
    tabs: [browserTabSchema],
  },
  { _id: false }
);

const dailyUsageSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  dateKey: { type: String, required: true }, // YYYY-MM-DD, unique per user per day
  date: { type: String, required: true }, // display label, e.g. "Aug 13"
  fullDate: { type: Date, required: true },
  totalTimeMs: { type: Number, default: 0 },
  apps: [appUsageSchema],
  hours: { type: [Number], default: undefined },
  feelingLog: String,
  reports: [String],
});
dailyUsageSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

export type DailyUsageDoc = HydratedDocument<InferSchemaType<typeof dailyUsageSchema>>;
export const DailyUsageModel = mongoose.models.DailyUsage || mongoose.model("DailyUsage", dailyUsageSchema);
