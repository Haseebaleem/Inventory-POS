// Vercel serverless entry: the same Express app as `npm start`, without listen().
import { createApp } from "../dist/app.js";
import { connectRedis } from "../dist/config/redis.js";

await connectRedis();
export default createApp();
