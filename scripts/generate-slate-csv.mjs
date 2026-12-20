import fs from 'fs';

const cohorts = ['Fall 2027', 'Spring 2027'];
const segments = ['Applied Tech', 'Engineering', 'Health Sciences', 'Business'];
const campaigns = [
  { name: 'Fall Open House Invite', channel: 'email' },
  { name: 'Hands-On ROI Search', channel: 'paid_search' },
  { name: 'Program Showcase Video', channel: 'web' },
  { name: 'Application Deadline Nudge', channel: 'email' },
];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const addDays = (date, days) => new Date(date.getTime() + days * 86400000);
const fmt = (d) => (d ? d.toISOString() : '');

const headers = [
  'Slate_Ref_ID', 'Entry_Term', 'Program_Interest',
  'Inquiry_Date', 'App_Started_Date', 'App_Submitted_Date', 'Deposited_Date',
  'Campaign_Name', 'Channel', 'Touchpoint_Date'
];

const rows = [headers.join(',')];
const baseStart = new Date('2026-06-01T12:00:00Z');

for (let i = 1; i <= 500; i++) {
  const refId = `SLATE-${String(10000 + i)}`;
  const cohort = rand(cohorts);
  const segment = rand(segments);
  const camp = rand(campaigns);

  const inqDate = addDays(baseStart, Math.floor(Math.random() * 120));
  const appStart = Math.random() < 0.58 ? addDays(inqDate, 2 + Math.floor(Math.random() * 21)) : null;
  const appSubmit = appStart && Math.random() < 0.65 ? addDays(appStart, 1 + Math.floor(Math.random() * 14)) : null;
  const deposit = appSubmit && Math.random() < 0.42 ? addDays(appSubmit, 7 + Math.floor(Math.random() * 35)) : null;
  const touchDate = addDays(inqDate, Math.floor(Math.random() * 5));

  rows.push([
    refId, cohort, segment,
    fmt(inqDate), fmt(appStart), fmt(appSubmit), fmt(deposit),
    `"${camp.name}"`, camp.channel, fmt(touchDate)
  ].join(','));
}

fs.writeFileSync('data/mock-slate-export.csv', rows.join('\n'));
console.log('Generated 500 synthetic Slate rows at data/mock-slate-export.csv');