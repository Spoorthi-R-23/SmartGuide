/**
 * Manual trigger to update ALL data:
 * - Tech News
 * - Job Listings
 * - Salary Trends
 *
 * Use this for development testing or immediate updates
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import mongoose from "mongoose";
import TechNews from "../models/TechNews.model.js";
import JobSalary from "../models/JobSalary.model.js";
import SalaryHistory from "../models/SalaryHistory.model.js";
import { fetchLatestTechNews } from "../services/news.service.js";
import {
  fetchRealJobs,
  categorizeRealJob,
  extractExperienceLevel,
  extractSalary,
} from "../services/real-job-fetch.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from backend root directory
dotenv.config({ path: join(__dirname, "..", ".env") });

// Connect to MongoDB
await mongoose.connect(process.env.MONGODB_URI);

console.log("🚀 Updating ALL data (News + Jobs + Salary Trends)...\n");

// ============ 1. UPDATE TECH NEWS ============
console.log("📰 STEP 1: Updating Tech News...");
try {
  // Delete articles older than 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const deleteResult = await TechNews.deleteMany({
    publishedAt: { $lt: sevenDaysAgo },
  });

  console.log(`   🗑️  Deleted ${deleteResult.deletedCount} old articles`);

  // Fetch latest news
  const newsResult = await fetchLatestTechNews();
  console.log(
    `   ✅ Fetched ${newsResult.count} articles from ${newsResult.source}`
  );

  // Save new articles
  let savedCount = 0;
  for (const article of newsResult.articles) {
    try {
      const exists = await TechNews.findOne({ url: article.url });
      if (!exists) {
        await TechNews.create({
          title: article.title,
          description: article.description,
          url: article.url,
          imageUrl: article.imageUrl,
          source: article.source,
          publishedAt: article.publishedAt,
          category: article.category || "Other",
        });
        savedCount++;
      }
    } catch (err) {
      // Skip duplicates silently
    }
  }

  console.log(`   ✅ Saved ${savedCount} new articles`);
  console.log(`   📊 Total articles: ${await TechNews.countDocuments()}\n`);
} catch (error) {
  console.error(`   ❌ News update failed: ${error.message}\n`);
}

// ============ 2. UPDATE JOB LISTINGS ============
console.log("💼 STEP 2: Updating Job Listings...");
try {
  // Delete jobs older than 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const deleteResult = await JobSalary.deleteMany({
    fetchedAt: { $lt: sevenDaysAgo },
  });

  console.log(`   🗑️  Deleted ${deleteResult.deletedCount} old job listings`);

  // Fetch real jobs
  const queries = [
    "javascript developer",
    "react developer",
    "node.js developer",
    "python developer",
    "full stack developer",
    "frontend engineer",
    "backend engineer",
    "software engineer",
  ];

  const jobs = await fetchRealJobs(queries, 20);

  if (jobs.length === 0) {
    console.log("   ⚠️  No new jobs fetched (APIs might be rate-limited)");
  } else {
    let savedCount = 0;
    const USD_TO_INR = 83;

    for (const job of jobs) {
      try {
        const exists = await JobSalary.findOne({ sourceUrl: job.url });
        if (exists) continue;

        const salaryRange = extractSalary(job.salary, job.description);
        const minINR = Math.round(salaryRange.min * USD_TO_INR);
        const maxINR = Math.round(salaryRange.max * USD_TO_INR);

        await JobSalary.create({
          jobTitle: job.title,
          category: categorizeRealJob(job.title, job.description),
          company: {
            name: job.company,
            industry: "Technology",
          },
          location: {
            country: job.location.includes("Remote")
              ? "Remote"
              : "United States",
            city: job.location,
            remote: job.location.toLowerCase().includes("remote"),
          },
          employmentType: job.jobType,
          experienceLevel: extractExperienceLevel(job.title, job.description),
          salaryRange: {
            min: minINR,
            max: maxINR,
            currency: "INR",
            period: "yearly",
          },
          techStack: job.tags || [],
          requirements: [],
          benefits: [],
          sourceUrl: job.applyUrl,
          postedDate: job.publishedAt,
          fetchedAt: new Date(),
          trending: false,
        });
        savedCount++;
      } catch (err) {
        // Skip duplicates silently
      }
    }

    console.log(`   ✅ Saved ${savedCount} new job listings`);
  }

  console.log(`   📊 Total jobs: ${await JobSalary.countDocuments()}\n`);
} catch (error) {
  console.error(`   ❌ Job update failed: ${error.message}\n`);
}

// ============ 3. UPDATE SALARY TRENDS ============
console.log("📊 STEP 3: Updating Salary Trends...");
try {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentWeek = getWeekNumber(now);

  // Check if current week already has data
  const existingData = await SalaryHistory.countDocuments({
    year: currentYear,
    weekNumber: currentWeek,
  });

  if (existingData > 0) {
    console.log(
      `   ℹ️  Week ${currentWeek}, ${currentYear} already has ${existingData} records`
    );
    console.log("   💡 Salary trends are updated weekly on Sundays\n");
  } else {
    console.log(
      `   🆕 Creating salary records for Week ${currentWeek}, ${currentYear}...`
    );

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

    // Get previous week's data for trending
    const lastWeek = currentWeek - 1;
    const lastWeekYear = lastWeek < 1 ? currentYear - 1 : currentYear;
    const lastWeekNumber = lastWeek < 1 ? 52 : lastWeek;

    let totalRecordsCreated = 0;

    for (const category of categories) {
      for (const level of experienceLevels) {
        // Get previous week's salary for this category/level
        const previousData = await SalaryHistory.findOne({
          category,
          experienceLevel: level,
          year: lastWeekYear,
          weekNumber: lastWeekNumber,
        });

        let baseSalary;
        if (previousData) {
          // Apply trending logic: 0.5% weekly growth + variation
          const growthFactor = 1.005; // 0.5% weekly growth
          const variation = 0.98 + Math.random() * 0.04; // ±2% variation
          baseSalary =
            previousData.salaryData.average * growthFactor * variation;
        } else {
          // Generate new base salary if no previous data
          baseSalary = getBaseSalary(category, level);
        }

        const minSalary = Math.round(baseSalary * 0.85);
        const maxSalary = Math.round(baseSalary * 1.15);
        const avgSalary = Math.round(baseSalary);

        await SalaryHistory.create({
          category,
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
      }
    }

    console.log(
      `   ✅ Created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}\n`
    );
  }
} catch (error) {
  console.error(`   ❌ Salary trends update failed: ${error.message}\n`);
}

// ============ SUMMARY ============
console.log("📊 FINAL SUMMARY:");
console.log(`   📰 Total News Articles: ${await TechNews.countDocuments()}`);
console.log(`   💼 Total Job Listings: ${await JobSalary.countDocuments()}`);
console.log(
  `   📊 Total Salary Records: ${await SalaryHistory.countDocuments()}`
);
console.log("\n✅ All data updated successfully!");

await mongoose.connection.close();
process.exit(0);

// Helper functions
function getWeekNumber(date) {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}

function getBaseSalary(category, level) {
  const baseSalaries = {
    "Web Development": {
      Entry: 60000,
      Junior: 75000,
      Mid: 95000,
      Senior: 130000,
      Lead: 160000,
      Principal: 190000,
    },
    "Mobile Development": {
      Entry: 65000,
      Junior: 80000,
      Mid: 100000,
      Senior: 135000,
      Lead: 165000,
      Principal: 195000,
    },
    DevOps: {
      Entry: 70000,
      Junior: 85000,
      Mid: 110000,
      Senior: 145000,
      Lead: 175000,
      Principal: 205000,
    },
    "Data Science": {
      Entry: 75000,
      Junior: 90000,
      Mid: 115000,
      Senior: 150000,
      Lead: 180000,
      Principal: 210000,
    },
    "Machine Learning": {
      Entry: 80000,
      Junior: 95000,
      Mid: 120000,
      Senior: 160000,
      Lead: 190000,
      Principal: 220000,
    },
    "Cloud Computing": {
      Entry: 70000,
      Junior: 85000,
      Mid: 110000,
      Senior: 145000,
      Lead: 175000,
      Principal: 205000,
    },
    Cybersecurity: {
      Entry: 75000,
      Junior: 90000,
      Mid: 115000,
      Senior: 155000,
      Lead: 185000,
      Principal: 215000,
    },
    "Backend Development": {
      Entry: 65000,
      Junior: 80000,
      Mid: 100000,
      Senior: 135000,
      Lead: 165000,
      Principal: 195000,
    },
    "Frontend Development": {
      Entry: 60000,
      Junior: 75000,
      Mid: 95000,
      Senior: 130000,
      Lead: 160000,
      Principal: 190000,
    },
    "Full Stack Development": {
      Entry: 70000,
      Junior: 85000,
      Mid: 105000,
      Senior: 140000,
      Lead: 170000,
      Principal: 200000,
    },
  };

  return baseSalaries[category]?.[level] || 100000;
}
