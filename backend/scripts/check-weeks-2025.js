import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

async function checkWeeks() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const weeks = await SalaryHistory.aggregate([
      { $match: { year: 2025 } },
      {
        $group: {
          _id: { week: "$weekNumber", year: "$year" },
          count: { $sum: 1 },
          minDate: { $min: "$recordDate" },
          maxDate: { $max: "$recordDate" },
        },
      },
      { $sort: { "_id.week": 1 } },
    ]);

    console.log(
      `\n📅 Weeks in database for 2025 (Total: ${weeks.length} weeks):\n`
    );
    weeks.forEach((w) => {
      console.log(
        `Week ${w._id.week}: ${w.count} records (${
          w.minDate.toISOString().split("T")[0]
        })`
      );
    });

    // Check what the current week is
    const getWeekNumber = (date) => {
      const d = new Date(
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
      );
      const dayNum = d.getUTCDay() || 7;
      d.setUTCDate(d.getUTCDate() + 4 - dayNum);
      const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
      return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    };

    const currentWeek = getWeekNumber(new Date());
    console.log(`\n🗓️  Current week: Week ${currentWeek}, 2025`);

    const hasCurrentWeek = weeks.find((w) => w._id.week === currentWeek);
    if (hasCurrentWeek) {
      console.log(
        `✅ Current week data exists (${hasCurrentWeek.count} records)`
      );
    } else {
      console.log(`❌ Current week data MISSING!`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

checkWeeks();
