import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

async function quickCheck() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const count = await SalaryHistory.countDocuments();
    console.log(`\n📊 Total salary records: ${count}`);

    if (count === 0) {
      console.log("❌ NO DATA! Run: npm run regenerate-weeks\n");
      process.exit(1);
    }

    const latest = await SalaryHistory.findOne().sort({ recordDate: -1 });
    console.log(
      `📅 Latest: Week ${latest.weekNumber}, ${latest.year} - ${
        latest.recordDate.toISOString().split("T")[0]
      }`
    );

    const categories = await SalaryHistory.distinct("category");
    console.log(`📂 Categories: ${categories.length}`);

    const sample = await SalaryHistory.find({
      category: "Full Stack Development",
    })
      .sort({ recordDate: -1 })
      .limit(3);
    console.log(`\n📝 Sample (Full Stack):`);
    sample.forEach((s) => {
      console.log(
        `   Week ${s.weekNumber}: ${s.experienceLevel} - $${s.salaryData.average}`
      );
    });

    console.log("\n✅ Data looks good!\n");

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

quickCheck();
