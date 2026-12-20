#!/usr/bin/env node
// Generates the deterministic demo dataset into data/seed/*.json.
// Run with: npm run seed:generate   (dates are anchored to "today")
import { write } from './seed/lib.mjs';
import * as core from './seed/core.mjs';
import { build } from './seed/activity.mjs';

console.log('Generating seed data → data/seed');
const a = build();
write('users', core.users);
write('studentProfiles', core.studentProfiles);
write('careerPreferences', core.careerPreferences);
write('skills', core.skills);
write('careerRoadmaps', core.careerRoadmaps);
write('companies', core.companies);
write('jobs', core.jobs);
for (const k of ['savedJobs','jobApplications','resumes','coverLetters','atsAnalysis','jobDescriptionMatches','chatSessions','chatMessages','interviewQuestions','interviewSessions','interviewReports','codingProblems','codingTestCases','codingSubmissions','codingSessions','codingReports','learningResources','preparationPlans','mentors','mentorRequests','mentorApplications','communityPosts','comments','calendarEvents','notifications','recentActivities','settings']) write(k, a[k]);
console.log('Done. Demo login: arjun.reddy@example.com / ' + core.DEMO_PASSWORD);
