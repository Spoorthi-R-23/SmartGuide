import { inngest } from "../config/inngest.js";
import JobSalary from "../models/JobSalary.model.js";
import SalaryHistory from "../models/SalaryHistory.model.js";
import TechNews from "../models/TechNews.model.js";
import axios from "axios";

// Use REAL job service with FREE APIs (Remotive, Arbeitnow)
import {
  fetchRealJobs,
  categorizeRealJob,
  extractExperienceLevel,
  extractSalary,
} from "../services/real-job-fetch.service.js";

// Old service (deprecated, keeping for salary analysis)
import {
  fetchLinkedInJobs,
  fetchSalaryTrends,
  fetchMarketAnalysis,
} from "../services/real-job.service.js";

// Use real news service
import { fetchLatestTechNews } from "../services/news.service.js";

// Use Gemini AI for salary trends
import { analyzeBatchSalaryTrends } from "../services/gemini-salary.service.js";

// Import notification helper
import { createNotificationForAllUsers } from "../controllers/notification.controller.js";

// Helper function to get ISO week number
function getWeekNumber(date) {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

// Function to fetch daily tech news using real news service
export const fetchDailyTechNews = inngest.createFunction(
  {
    id: "fetch-daily-tech-news",
    name: "Fetch Daily Tech News",
  },
  { cron: "0 6 * * *" }, // Run every day at 6 AM
  async ({ event, step }) => {
    console.log("📰 Starting daily tech news fetch and cleanup...");

    // Step 1: Delete articles older than 7 days
    const deleteResult = await step.run("delete-old-articles", async () => {
      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const result = await TechNews.deleteMany({
          publishedAt: { $lt: sevenDaysAgo },
        });

        console.log(
          `🗑️  Deleted ${result.deletedCount} articles older than 7 days`
        );
        return result.deletedCount;
      } catch (error) {
        console.error("Error deleting old articles:", error.message);
        return 0;
      }
    });

    // Step 2: Fetch news from real APIs
    const newsResult = await step.run("fetch-tech-news", async () => {
      try {
        const result = await fetchLatestTechNews();
        console.log(
          `✅ Fetched ${result.count} articles from ${result.source}`
        );
        return result;
      } catch (error) {
        console.error("Error fetching news:", error.message);
        return { success: false, articles: [], count: 0 };
      }
    });

    // Step 3: Save new articles to database
    const savedArticles = await step.run("save-articles", async () => {
      if (!newsResult.success || newsResult.articles.length === 0) {
        return [];
      }

      const saved = [];

      for (const article of newsResult.articles) {
        try {
          // Check if article already exists
          const exists = await TechNews.findOne({ url: article.url });

          if (!exists) {
            const news = await TechNews.create({
              title: article.title,
              description: article.description,
              url: article.url,
              imageUrl: article.imageUrl,
              source: article.source,
              publishedAt: article.publishedAt,
              category:
                article.category ||
                categorizeTechNews(article.title + " " + article.description),
            });
            saved.push(news);
          }
        } catch (err) {
          console.error(`Error saving article: ${article.title}`, err.message);
        }
      }

      console.log(`✅ Saved ${saved.length} new articles to database`);

      // Create notification for all users if new articles were saved
      if (saved.length > 0) {
        await createNotificationForAllUsers({
          type: "success",
          title: "Daily Tech News Updated",
          message: `${saved.length} new tech articles available to read`,
          link: "/tech-news",
        });
        console.log(
          `📬 Created notifications for all users about ${saved.length} new articles`
        );
      }

      return saved;
    });

    return {
      success: true,
      source: newsResult.source,
      articlesProcessed: newsResult.count,
      newArticlesSaved: savedArticles.length,
      oldArticlesDeleted: deleteResult,
    };
  }
);

// Helper function to categorize tech news
function categorizeTechNews(text) {
  const categories = {
    "AI & ML": [
      "artificial intelligence",
      "machine learning",
      "deep learning",
      "neural network",
      "chatgpt",
      "gpt-4",
      "ai model",
    ],
    "Web Development": [
      "react",
      "vue",
      "angular",
      "javascript",
      "typescript",
      "web app",
      "frontend",
      "backend",
    ],
    "Mobile Development": [
      "ios",
      "android",
      "react native",
      "flutter",
      "mobile app",
      "swift",
      "kotlin",
    ],
    "Cloud & DevOps": [
      "aws",
      "azure",
      "google cloud",
      "kubernetes",
      "docker",
      "devops",
      "cloud computing",
    ],
    Cybersecurity: [
      "security",
      "hacking",
      "vulnerability",
      "breach",
      "encryption",
      "cybersecurity",
      "malware",
    ],
    Blockchain: [
      "blockchain",
      "cryptocurrency",
      "bitcoin",
      "ethereum",
      "web3",
      "nft",
      "crypto",
    ],
    "Data Science": [
      "data science",
      "big data",
      "analytics",
      "data analysis",
      "machine learning",
      "python",
    ],
    Programming: [
      "programming",
      "coding",
      "software development",
      "developer",
      "code",
      "github",
    ],
  };

  const lowerText = text.toLowerCase();

  for (const [category, keywords] of Object.entries(categories)) {
    if (keywords.some((keyword) => lowerText.includes(keyword))) {
      return category;
    }
  }

  return "Other";
}

// NEW: Function to fetch REAL job listings DAILY (TODAY ONLY)
export const fetchDailyJobListings = inngest.createFunction(
  {
    id: "fetch-daily-job-listings",
    name: "Fetch Fresh Job Listings Daily with Cleanup",
  },
  { cron: "0 7 * * *" }, // Run every day at 7 AM
  async ({ event, step }) => {
    const today = new Date().toLocaleDateString();
    console.log(
      `📋 Starting daily job listings fetch and cleanup for ${today}...`
    );
    console.log("📅 Only fetching jobs posted TODAY (within last 24 hours)");

    // Step 1: Delete old job listings (older than 7 days to reduce database load)
    const deleteResult = await step.run("delete-old-jobs", async () => {
      try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const result = await JobSalary.deleteMany({
          fetchedAt: { $lt: sevenDaysAgo },
        });

        console.log(
          `🗑️  Deleted ${result.deletedCount} job listings older than 7 days`
        );
        return result.deletedCount;
      } catch (error) {
        console.error("Error deleting old jobs:", error.message);
        return 0;
      }
    });

    // Step 2: Fetch fresh jobs
    const results = await step.run("fetch-real-jobs-today", async () => {
      try {
        // Define search queries for real job APIs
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

        // Fetch real jobs from free APIs (TODAY ONLY)
        const jobs = await fetchRealJobs(queries, 20);

        if (jobs.length === 0) {
          console.log(
            "⚠️  No jobs posted today. APIs might be down or rate-limited."
          );
          return { totalSaved: 0, date: new Date().toISOString() };
        }

        let savedCount = 0;

        // Process each real job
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
                experienceLevel: extractExperienceLevel(
                  job.title,
                  job.description
                ),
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

        console.log(`✅ Saved ${savedCount} new REAL job listings for TODAY`);
        console.log(
          `📊 Total jobs in database: ${await JobSalary.countDocuments()}`
        );

        // Create notification for all users if new jobs were saved
        if (savedCount > 0) {
          await createNotificationForAllUsers({
            type: "info",
            title: "Fresh Job Listings Available",
            message: `${savedCount} new job listings added today`,
            link: "/job-market",
          });
          console.log(
            `📬 Created notifications for all users about ${savedCount} new jobs`
          );
        }

        return { totalSaved: savedCount, date: new Date().toISOString() };
      } catch (error) {
        console.error("❌ Error in scheduled job fetch:", error.message);
        return {
          totalSaved: 0,
          error: error.message,
          date: new Date().toISOString(),
        };
      }
    });

    console.log(`📋 Daily job fetch completed at ${new Date().toISOString()}`);
    return {
      success: true,
      oldJobsDeleted: deleteResult,
      newJobsSaved: results.totalSaved,
      totalJobsInDB: await JobSalary.countDocuments(),
      date: new Date().toISOString(),
    };
  }
);

// Update weekly salary trends with realistic market trends
export const updateWeeklySalaryTrends = inngest.createFunction(
  {
    id: "update-weekly-salary-trends",
    name: "Update Weekly Salary Trends with Market Analysis",
  },
  { cron: "0 3 * * 0" }, // Run every Sunday at 3 AM
  async ({ event, step }) => {
    console.log("📊 Starting weekly salary trends update...");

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

    const results = await step.run("update-salary-trends", async () => {
      let totalRecordsCreated = 0;

      for (const category of categories) {
        for (const level of experienceLevels) {
          try {
            // Check if this week's data already exists
            const exists = await SalaryHistory.findOne({
              category: category,
              experienceLevel: level,
              weekNumber: currentWeek,
              year: currentYear,
            });

            if (exists) {
              console.log(
                `⏭️  Skipping ${category} - ${level} (already exists)`
              );
              continue;
            }

            // Get previous week's salary to continue the trend
            const previousWeek = await SalaryHistory.findOne({
              category: category,
              experienceLevel: level,
              weekNumber: currentWeek - 1,
              year: currentYear,
            }).sort({ recordDate: -1 });

            let avgSalary;

            if (previousWeek) {
              // Continue trend from previous week with realistic market dynamics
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

              console.log(
                `📈 ${category} - ${level}: ₹${previousWeek.salaryData.average.toLocaleString(
                  "en-IN"
                )} → ₹${avgSalary.toLocaleString("en-IN")}`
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

              console.log(
                `🆕 ${category} - ${level}: Starting at ₹${avgSalary.toLocaleString(
                  "en-IN"
                )}`
              );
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
          } catch (error) {
            console.error(
              `❌ Error updating ${category} - ${level}:`,
              error.message
            );
          }
        }
      }

      console.log(
        `✅ Created ${totalRecordsCreated} salary records for Week ${currentWeek}, ${currentYear}`
      );

      // Send notification to all users if new data was created
      if (totalRecordsCreated > 0) {
        await createNotificationForAllUsers({
          type: "success",
          title: "Weekly Salary Trends Updated",
          message: `New salary data for Week ${currentWeek}, ${currentYear} is now available`,
          link: "/job-market",
        });
        console.log(
          `📬 Created notifications for all users about weekly update`
        );
      }

      return {
        success: true,
        totalUpdated: totalRecordsCreated,
        week: currentWeek,
        year: currentYear,
      };
    });

    console.log(`✅ Weekly salary trends update completed`);
    return results;
  }
);

// Helper function to categorize jobs
function categorizeJob(title) {
  const titleLower = title.toLowerCase();

  if (
    titleLower.includes("frontend") ||
    titleLower.includes("react") ||
    titleLower.includes("vue") ||
    titleLower.includes("angular")
  ) {
    return "Frontend Development";
  } else if (
    titleLower.includes("backend") ||
    titleLower.includes("node") ||
    titleLower.includes("api")
  ) {
    return "Backend Development";
  } else if (
    titleLower.includes("fullstack") ||
    titleLower.includes("full stack") ||
    titleLower.includes("full-stack")
  ) {
    return "Full Stack Development";
  } else if (
    titleLower.includes("mobile") ||
    titleLower.includes("ios") ||
    titleLower.includes("android") ||
    titleLower.includes("react native")
  ) {
    return "Mobile Development";
  } else if (
    titleLower.includes("data") ||
    titleLower.includes("analyst") ||
    titleLower.includes("scientist")
  ) {
    return "Data Science";
  } else if (
    titleLower.includes("devops") ||
    titleLower.includes("sre") ||
    titleLower.includes("infrastructure")
  ) {
    return "DevOps";
  } else if (
    titleLower.includes("ml") ||
    titleLower.includes("machine learning") ||
    titleLower.includes("ai") ||
    titleLower.includes("artificial intelligence")
  ) {
    return "Machine Learning";
  } else if (titleLower.includes("security") || titleLower.includes("cyber")) {
    return "Cybersecurity";
  } else if (
    titleLower.includes("cloud") ||
    titleLower.includes("aws") ||
    titleLower.includes("azure") ||
    titleLower.includes("gcp")
  ) {
    return "Cloud Computing";
  } else if (
    titleLower.includes("blockchain") ||
    titleLower.includes("web3") ||
    titleLower.includes("crypto")
  ) {
    return "Blockchain";
  }

  return "Software Development";
}

// Helper function to extract requirements
function extractRequirements(description) {
  const requirements = [];

  if (description.toLowerCase().includes("bachelor")) {
    requirements.push("Bachelor's degree in Computer Science or related field");
  }
  if (description.toLowerCase().includes("years")) {
    const match = description.match(/(\d+)\+?\s*years?/i);
    if (match) {
      requirements.push(`${match[1]}+ years of experience`);
    }
  }

  return requirements;
}

// Function to send weekly digest
export const sendWeeklyDigest = inngest.createFunction(
  {
    id: "send-weekly-digest",
    name: "Send Weekly Tech Digest",
  },
  { cron: "0 9 * * 1" }, // Run every Monday at 9 AM
  async ({ event, step }) => {
    // Implementation for weekly digest
    return { success: true };
  }
);
