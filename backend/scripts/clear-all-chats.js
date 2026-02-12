import mongoose from "mongoose";
import ChatHistory from "../models/ChatHistory.model.js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from root directory
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

async function clearAllChats() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

    if (!mongoUri) {
      console.log("❌ MongoDB URI not found in environment variables");
      console.log("💡 Please set MONGODB_URI in your .env file");
      return;
    }

    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    // Count existing chats
    const count = await ChatHistory.countDocuments();
    console.log(`\n📊 Found ${count} chat histories in database`);

    if (count === 0) {
      console.log("✅ No chats to delete");
      await mongoose.disconnect();
      return;
    }

    // Ask for confirmation
    console.log("\n⚠️  WARNING: This will delete ALL chat histories!");
    console.log("This action cannot be undone.\n");

    // Delete all chats
    const result = await ChatHistory.deleteMany({});
    console.log(
      `\n✅ Successfully deleted ${result.deletedCount} chat histories`
    );

    // Verify deletion
    const remainingCount = await ChatHistory.countDocuments();
    console.log(`📊 Remaining chats: ${remainingCount}`);

    await mongoose.disconnect();
    console.log("\n✅ Cleanup completed successfully");
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.disconnect();
  }
}

clearAllChats();
