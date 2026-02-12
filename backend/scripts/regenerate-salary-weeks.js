/**
 * Regenerate ALL salary history with correct week numbers and dates
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

// Helper to get ISO week number
function getWeekNumber(date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

// Helper to get date for a specific week number
function getDateForWeek(weekNumber, year) {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const daysToAdd = (weekNumber - 1) * 7;
  const weekStart = new Date(jan1);
  weekStart.setDate(jan1.getDate() + daysToAdd);

  // Adjust to Monday of that week
  const dayOfWeek = weekStart.getDay();
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  weekStart.setDate(weekStart.getDate() + diff);

  return weekStart;
}

async function regenerateAllWeeks() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected\n");

    // DELETE ALL existing salary history
    console.log("🗑️  Deleting all existing salary history...");
    const deleteResult = await SalaryHistory.deleteMany({});
    console.log(`   Deleted: ${deleteResult.deletedCount} records\n`);

    const categories = [
      "Web Development",
      "Mobile Development",
      "DevOps",
      "Data Science",
      "Machine Learning",
      "Cloud Computing",
      "Cybersecurity",
      "Backend Development",
      "Frontend Development",
      "Full Stack Development",
    ];

    const experienceLevels = [
      "Entry",
      "Junior",
      "Mid",
      "Senior",
      "Lead",
      "Principal",
    ];

    const baseSalary = {
      Entry: 60000,
      Junior: 75000,
      Mid: 100000,
      Senior: 135000,
      Lead: 165000,
      Principal: 190000,
    };

    const categoryMultiplier = {
      "Web Development": 1.0,
      "Mobile Development": 1.05,
      DevOps: 1.15,
      "Data Science": 1.25,
      "Machine Learning": 1.3,
      "Cloud Computing": 1.2,
      Cybersecurity: 1.18,
      "Backend Development": 1.08,
      "Frontend Development": 0.95,
      "Full Stack Development": 1.1,
    };

    const currentWeek = getWeekNumber(new Date());
    const currentYear = new Date().getFullYear(); // Use current year dynamically

    console.log(`📅 Current week: Week ${currentWeek}, ${currentYear}`);
    console.log(
      `📊 Generating last 52 weeks of data with realistic trends...\n`
    );

    let totalCreated = 0;

    // Generate data for last 52 weeks (1 year) to support all time period options
    for (let i = 51; i >= 0; i--) {
      const weekNum = currentWeek - i;
      const targetYear = weekNum <= 0 ? currentYear - 1 : currentYear;
      const adjustedWeekNum = weekNum <= 0 ? 52 + weekNum : weekNum;
      const weekDate = getDateForWeek(adjustedWeekNum, targetYear);

      if (i % 5 === 0 || i <= 3) {
        // Show progress every 5 weeks + last 3 weeks
        console.log(
          `Week ${adjustedWeekNum} (${targetYear}): ${
            weekDate.toISOString().split("T")[0]
          }`
        );
      }

      for (const category of categories) {
        for (const level of experienceLevels) {
          const base = baseSalary[level];
          const multiplier = categoryMultiplier[category] || 1.0;

          // Add realistic growth trend: ~0.2% per week (10% annual growth)
          const weekGrowth = 1 + 0.002 * (52 - i); // More recent = higher salary

          // Add random market fluctuation: ±3%
          const randomFluctuation = 0.97 + Math.random() * 0.06;

          const avgSalary = Math.round(
            base * multiplier * weekGrowth * randomFluctuation
          );
          const minSalary = Math.round(avgSalary * 0.75);
          const maxSalary = Math.round(avgSalary * 1.4);

          await SalaryHistory.create({
            jobTitle: `${category} - ${level}`,
            category: category,
            experienceLevel: level,
            salaryData: {
              min: minSalary,
              max: maxSalary,
              average: avgSalary,
              currency: "USD",
            },
            recordDate: weekDate,
            weekNumber: adjustedWeekNum,
            year: targetYear,
            dataPoints: 1,
          });

          totalCreated++;
        }
      }
    }

    console.log(`\n✅ Created ${totalCreated} salary records`);
    console.log(
      `   Weeks: ${currentWeek - 51} to ${currentWeek} (last 52 weeks)`
    );
    console.log(`   Categories: ${categories.length}`);
    console.log(`   Experience levels: ${experienceLevels.length}`);
    console.log(
      `   Records per week: ${
        categories.length * experienceLevels.length
      } = 60\n`
    );

    await mongoose.disconnect();
    console.log("✅ Done! Refresh your browser to see updated data.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

regenerateAllWeeks();
