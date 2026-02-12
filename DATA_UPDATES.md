# 🔄 SmartGuide Data Update System

## Current Status ✅

### Data Summary

- **📰 News Articles**: 178 (up to date, 2 hours old)
- **💼 Job Listings**: 13 (mix of real API jobs + sample jobs)
- **📊 Salary Trends**: 720 records (12 weeks of data)

---

## Automatic Updates

### Production Schedule

| Feature               | Frequency | Time           | Retention | Auto-Cleanup |
| --------------------- | --------- | -------------- | --------- | ------------ |
| **Tech News**         | Daily     | 6:00 AM        | 7 days    | ✅ Yes       |
| **Job Listings**      | Daily     | 7:00 AM        | 7 days    | ✅ Yes       |
| **Salary Trends**     | Weekly    | Sunday 8:00 AM | Permanent | ❌ No        |
| **Data Verification** | Daily     | 9:00 AM        | N/A       | N/A          |

### How It Works

1. **Server Startup**:

   - Checks if current week has salary data (creates if missing)
   - Verifies news freshness (fetches if >24 hours old)
   - Checks job listings (reports status)

2. **Scheduled Tasks** (using node-cron):

   - Run automatically in background
   - No manual intervention needed
   - Logs all activities to console

3. **Data Sources**:
   - **News**: Dev.to, Hacker News, NewsAPI (FREE)
   - **Jobs**: Remotive API, Arbeitnow API (FREE)
   - **Salaries**: Trending algorithm (no API needed)

---

## Manual Commands

### Check Current Status

```bash
cd backend
npm run status
```

Shows complete overview of all data with recommendations.

### Update Everything

```bash
npm run update-all
```

Updates news, jobs, AND salary trends in one command (takes ~30 seconds).

### Update Individual Components

```bash
# Tech News
npm run fetch-news-now

# Real Jobs from APIs (last 7 days)
npm run fetch-real-jobs

# Sample Developer Jobs (instant)
npm run add-fresh-jobs

# Salary Trends (weekly)
npm run update-salary
```

---

## Graph Updates

### Job Market Page Graphs

1. **Average Salary by Role**

   - Updates: When new jobs are added
   - Data Source: JobSalary collection
   - Filters by category selection
   - **To Update**: `npm run fetch-real-jobs` or `npm run add-fresh-jobs`

2. **Salary Trends by Experience Level**

   - Updates: Weekly (Sundays)
   - Data Source: SalaryHistory collection
   - Shows 12 weeks of trending data
   - **To Update**: `npm run update-salary`

3. **Average Salary by Category**
   - Updates: Weekly (Sundays)
   - Data Source: SalaryHistory collection (market overview)
   - **To Update**: `npm run update-salary`

---

## Trending Algorithm

### How Salary Trends Work

```javascript
// Weekly salary calculation
newSalary = previousWeekSalary * 1.005 * (0.98 to 1.02)
          = 0.5% growth + ±2% market variation
```

### Example Growth:

- **Week 38**: $100,000
- **Week 39**: $100,500 (0.5% growth)
- **Week 40**: $101,503 (trending continues)
- **Week 49**: $105,678 (realistic 12-week trend)

### Data Structure:

- **10 Categories** (Full Stack, Frontend, Backend, etc.)
- **6 Experience Levels** (Entry, Junior, Mid, Senior, Lead, Principal)
- **= 60 records per week**
- **12 weeks = 720 total records**

---

## Development Tips

### Quick Test Workflow

```bash
# 1. Check status
npm run status

# 2. Update everything
npm run update-all

# 3. Restart server (if needed)
npm run dev
```

### Troubleshooting

**Graph shows "No data available"**:

- Check category selection matches available jobs
- Run `npm run status` to see what's in database
- Add jobs: `npm run add-fresh-jobs`
- Update trends: `npm run update-salary`

**Jobs not showing**:

- Real jobs are filtered to last 7 days only
- Most API jobs may be older than 7 days
- Solution: Run `npm run add-fresh-jobs` for instant sample jobs

**Trends not updating**:

- Trends update weekly on Sundays at 8 AM
- To force update: `npm run update-salary`
- Verify with: `npm run status`

---

## API Rate Limits

### Free Tier Limits

- **NewsAPI**: 100 requests/day
- **Dev.to**: Unlimited (no key needed)
- **Hacker News**: Unlimited (no key needed)
- **Remotive**: ~50 requests/day
- **Arbeitnow**: ~100 requests/day

### Best Practices

- Let scheduler run automatically (once per day)
- Use `npm run update-all` sparingly (max 2-3 times per day)
- Use `npm run add-fresh-jobs` for testing (no API calls)

---

## Monitoring

### Server Logs

When server starts, you'll see:

```
✅ Week 49, 2025 already has 60 salary records
✅ News is up to date (latest: 2 hours ago)
💼 13 job listings in database (oldest: 0 days)
```

### Scheduled Task Logs

```
⏰ Running daily tech news fetch and cleanup...
🗑️  Deleted 40 articles older than 7 days
✅ Fetched 25 articles from Free APIs
✅ Saved 7 new articles
```

---

## Production Deployment

### Environment Variables

Ensure these are set:

- `MONGODB_URI` - Database connection
- `NEWS_API_KEY` - For NewsAPI (optional)
- `RAPIDAPI_KEY` - For additional sources (optional)

### Cron Jobs

- Scheduler runs automatically when server starts
- No additional setup needed
- Works on any Node.js hosting (Heroku, Railway, Render, etc.)

### Scaling Considerations

- News: 7-day retention = ~200 articles max
- Jobs: 7-day retention = ~50 jobs max
- Salary: 12 weeks = 720 records (stable)
- **Total DB load**: Very light (< 1000 documents)

---

## Summary

✅ **Everything updates automatically**
✅ **Manual commands available for testing**
✅ **Old data cleaned up automatically**
✅ **Graphs show real-time trending data**
✅ **No maintenance required**

### Key Commands to Remember

```bash
npm run status      # Check what you have
npm run update-all  # Update everything
npm run dev         # Start server (auto-updates)
```

---

**Last Updated**: December 1, 2025
**System Status**: ✅ Fully Operational
