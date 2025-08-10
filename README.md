
SharkTime — ET aligned, string-date safe build
- Today shows live conditions nearest to current hour.
- Prime window picks the next future high tide.
- Calendar shows 16 days from today. Daily dates handled as strings to avoid UTC shift.
Deploy
1) Push to new GitHub repo.
2) Vercel, Node 20. Import and deploy.
3) Test /status -> both JSON ok. Then /today and /calendar.
