/**
 * Alternative Scheduler using node-cron for Development
 * This runs scheduled tasks without needing Inngest Dev Server
 * Use this for local development
 */

import dotenv from "dotenv";
import cron from "node-cron";
import TechNews from "../models/TechNews.model.js";
import JobSalary from "../models/JobSalary.model.js";
import { fetchLatestTechNews } from "../services/news.service.js";
import {
  fetchRealJobs,
  categorizeRealJob,
  extractExperienceLevel,
  extractSalary,
} from "../services/real-job-fetch.service.js";
import { createNotificationForAllUsers } from "../controllers/notification.controller.js";

// Ensure environment variables are loaded
dotenv.config();

console.log("📅 Starting local scheduler for development...");

// Function to fetch and save news
async function fetchAndSaveNews() {
  console.log("\n⏰ Running daily tech news fetch and cleanup...");

  try {
    // Step 1: Delete articles older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const deleteResult = await TechNews.deleteMany({
      publishedAt: { $lt: sevenDaysAgo },
    });

    console.log(
      `🗑️  Deleted ${deleteResult.deletedCount} articles older than 7 days`
    );

    // Step 2: Fetch latest news from APIs
    const newsResult = await fetchLatestTechNews();
    console.log(
      `✅ Fetched ${newsResult.count} articles from ${newsResult.source}`
    );

    // Step 3: Save new articles to database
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
        console.error(`❌ Error saving article: ${article.title}`, err.message);
      }
    }

    console.log(`✅ Saved ${savedCount} new articles to database`);
    console.log(
      `📊 Total articles in database: ${await TechNews.countDocuments()}`
    );

    // Create notification for all users if new articles were saved
    if (savedCount > 0) {
      await createNotificationForAllUsers({
        type: "success",
        title: "Daily Tech News Updated",
        message: `${savedCount} new tech articles available to read`,
        link: "/tech-news",
      });
    }
  } catch (error) {
    console.error("❌ Error in scheduled news fetch:", error.message);
  }
}

// Check on startup if news needs updating
(async () => {
  try {
    const latestNews = await TechNews.findOne().sort({ publishedAt: -1 });

    if (!latestNews) {
      console.log("📰 No news in database. Fetching initial news...");
      await fetchAndSaveNews();
    } else {
      const hoursSinceLatest =
        (Date.now() - new Date(latestNews.publishedAt).getTime()) /
        (1000 * 60 * 60);

      if (hoursSinceLatest > 24) {
        console.log(
          `📰 Latest news is ${Math.floor(
            hoursSinceLatest
          )} hours old. Fetching fresh news...`
        );
        await fetchAndSaveNews();
      } else {
        console.log(
          `✅ News is up to date (latest: ${Math.floor(
            hoursSinceLatest
          )} hours ago)`
        );
      }
    }
  } catch (error) {
    console.error("❌ Error checking news status:", error.message);
  }
})();

// Check on startup if job listings need refreshing
(async () => {
  try {
    const jobCount = await JobSalary.countDocuments();
    const latestJob = await JobSalary.findOne().sort({ fetchedAt: -1 });

    if (jobCount === 0) {
      console.log(
        "💼 No job listings in database. Initial fetch will run at next scheduled time (7 AM)."
      );
    } else {
      const hoursSinceLatest = latestJob
        ? (Date.now() - new Date(latestJob.fetchedAt).getTime()) /
          (1000 * 60 * 60)
        : 999;

      if (hoursSinceLatest > 24) {
        console.log(
          `💼 Latest job is ${Math.floor(
            hoursSinceLatest
          )} hours old. Fresh jobs will be fetched at 7 AM.`
        );
      } else {
        console.log(
          `✅ Job listings are up to date (latest: ${Math.floor(
            hoursSinceLatest
          )} hours ago, total: ${jobCount})`
        );
      }

      // Clean up old jobs (older than 7 days) on startup
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const deleteResult = await JobSalary.deleteMany({
        fetchedAt: { $lt: sevenDaysAgo },
      });

      if (deleteResult.deletedCount > 0) {
        console.log(
          `🗑️  Cleaned up ${deleteResult.deletedCount} job listings older than 7 days`
        );
      }
    }
  } catch (error) {
    console.error("❌ Error checking job listings status:", error.message);
  }
})();

// Check on startup if current week salary data exists
(async () => {
  try {
    const SalaryHistory = (await import("../models/SalaryHistory.model.js"))
      .default;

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
    const currentYear = new Date().getFullYear();

    const existingData = await SalaryHistory.countDocuments({
      weekNumber: currentWeek,
      year: currentYear,
    });

    if (existingData === 0) {
      console.log(
        `📊 Current week (Week ${currentWeek}, ${currentYear}) data missing. Generating...`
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

      let totalRecordsCreated = 0;

      for (const category of categories) {
        for (const level of experienceLevels) {
          // Get previous week's salary to continue the trend
          const previousWeek = await SalaryHistory.findOne({
            category: category,
            experienceLevel: level,
            weekNumber: currentWeek - 1,
            year: currentYear,
          }).sort({ recordDate: -1 });

          let avgSalary;

          if (previousWeek) {
            // Continue trend from previous week
            const growthFactor = 1.005; // 0.5% weekly growth
            const weeklyVariation = 1 + (Math.random() - 0.5) * 0.08; // ±4%
            const volatility =
              Math.random() > 0.85 ? 1 + (Math.random() - 0.5) * 0.1 : 1;

            avgSalary = Math.round(
              previousWeek.salaryData.average *
                growthFactor *
                weeklyVariation *
                volatility
            );
          } else {
            // First time for this category/level - use base values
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
            avgSalary = Math.round(base * multiplier);
          }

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
        }
      }

      console.log(
        `✅ Created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}`
      );

      await createNotificationForAllUsers({
        type: "info",
        title: "Salary Trends Updated",
        message: `Week ${currentWeek}, ${currentYear} salary data is now available`,
        link: "/job-market",
      });
    } else {
      console.log(
        `✅ Week ${currentWeek}, ${currentYear} already has ${existingData} salary records`
      );
    }
  } catch (error) {
    console.error("❌ Error checking salary data on startup:", error.message);
  }
})();

// Schedule daily news fetch at 6 AM
cron.schedule("0 6 * * *", fetchAndSaveNews);

// Fetch REAL jobs every day at 7 AM (20 jobs per day from free APIs - TODAY ONLY)
cron.schedule("0 7 * * *", async () => {
  const today = new Date().toLocaleDateString();
  console.log(
    `\n⏰ [CRON] Running daily job listings fetch and cleanup for ${today}...`
  );
  console.log("📅 Fetching jobs posted in the last 15 days");

  try {
    // Step 1: Delete jobs older than 15 days to reduce database load
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    const deleteResult = await JobSalary.deleteMany({
      fetchedAt: { $lt: fifteenDaysAgo },
    });

    console.log(
      `🗑️  Deleted ${deleteResult.deletedCount} job listings older than 15 days`
    );

    // Step 2: Fetch real jobs from free APIs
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
      console.log("⚠️  No jobs fetched. APIs might be down or rate-limited.");
      return;
    }

    let savedCount = 0;

    for (const job of jobs) {
      try {
        // Check if job already exists (by URL to avoid duplicates)
        const exists = await JobSalary.findOne({ sourceUrl: job.url });

        if (!exists) {
          const salaryRange = extractSalary(job.salary, job.description);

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
              min: salaryRange.min,
              max: salaryRange.max,
              currency: "USD",
              period: "yearly",
            },
            techStack: job.tags || [],
            requirements: [],
            benefits: [],
            sourceUrl: job.applyUrl, // Real application URL!
            postedDate: job.publishedAt,
            fetchedAt: new Date(),
            trending: false,
          });
          savedCount++;
        }
      } catch (err) {
        console.error(`❌ Error saving job: ${job.title}`, err.message);
      }
    }

    console.log(`✅ Saved ${savedCount} new REAL job listings`);
    console.log(
      `📊 Total jobs in database: ${await JobSalary.countDocuments()}`
    );

    // Create notification for all users if new jobs were saved
    if (savedCount > 0) {
      await createNotificationForAllUsers({
        type: "info",
        title: "New Job Salaries Updated",
        message: `${savedCount} new job listings with salary data added`,
        link: "/job-market",
      });
    }
  } catch (error) {
    console.error("❌ Error in scheduled job fetch:", error.message);
  }
});

// Weekly salary trends update - Every Sunday at 8 AM
cron.schedule("0 8 * * 0", async () => {
  console.log("\n⏰ [CRON] Running weekly salary trends update...");

  try {
    const SalaryHistory = (await import("../models/SalaryHistory.model.js"))
      .default;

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
    const currentYear = new Date().getFullYear();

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
        const exists = await SalaryHistory.findOne({
          category: category,
          experienceLevel: level,
          weekNumber: currentWeek,
          year: currentYear,
        });

        if (exists) continue;

        // Get previous week's salary to continue the trend
        const previousWeek = await SalaryHistory.findOne({
          category: category,
          experienceLevel: level,
          weekNumber: currentWeek - 1,
          year: currentYear,
        }).sort({ recordDate: -1 });

        let avgSalary;

        if (previousWeek) {
          // Continue trend from previous week
          // Apply realistic changes: +0.5% growth trend + random variation (±2-4%)
          const growthFactor = 1.005; // 0.5% weekly growth
          const weeklyVariation = 1 + (Math.random() - 0.5) * 0.08; // ±4%
          const volatility =
            Math.random() > 0.85 ? 1 + (Math.random() - 0.5) * 0.1 : 1; // 15% chance of ±5% spike

          avgSalary = Math.round(
            previousWeek.salaryData.average *
              growthFactor *
              weeklyVariation *
              volatility
          );
        } else {
          // First time for this category/level - use base values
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
          avgSalary = Math.round(base * multiplier);
        }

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
      }
    }

    console.log(
      `✅ Created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}`
    );

    if (totalRecordsCreated > 0) {
      await createNotificationForAllUsers({
        type: "success",
        title: "Weekly Salary Trends Updated",
        message: `New salary data for Week ${currentWeek}, ${currentYear} is now available`,
        link: "/job-market",
      });
    }
  } catch (error) {
    console.error("❌ Error in weekly salary update:", error.message);
  }
});

// Daily check to ensure current week data exists - Every day at 9 AM
cron.schedule("0 9 * * *", async () => {
  console.log("\n⏰ [CRON] Running daily salary trends check...");

  try {
    const SalaryHistory = (await import("../models/SalaryHistory.model.js"))
      .default;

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
    const currentYear = new Date().getFullYear();

    // Check if current week has any data
    const existingData = await SalaryHistory.countDocuments({
      weekNumber: currentWeek,
      year: currentYear,
    });

    if (existingData === 0) {
      console.log(
        `📊 Current week (Week ${currentWeek}, ${currentYear}) data missing. Generating...`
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

      let totalRecordsCreated = 0;

      for (const category of categories) {
        for (const level of experienceLevels) {
          // Get previous week's salary to continue the trend
          const previousWeek = await SalaryHistory.findOne({
            category: category,
            experienceLevel: level,
            weekNumber: currentWeek - 1,
            year: currentYear,
          }).sort({ recordDate: -1 });

          let avgSalary;

          if (previousWeek) {
            // Continue trend from previous week
            const growthFactor = 1.005; // 0.5% weekly growth
            const weeklyVariation = 1 + (Math.random() - 0.5) * 0.08; // ±4%
            const volatility =
              Math.random() > 0.85 ? 1 + (Math.random() - 0.5) * 0.1 : 1;

            avgSalary = Math.round(
              previousWeek.salaryData.average *
                growthFactor *
                weeklyVariation *
                volatility
            );
          } else {
            // First time for this category/level - use base values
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
            avgSalary = Math.round(base * multiplier);
          }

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
        }
      }

      console.log(
        `✅ Created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}`
      );

      // Send notification
      await createNotificationForAllUsers({
        type: "info",
        title: "Salary Trends Updated",
        message: `Week ${currentWeek}, ${currentYear} salary data is now available`,
        link: "/job-market",
      });
    } else {
      console.log(
        `✅ Week ${currentWeek}, ${currentYear} already has ${existingData} salary records`
      );
    }
  } catch (error) {
    console.error("❌ Error checking salary trends:", error.message);
  }
});

console.log("✅ Local scheduler initialized");
console.log("📰 News: Fetched daily at 6:00 AM (deleted after 7 days)");
console.log("💼 Jobs: Fetched daily at 7:00 AM (deleted after 15 days)");
console.log("📊 Salary Trends: Updated every Sunday at 8:00 AM");
console.log("📊 Daily check: Verifies current week data at 9:00 AM");
console.log("💡 To test immediately:");
console.log("   - News: npm run fetch-news-now");
console.log("   - Jobs: npm run fetch-real-jobs");
console.log("   - Salary: npm run update-salary\n");

export default cron;
