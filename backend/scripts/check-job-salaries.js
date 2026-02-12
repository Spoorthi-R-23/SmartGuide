import dotenv from "dotenv";
import mongoose from "mongoose";
import JobSalary from "../models/JobSalary.model.js";

dotenv.config();

async function checkJobSalaries() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const count = await JobSalary.countDocuments();
    console.log(`\n💼 Total job salary records: ${count}`);

    if (count === 0) {
      console.log(
        "❌ NO JOB DATA! This is used for 'Average Salary by Category' chart.\n"
      );
      process.exit(1);
    }

    const categories = await JobSalary.distinct("category");
    console.log(`\n📂 Categories in JobSalary: ${categories.length}`);
    categories.forEach((cat) => console.log(`   - ${cat}`));

    const sampleJobs = await JobSalary.find()
      .limit(5)
      .select("jobTitle category experienceLevel salaryRange");
    console.log(`\n📝 Sample jobs:`);
    sampleJobs.forEach((j) => {
      console.log(
        `   ${j.jobTitle} (${j.category}) - $${j.salaryRange.min}-$${j.salaryRange.max}`
      );
    });

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

checkJobSalaries();
