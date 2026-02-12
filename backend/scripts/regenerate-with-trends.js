/**
 * Regenerate salary history with REALISTIC TRENDS
 * - Weekly variations (±2-5%)
 * - Gradual growth trend (+0.5% per week on average)
 * - Seasonal patterns
 * - Market fluctuations
 */

import dotenv from "dotenv";
import mongoose from "mongoose";
import SalaryHistory from "../models/SalaryHistory.model.js";

dotenv.config();

function getWeekNumber(date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function getDateForWeek(weekNumber, year) {
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const daysToAdd = (weekNumber - 1) * 7;
  const weekStart = new Date(jan1);
  weekStart.setDate(jan1.getDate() + daysToAdd);

  const dayOfWeek = weekStart.getDay();
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  weekStart.setDate(weekStart.getDate() + diff);

  return weekStart;
}

// Generate realistic salary with trends
function generateSalaryWithTrend(baseSalary, weekIndex, totalWeeks) {
  // 1. Growth trend: ~0.5% per week (6% per year compounded)
  const growthFactor = 1 + weekIndex * 0.005;

  // 2. Weekly random variation (±2-4%)
  const weeklyVariation = 1 + (Math.random() - 0.5) * 0.08;

  // 3. Seasonal pattern (hiring seasons have slight bumps)
  const seasonalBoost =
    Math.sin((weekIndex / totalWeeks) * Math.PI * 2) * 0.03 + 1;

  // 4. Market volatility (occasional spikes/dips)
  const volatility = Math.random() > 0.85 ? 1 + (Math.random() - 0.5) * 0.1 : 1;

  return Math.round(
    baseSalary * growthFactor * weeklyVariation * seasonalBoost * volatility
  );
}

async function regenerateWithTrends() {
  try {
    console.log("🔗 Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected\n");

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

    const baseSalaryByLevel = {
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
    const currentYear = 2025;
    const totalWeeks = 12;

    console.log(`📅 Current week: Week ${currentWeek}, ${currentYear}`);
    console.log(
      `📊 Generating last ${totalWeeks} weeks with REALISTIC TRENDS...\n`
    );

    let totalCreated = 0;

    // Generate data for last 12 weeks with trends
    for (let i = totalWeeks - 1; i >= 0; i--) {
      const weekNum = currentWeek - i;
      const weekDate = getDateForWeek(weekNum, currentYear);

      console.log(`Week ${weekNum}: ${weekDate.toISOString().split("T")[0]}`);

      for (const category of categories) {
        for (const level of experienceLevels) {
          const baseForLevel = baseSalaryByLevel[level];
          const multiplier = categoryMultiplier[category] || 1.0;
          const categoryBase = Math.round(baseForLevel * multiplier);

          // Apply trend to get this week's salary
          const trendedAvg = generateSalaryWithTrend(
            categoryBase,
            i,
            totalWeeks
          );
          const minSalary = Math.round(trendedAvg * 0.75);
          const maxSalary = Math.round(trendedAvg * 1.4);

          await SalaryHistory.create({
            jobTitle: `${category} - ${level}`,
            category: category,
            experienceLevel: level,
            salaryData: {
              min: minSalary,
              max: maxSalary,
              average: trendedAvg,
              currency: "USD",
            },
            recordDate: weekDate,
            weekNumber: weekNum,
            year: currentYear,
            dataPoints: 1,
          });

          totalCreated++;
        }
      }
    }

    console.log(
      `\n✅ Created ${totalCreated} salary records with realistic trends`
    );
    console.log(`   📈 Growth: ~0.5% per week (~6% annually)`);
    console.log(`   📊 Weekly variation: ±2-4%`);
    console.log(`   🌊 Seasonal patterns: Built in`);
    console.log(`   ⚡ Market volatility: Occasional spikes\n`);

    // Show sample trend
    console.log(`📝 Sample trend (Full Stack Development - Senior):`);
    const samples = await SalaryHistory.find({
      category: "Full Stack Development",
      experienceLevel: "Senior",
    }).sort({ weekNumber: 1 });

    samples.forEach((s) => {
      console.log(
        `   Week ${s.weekNumber}: $${s.salaryData.average.toLocaleString()}`
      );
    });

    await mongoose.disconnect();
    console.log("\n✅ Done! Refresh your browser to see trending data.");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
}

regenerateWithTrends();
