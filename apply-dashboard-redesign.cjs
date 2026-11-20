const fs = require('fs');
const crypto = require('crypto');
const vm = require('vm');

console.log('Reading index.html...');
let html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');

// 1. Read validated dashboard-impl.js
const newDashJS = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/dashboard-impl.js', 'utf8').trim() + '\n\n';

// 2. Locate old dashboard() function
const start = html.indexOf('function dashboard(){');
const end = html.indexOf('function purchasePage(){', start);
if (start === -1 || end === -1) {
  throw new Error('Could not find dashboard() function boundaries!');
}

console.log('Replacing dashboard() JS implementation...');
html = html.substring(0, start) + newDashJS + html.substring(end);

// 3. New Dashboard CSS (Desktop & Tablet) matching HMTECH reference with TRIVENA tokens
const newDashCSS = `
/* ══════════════════════════════════════════════════════════════════════════
   TRIVENA PROFESSIONAL DASHBOARD REDESIGN (HMTECH REFERENCE LAYOUT)
   - 4-Col KPI Row (Desktop) / 2-Col (Mobile & Tablet)
   - Large Sales & Profit Comparison Analytics (Left) + Inventory Overview (Right)
   - Business Summary Data Table (Left) + Financial Snapshot (Right)
   - Brand Palette: Burgundy (#650018), Ivory (#FAF7F0), Gold (#C5A15A), White (#FFFFFF)
   ══════════════════════════════════════════════════════════════════════════ */

/* Hero Header */
.db-hero-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.db-hero-titles {
  min-width: 0;
  flex: 1 1 280px;
}
.db-eyebrow {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
  color: #a17a3d;
  text-transform: uppercase;
  margin-bottom: 3px;
}
.db-main-title {
  font: 700 25px Georgia, serif;
  color: #650018;
  margin: 0 0 3px;
  line-height: 1.2;
}
.db-subtitle {
  font-size: 13px;
  color: #817970;
  line-height: 1.35;
}
.db-hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.db-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  background: #eaf6ef;
  border: 1px solid #c7ebd4;
  color: #198754;
  font-size: 11.5px;
  font-weight: 700;
}
.db-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #198754;
  box-shadow: 0 0 0 2px rgba(25, 135, 84, 0.25);
}
.db-hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 9px;
  background: #ffffff;
  border: 1px solid #e9e2d8;
  color: #650018;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(48, 39, 31, 0.04);
  transition: all 0.16s ease;
}
.db-hero-btn:hover {
  background: #fdfaf5;
  border-color: #c5a15a;
  transform: translateY(-1px);
}

/* Row 2: Four KPI Cards in One Horizontal Row */
.db-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 18px;
  min-width: 0;
}
.db-ref-kpi {
  background: #ffffff;
  border: 1px solid #e9e2d8;
  border-radius: 14px;
  padding: 16px 18px;
  box-shadow: 0 2px 8px rgba(48, 39, 31, 0.04);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 108px;
  box-sizing: border-box;
  min-width: 0;
  transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.db-ref-kpi:hover {
  border-color: #c5a15a;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(48, 39, 31, 0.08);
}
.db-ref-kpi.highlight {
  border-color: #c5a15a;
  background: #fffdfa;
}
.db-ref-kpi-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.db-ref-kpi-lbl {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.8px;
  color: #817970;
  text-transform: uppercase;
}
.db-ref-kpi-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.db-ref-kpi-icon svg {
  width: 17px;
  height: 17px;
}
.db-ref-kpi-icon.burg {
  background: #faf0f2;
  color: #650018;
  border: 1px solid #f2d5db;
}
.db-ref-kpi-icon.green {
  background: #eef8f2;
  color: #198754;
  border: 1px solid #ccebd7;
}
.db-ref-kpi-icon.gold {
  background: #fbf6ec;
  color: #a67c2e;
  border: 1px solid #fae6c2;
}
.db-ref-kpi-icon.burg-solid {
  background: #650018;
  color: #f4d68c;
  border: 1px solid #650018;
}
.db-ref-kpi-val {
  font: 700 24px Georgia, serif;
  color: #292522;
  line-height: 1.15;
  margin-bottom: 4px;
  word-break: break-word;
}
.db-ref-kpi-val.highlight {
  color: #650018;
}
.db-ref-kpi-foot {
  font-size: 11.5px;
  color: #817970;
  font-weight: 500;
}

/* Card Container Base */
.db-ref-card {
  background: #ffffff;
  border: 1px solid #e9e2d8;
  border-radius: 14px;
  padding: 18px 20px;
  box-shadow: 0 2px 8px rgba(48, 39, 31, 0.04);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  max-width: 100%;
}
.db-ref-card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
  gap: 10px;
  flex-wrap: wrap;
}
.db-ref-card-title {
  font: 700 16px Georgia, serif;
  color: #292522;
  margin: 0;
  line-height: 1.25;
}
.db-ref-card-sub {
  font-size: 11.5px;
  color: #817970;
  margin: 2px 0 0;
  line-height: 1.3;
}

/* Row 3: Main Analytics Grid (Sales Trend + Inventory Overview) */
.db-analytics-grid {
  display: grid;
  grid-template-columns: 1.8fr 1fr;
  gap: 16px;
  margin-bottom: 18px;
  min-width: 0;
  width: 100%;
}
.db-chart-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 11px;
  color: #817970;
  font-weight: 600;
  flex-wrap: wrap;
}
.db-leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.db-leg-color {
  width: 9px;
  height: 9px;
  border-radius: 2.5px;
  display: inline-block;
}
.db-leg-color.burg { background: #650018; }
.db-leg-color.gold { background: #c5a15a; }
.db-leg-color.bronze { background: #9b712b; }
.db-leg-color.green { background: #198754; }

.db-main-chart-wrapper {
  width: 100%;
  overflow: hidden;
  padding: 2px 0;
}
.dash-main-svg {
  width: 100%;
  height: auto;
  display: block;
}
.dash-svg-bar {
  transition: opacity 0.16s ease, transform 0.16s ease;
  cursor: pointer;
}
.dash-svg-bar:hover {
  opacity: 0.88;
}

.db-chart-summary-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #f0ebe1;
}
.db-sum-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.db-sum-lbl {
  font-size: 10.5px;
  color: #817970;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}
.db-sum-val {
  font-size: 14px;
  font-weight: 800;
  color: #292522;
  font-family: system-ui, sans-serif;
}
.db-sum-val.profit {
  color: #198754;
}

/* Right: Inventory Overview Card */
.db-donut-center-wrap {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 8px 0 12px;
}
.dash-donut-svg {
  width: 130px;
  height: 130px;
}
.db-inv-details-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
}
.db-inv-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
  border-bottom: 1px solid #f4efe7;
  font-size: 12px;
}
.db-inv-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.db-inv-bullet {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.db-inv-bullet.green { background: #198754; }
.db-inv-bullet.burg { background: #650018; }
.db-inv-bullet.gold { background: #c5a15a; }
.db-inv-name {
  font-weight: 700;
  color: #292522;
  font-size: 12px;
}
.db-inv-hint {
  font-size: 10.5px;
  color: #817970;
}
.db-inv-right {
  display: flex;
  align-items: center;
  gap: 7px;
}
.db-status-chip {
  font-size: 10px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  white-space: nowrap;
}
.db-status-chip.stock { background: #eaf6ef; color: #198754; }
.db-status-chip.sold { background: #faf0f2; color: #650018; }
.db-status-chip.gold { background: #fbf6ec; color: #9c6514; }
.db-status-chip.neutral { background: #f2ece1; color: #5f5447; }
.db-status-chip.burg { background: #650018; color: #ffffff; }
.db-status-chip.profit { background: #eaf6ef; color: #198754; font-weight: 800; }

.db-inv-progress-foot {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid #f0ebe1;
}
.db-inv-prog-head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #817970;
  margin-bottom: 5px;
  font-weight: 600;
}
.db-inv-prog-track {
  height: 7px;
  background: #eee7db;
  border-radius: 99px;
  overflow: hidden;
}
.db-inv-prog-bar {
  height: 100%;
  background: linear-gradient(90deg, #650018, #961b36);
  border-radius: 99px;
  transition: width 0.4s ease;
}

/* Row 4: Lower Section (Business Summary Table + Financial Snapshot) */
.db-lower-grid {
  display: grid;
  grid-template-columns: 1.8fr 1fr;
  gap: 16px;
  margin-bottom: 18px;
  min-width: 0;
  width: 100%;
}
.db-summary-table-card {
  min-width: 0;
  width: 100%;
  overflow: hidden;
}
.db-snapshot-card {
  min-width: 0;
  width: 100%;
}
.db-table-scroll-container {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  width: 100%;
  border-radius: 10px;
  border: 1px solid #efe8dd;
  background: #ffffff;
}
.db-ref-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  text-align: left;
}
.db-ref-table thead th {
  background: #faf7f1;
  color: #817970;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  padding: 10px 12px;
  border-bottom: 1px solid #e9e2d8;
  white-space: nowrap;
}
.db-ref-table tbody td {
  padding: 9px 12px;
  border-bottom: 1px solid #f4efe7;
  color: #292522;
  vertical-align: middle;
}
.db-ref-table tbody tr:last-child td {
  border-bottom: none;
}
.db-ref-table tbody tr:hover {
  background: #fdfbf7;
}
.db-tbl-details {
  color: #817970;
  font-size: 11.5px;
}
.db-tbl-val {
  color: #292522 !important;
  font-weight: 800 !important;
  font-size: 13px !important;
  white-space: nowrap !important;
}
.db-tbl-val.profit {
  color: #198754 !important;
  font-weight: 800 !important;
}

/* Financial Snapshot Card */
.db-snap-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
}
.db-snap-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #faf8f4;
  border-radius: 9px;
  border: 1px solid #efe8dd;
  font-size: 12px;
  width: 100%;
  box-sizing: border-box;
}
.db-snap-label {
  color: #817970;
  font-weight: 600;
}
.db-snap-val {
  color: #292522 !important;
  font-weight: 800 !important;
  font-size: 13px !important;
  white-space: nowrap !important;
}
.db-snap-profit-highlight {
  background: #faf0f2;
  border: 1.5px solid #d88998;
  border-radius: 11px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin: 3px 0;
  width: 100%;
  box-sizing: border-box;
}
.db-snap-pro-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.db-snap-pro-lbl {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.8px;
  color: #650018;
}
.db-snap-pro-val {
  font: 700 24px Georgia, serif;
  color: #650018;
  line-height: 1.2;
}
.db-snap-pro-sub {
  font-size: 11px;
  color: #800020;
  font-weight: 600;
}
.db-snap-margin-section {
  margin-top: 4px;
  width: 100%;
  box-sizing: border-box;
}
.db-snap-mar-head {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #817970;
  font-weight: 600;
  margin-bottom: 5px;
}
.db-snap-mar-track {
  height: 8px;
  background: #eee7db;
  border-radius: 99px;
  overflow: hidden;
  width: 100%;
}
.db-snap-mar-bar {
  height: 100%;
  background: linear-gradient(90deg, #198754, #28a745);
  border-radius: 99px;
}
.db-snap-badge-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 9px;
  background: #eef8f2;
  border: 1px solid #ccebd7;
  font-size: 11.5px;
  color: #198754;
  margin-top: 6px;
  line-height: 1.35;
  width: 100%;
  box-sizing: border-box;
}

@media (max-width: 1023px) {
  .db-kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .db-analytics-grid {
    grid-template-columns: 1fr;
  }
  .db-lower-grid {
    grid-template-columns: 1fr;
  }
}
/* ═══ END DASHBOARD ═══ */
`;

// Replace main CSS
const cssStart = html.indexOf('/* ══════════════════════════════════════════════════════════════════════════\n   TRIVENA PROFESSIONAL DASHBOARD REDESIGN (HMTECH REFERENCE LAYOUT)');
const cssEnd = html.indexOf('/* ═══ AI INVOICE OCR MODERN STYLES ═══ */', cssStart);
if (cssStart !== -1 && cssEnd !== -1) {
  console.log('Replacing main Dashboard CSS...');
  html = html.substring(0, cssStart) + newDashCSS.trim() + '\n\n' + html.substring(cssEnd);
} else {
  const oldCssStart = html.indexOf('.db-kpi-row{display:grid;');
  if (oldCssStart !== -1 && cssEnd !== -1) {
    console.log('Replacing main Dashboard CSS from old marker...');
    html = html.substring(0, oldCssStart) + newDashCSS.trim() + '\n\n' + html.substring(cssEnd);
  } else {
    console.warn('Could not locate exact main CSS markers; appending newDashCSS.');
    html = html.replace('</head>', '<style id="trivena-dashboard-redesign">' + newDashCSS + '</style>\n</head>');
  }
}

// 4. Update mobile overrides block
const mobCssStart = html.indexOf('/* ── DASHBOARD MODULE (HMTECH REFERENCE-BASED MOBILE ADAPTATION) ── */');
const mobCssEnd = html.indexOf('/* ── PURCHASE / EXPENSES / INVOICE / MASTER / PRICE TAG / SETTINGS ── */', mobCssStart);
if (mobCssStart !== -1 && mobCssEnd !== -1) {
  console.log('Updating mobile Dashboard CSS overrides...');
  const newMobDashCSS = `/* ── DASHBOARD MODULE (HMTECH REFERENCE-BASED MOBILE ADAPTATION) ── */
  .db-hero-header {
    flex-direction: column !important;
    align-items: flex-start !important;
    gap: 8px !important;
    margin-bottom: 12px !important;
  }
  .db-hero-actions {
    width: 100% !important;
    justify-content: space-between !important;
  }
  .db-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 10px !important;
    margin-bottom: 12px !important;
    width: 100% !important;
    min-width: 0 !important;
  }
  .db-ref-kpi {
    padding: 12px 14px !important;
    border-radius: 14px !important;
    min-height: 94px !important;
  }
  .db-ref-kpi-val {
    font-size: 20px !important;
    margin: 2px 0 !important;
  }
  .db-ref-kpi-icon {
    width: 28px !important;
    height: 28px !important;
  }
  .db-ref-kpi-icon svg {
    width: 15px !important;
    height: 15px !important;
  }
  .db-analytics-grid, .db-lower-grid {
    grid-template-columns: 1fr !important;
    gap: 12px !important;
    margin-bottom: 12px !important;
    width: 100% !important;
    min-width: 0 !important;
    max-width: 100% !important;
  }
  .db-ref-card {
    padding: 14px !important;
    border-radius: 16px !important;
    width: 100% !important;
    min-width: 0 !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
  .db-summary-table-card, .db-snapshot-card {
    width: 100% !important;
    min-width: 0 !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
  .db-chart-summary-strip {
    grid-template-columns: repeat(2, 1fr) !important;
    gap: 8px !important;
  }
  .db-table-scroll-container {
    overflow-x: auto !important;
    -webkit-overflow-scrolling: touch !important;
    width: 100% !important;
    max-width: 100% !important;
    box-sizing: border-box !important;
  }
  .db-table-scroll-container table {
    min-width: 440px !important;
  }
  .db-snap-rows {
    width: 100% !important;
    box-sizing: border-box !important;
  }
  .db-snap-row {
    width: 100% !important;
    box-sizing: border-box !important;
  }
  .db-snap-val {
    color: #292522 !important;
    font-weight: 800 !important;
    font-size: 13px !important;
  }
  .db-tbl-val {
    color: #292522 !important;
    font-weight: 700 !important;
  }
  `;
  html = html.substring(0, mobCssStart) + newMobDashCSS + '\n  ' + html.substring(mobCssEnd);
}

// 5. Validate all script tags with vm.Script
console.log('Validating scripts in resulting HTML...');
const scriptRegex = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
let m;
let sIdx = 0;
while ((m = scriptRegex.exec(html)) !== null) {
  sIdx++;
  const code = m[1];
  if (code.trim().length > 0) {
    try {
      new vm.Script(code);
      console.log('Script ' + sIdx + ' (' + code.length + ' chars) is valid.');
    } catch (e) {
      console.error('Script ' + sIdx + ' syntax error:', e.message);
      throw e;
    }
  }
}

// 6. Write back to all 3 synchronized files
const targetPaths = [
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html',
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/TRIVENA_AdminPanel_V11.1_Full_Implementation.html',
  'C:/Users/impac/.gemini/antigravity/brain/e88e7056-2931-4ed8-8adc-57719804e732/TRIVENA_AdminPanel_V11.1_Full_Implementation.html'
];

targetPaths.forEach(p => {
  fs.writeFileSync(p, html, 'utf8');
  const hash = crypto.createHash('sha256').update(html).digest('hex');
  console.log('Updated ' + p + ' (SHA256: ' + hash.slice(0, 16) + ')');
});

console.log('ALL 3 FILES SUCCESSFULLY UPDATED AND SYNCHRONIZED!');
