/**
 * Fix year mismatch in SalaryHistory records
 * Updates records where year field doesn't match recordDate year
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

async function fixYearMismatch() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB Connected\n");

    console.log("🔍 Finding records with year mismatch...\n");

    // Find all records where year doesn't match recordDate year
    const mismatchedRecords = await SalaryHistory.find({});

    let fixCount = 0;
    let correctCount = 0;

    for (const record of mismatchedRecords) {
      const recordDateYear = record.recordDate.getFullYear();

      if (record.year !== recordDateYear) {
        console.log(
          `❌ Mismatch: Record says year ${record.year} but recordDate is ${
            record.recordDate.toISOString().split("T")[0]
          }`
        );

        // Update the year to match recordDate
        record.year = recordDateYear;
        await record.save();
        fixCount++;

        if (fixCount <= 5) {
          console.log(`   ✅ Fixed: Updated to year ${recordDateYear}`);
        }
      } else {
        correctCount++;
      }
    }

    if (fixCount > 5) {
      console.log(`   ... and ${fixCount - 5} more\n`);
    }

    console.log(`\n📊 SUMMARY:`);
    console.log(`   ✅ Fixed: ${fixCount} records`);
    console.log(`   ✓ Already correct: ${correctCount} records`);
    console.log(`   📝 Total: ${mismatchedRecords.length} records\n`);

    // Verify the fix
    console.log("🔍 Verifying fix...\n");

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

    console.log("📊 RECORDS BY YEAR (AFTER FIX):");
    byYear.forEach((y) => {
      console.log(`   ${y._id}: ${y.count} records`);
      console.log(
        `     Date range: ${y.minDate.toISOString().split("T")[0]} to ${
          y.maxDate.toISOString().split("T")[0]
        }`
      );
    });

    await mongoose.disconnect();
    console.log("\n✅ Disconnected");
    console.log(
      "🎉 Year mismatch fixed! The graph should now show correct data."
    );
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

fixYearMismatch();
