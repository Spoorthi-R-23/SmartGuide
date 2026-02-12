/**
 * Generate salary data for current week
 * Run this script if current week data is missing
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

const getWeekNumber = (date) => {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

async function generateCurrentWeekSalary() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB Connected\n");

    const currentWeek = getWeekNumber(new Date());
    const currentYear = new Date().getFullYear();

    console.log(`📊 Current Week: Week ${currentWeek}, ${currentYear}\n`);

    // Check if data already exists
    const existingData = await SalaryHistory.countDocuments({
      weekNumber: currentWeek,
      year: currentYear,
    });

    if (existingData > 0) {
      console.log(
        `⚠️  Week ${currentWeek}, ${currentYear} already has ${existingData} records.`
      );
      console.log(
        "   If you want to regenerate, delete existing data first.\n"
      );
      process.exit(0);
    }

    console.log(`🚀 Generating salary data for Week ${currentWeek}...\n`);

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

    let totalRecordsCreated = 0;

    for (const category of categories) {
      for (const level of experienceLevels) {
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

        const base = baseSalary[level];
        const multiplier = categoryMultiplier[category] || 1.0;
        const avgSalary = Math.round(base * multiplier);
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
          recordDate: new Date(),
          weekNumber: currentWeek,
          year: currentYear,
          dataPoints: 1,
        });

        totalRecordsCreated++;
        process.stdout.write(`\r   Created: ${totalRecordsCreated}/60`);
      }
    }

    console.log(
      `\n\n✅ Successfully created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}`
    );
    console.log(
      `📊 Total salary records in database: ${await SalaryHistory.countDocuments()}\n`
    );

    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

generateCurrentWeekSalary();
