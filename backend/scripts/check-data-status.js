/**
 * Show current data status in the database
 * Quick overview of News, Jobs, and Salary data
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import mongoose from "mongoose";
import TechNews from "../models/TechNews.model.js";
import JobSalary from "../models/JobSalary.model.js";
import SalaryHistory from "../models/SalaryHistory.model.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, "..", ".env") });

await mongoose.connect(process.env.MONGODB_URI);

console.log("📊 SmartGuide Data Status\n");
console.log("=".repeat(60));

// ============ NEWS STATUS ============
console.log("\n📰 TECH NEWS:");
const newsCount = await TechNews.countDocuments();
const latestNews = await TechNews.findOne().sort({ publishedAt: -1 });
const oldestNews = await TechNews.findOne().sort({ publishedAt: 1 });

console.log(`   Total Articles: ${newsCount}`);
if (latestNews) {
  const hoursAgo = Math.round(
    (Date.now() - new Date(latestNews.publishedAt).getTime()) / (1000 * 60 * 60)
  );
  console.log(`   Latest Article: "${latestNews.title}"`);
  console.log(`   Published: ${hoursAgo} hours ago`);
}
if (oldestNews) {
  const daysOld = Math.round(
    (Date.now() - new Date(oldestNews.publishedAt).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  console.log(`   Oldest Article: ${daysOld} days old`);
}

const newsByCategory = await TechNews.aggregate([
  { $group: { _id: "$category", count: { $sum: 1 } } },
  { $sort: { count: -1 } },
]);

console.log("   By Category:");
newsByCategory.forEach((cat) => {
  console.log(`      - ${cat._id}: ${cat.count} articles`);
});

// ============ JOB LISTINGS STATUS ============
console.log("\n💼 JOB LISTINGS:");
const jobsCount = await JobSalary.countDocuments();
const latestJob = await JobSalary.findOne().sort({ fetchedAt: -1 });
const oldestJob = await JobSalary.findOne().sort({ fetchedAt: 1 });

console.log(`   Total Jobs: ${jobsCount}`);
if (latestJob) {
  const hoursAgo = Math.round(
    (Date.now() - new Date(latestJob.fetchedAt).getTime()) / (1000 * 60 * 60)
  );
  console.log(
    `   Latest Job: "${latestJob.jobTitle}" at ${
      latestJob.company?.name || "Unknown"
    }`
  );
  console.log(`   Fetched: ${hoursAgo} hours ago`);
}
if (oldestJob) {
  const daysOld = Math.round(
    (Date.now() - new Date(oldestJob.fetchedAt).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  console.log(`   Oldest Job: ${daysOld} days old`);
}

const jobsByCategory = await JobSalary.aggregate([
  { $group: { _id: "$category", count: { $sum: 1 } } },
  { $sort: { count: -1 } },
]);

console.log("   By Category:");
jobsByCategory.forEach((cat) => {
  console.log(`      - ${cat._id}: ${cat.count} jobs`);
});

const avgSalary = await JobSalary.aggregate([
  {
    $group: {
      _id: null,
      avgMin: { $avg: "$salaryRange.min" },
      avgMax: { $avg: "$salaryRange.max" },
    },
  },
]);

if (avgSalary.length > 0) {
  const avg = avgSalary[0];
  console.log(
    `   Average Salary Range: ₹${Math.round(avg.avgMin).toLocaleString(
      "en-IN"
    )} - ₹${Math.round(avg.avgMax).toLocaleString("en-IN")}`
  );
}

// ============ SALARY TRENDS STATUS ============
console.log("\n📊 SALARY TRENDS:");
const salaryCount = await SalaryHistory.countDocuments();
const latestSalary = await SalaryHistory.findOne().sort({ recordDate: -1 });

console.log(`   Total Records: ${salaryCount}`);
if (latestSalary) {
  console.log(
    `   Latest: Week ${latestSalary.weekNumber}, ${latestSalary.year}`
  );
  console.log(
    `   Category: ${latestSalary.category} - ${latestSalary.experienceLevel}`
  );
  console.log(
    `   Avg Salary: $${latestSalary.salaryData.average.toLocaleString("en-US")}`
  );
}

// Get unique weeks
const weeks = await SalaryHistory.aggregate([
  {
    $group: {
      _id: { week: "$weekNumber", year: "$year" },
      count: { $sum: 1 },
    },
  },
  { $sort: { "_id.year": -1, "_id.week": -1 } },
]);

console.log(`   Weeks of Data: ${weeks.length}`);
if (weeks.length > 0) {
  console.log("   Recent Weeks:");
  weeks.slice(0, 5).forEach((w) => {
    console.log(
      `      - Week ${w._id.week}, ${w._id.year}: ${w.count} records`
    );
  });
}

// Categories and experience levels
const categories = await SalaryHistory.distinct("category");
const experienceLevels = await SalaryHistory.distinct("experienceLevel");

console.log(`   Categories: ${categories.length} (${categories.join(", ")})`);
console.log(
  `   Experience Levels: ${experienceLevels.length} (${experienceLevels.join(
    ", "
  )})`
);

// ============ RECOMMENDATIONS ============
console.log("\n💡 RECOMMENDATIONS:");

if (newsCount === 0) {
  console.log("   ⚠️  No news articles found. Run: npm run fetch-news-now");
} else if (latestNews) {
  const hoursAgo = Math.round(
    (Date.now() - new Date(latestNews.publishedAt).getTime()) / (1000 * 60 * 60)
  );
  if (hoursAgo > 24) {
    console.log(
      `   ⚠️  News is ${hoursAgo} hours old. Run: npm run fetch-news-now`
    );
  } else {
    console.log("   ✅ News is up to date");
  }
}

if (jobsCount === 0) {
  console.log(
    "   ⚠️  No job listings found. Run: npm run fetch-real-jobs OR npm run add-fresh-jobs"
  );
} else if (jobsCount < 10) {
  console.log(
    `   ⚠️  Only ${jobsCount} jobs in database. Consider running: npm run add-fresh-jobs`
  );
} else {
  console.log("   ✅ Job listings look good");
}

if (salaryCount === 0) {
  console.log("   ⚠️  No salary data found. Run: npm run update-salary");
} else if (weeks.length < 12) {
  console.log(
    `   ℹ️  Only ${weeks.length} weeks of salary data. Trends work better with 12+ weeks`
  );
} else {
  console.log("   ✅ Salary trends have sufficient data");
}

console.log("\n" + "=".repeat(60));
console.log("\n✅ Status check complete!");
console.log("\n💡 Quick Actions:");
console.log("   - Update all data: npm run update-all");
console.log("   - Update news: npm run fetch-news-now");
console.log("   - Update jobs: npm run fetch-real-jobs");
console.log("   - Add sample jobs: npm run add-fresh-jobs");
console.log("   - Update salary: npm run update-salary\n");

await mongoose.connection.close();
process.exit(0);
