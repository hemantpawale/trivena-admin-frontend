const fs = require('fs');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html','utf8');

// Find nav routing
['dashboard','getDashboardData','dashboardBarChart'].forEach(term => {
  let i = 0, found = [];
  while((i = html.indexOf(term, i)) !== -1) { found.push(i); i++; }
  console.log(term + ' occurrences:', found.length, 'positions:', found.slice(0,5));
});

// Get getDashboardData full function
const gi = html.indexOf('getDashboardData()');
console.log('\n--- getDashboardData ---');
console.log(html.slice(gi, gi+2000));

// Get navigate or router
const ri = html.indexOf('function navigate');
const ri2 = html.indexOf('navigate(page');
console.log('\n--- navigate ---', ri, ri2);
if(ri > 0) console.log(html.slice(ri, ri+800));

// Check for the content rendering switch
const ci = html.indexOf('contentArea');
const ci2 = html.indexOf('mainContent');
const ci3 = html.indexOf('pageContent');
console.log('contentArea:', ci, 'mainContent:', ci2, 'pageContent:', ci3);
if(ci > 0) console.log(html.slice(ci, ci+300));
