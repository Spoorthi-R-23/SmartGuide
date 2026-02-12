/**
 * Check what recordDates exist in SalaryHistory
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

async function checkRecordDates() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB Connected\n");

    // Get min and max recordDates
    const minDate = await SalaryHistory.findOne()
      .sort({ recordDate: 1 })
      .select("recordDate weekNumber year");
    const maxDate = await SalaryHistory.findOne()
      .sort({ recordDate: -1 })
      .select("recordDate weekNumber year");

    console.log("📅 RECORD DATE RANGE:");
    console.log(
      `   Oldest: ${minDate.recordDate.toISOString().split("T")[0]} (Week ${
        minDate.weekNumber
      }, ${minDate.year})`
    );
    console.log(
      `   Newest: ${maxDate.recordDate.toISOString().split("T")[0]} (Week ${
        maxDate.weekNumber
      }, ${maxDate.year})`
    );

    // Get count by year
    const byYear = await SalaryHistory.aggregate([
      {
        $group: {
          _id: "$year",
          count: { $sum: 1 },
          minDate: { $min: "$recordDate" },
          maxDate: { $max: "$recordDate" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    console.log("\n📊 RECORDS BY YEAR:");
    byYear.forEach((y) => {
      console.log(`   ${y._id}: ${y.count} records`);
      console.log(
        `     Date range: ${y.minDate.toISOString().split("T")[0]} to ${
          y.maxDate.toISOString().split("T")[0]
        }`
      );
    });

    // Get last 12 weeks
    const twelveWeeksAgo = new Date();
    twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 12 * 7);

    const recentCount = await SalaryHistory.countDocuments({
      recordDate: { $gte: twelveWeeksAgo },
    });

    console.log(
      `\n🔍 LAST 12 WEEKS (since ${
        twelveWeeksAgo.toISOString().split("T")[0]
      }):`
    );
    console.log(`   Records found: ${recentCount}`);

    // Get sample of recent records
    const recentSamples = await SalaryHistory.find({
      recordDate: { $gte: twelveWeeksAgo },
    })
      .sort({ recordDate: -1 })
      .limit(10)
      .select("recordDate weekNumber year category experienceLevel");

    console.log(`\n📝 SAMPLE OF RECENT RECORDS:`);
    recentSamples.forEach((r) => {
      console.log(
        `   ${r.recordDate.toISOString().split("T")[0]} - Week ${
          r.weekNumber
        }, ${r.year} - ${r.category} ${r.experienceLevel}`
      );
    });

    await mongoose.disconnect();
    console.log("\n✅ Disconnected");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

checkRecordDates();
