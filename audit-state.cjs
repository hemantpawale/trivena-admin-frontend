const fs = require('fs');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');
const lines = html.split('\n');
console.log('Total lines:', lines.length);
console.log('Total bytes:', html.length);

// Check key elements
const checks = [
  ['V5 style block', 'trivena-mobile-os-v5'],
  ['V5 script block', 'trivena-mobile-ux-v5'],
  ['Bottom sheet DOM', 'mobile-bottom-sheet'],
  ['More page route', "go('More')"],
  ['Bottom nav bar', 'bottom-nav-bar'],
  ['Search input height issue', 'purchase-filter'],
  ['Filter grid stacked', 'filter-dropdowns-grid'],
  ['Chart SVG bars', 'chart-bar'],
  ['Admin workspace badge', 'Admin Workspace'],
  ['WhatsApp refs remaining', 'WhatsApp'],
  ['More nav handler', "menuBtn.onclick"],
  ['renderNativeMobileCards', 'renderNativeMobileCards'],
];

checks.forEach(([label, search]) => {
  const idx = html.indexOf(search);
  const count = (html.match(new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
  console.log(label + ':', idx >= 0 ? `found (${count}x) at char ${idx}` : 'NOT FOUND');
});

// Find line numbers for key sections
const lineSearch = [
  'trivena-mobile-os-v5',
  'trivena-mobile-ux-v5',
  'mobile-bottom-sheet',
  'renderNativeMobileCards',
];
lineSearch.forEach(search => {
  const lineIdx = lines.findIndex(l => l.includes(search));
  console.log(search + ' on line:', lineIdx + 1);
});
