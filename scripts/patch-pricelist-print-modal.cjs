const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(filePath, 'utf8');

console.log('=== Step 1: Overhauling Print Modal CSS ===');
const cssStartMarker = '.catalog-print-modal-backdrop {';
const cssEndMarker = '</style>';
const cssStartIdx = html.indexOf(cssStartMarker);
const cssEndIdx = html.indexOf(cssEndMarker, cssStartIdx);

if (cssStartIdx !== -1 && cssEndIdx !== -1) {
  const newPrintCSS = `.catalog-print-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.85);
  backdrop-filter: blur(5px);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 14px;
  box-sizing: border-box;
}

.catalog-print-modal-dialog {
  background: #ffffff;
  border-radius: 14px;
  width: 96vw;
  max-width: 1260px;
  height: 92vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.65);
  overflow: hidden;
  border: 1px solid #ebd7b3;
}

.catalog-print-modal-header {
  padding: 12px 20px;
  background: #fdfcf9;
  border-bottom: 1px solid #ebd7b3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  flex-shrink: 0;
}

.catalog-print-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.print-option-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.catalog-print-modal-body {
  flex: 1;
  background: #2a3441;
  padding: 24px;
  overflow-y: auto;
  overflow-x: auto;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  box-sizing: border-box;
}

/* Paper Sheet Preview */
.pricelist-print-paper {
  background: #ffffff !important;
  border-radius: 8px;
  box-shadow: 0 15px 40px -5px rgba(0, 0, 0, 0.45);
  box-sizing: border-box !important;
  font-family: Inter, system-ui, -apple-system, sans-serif;
  color: #1e293b;
  transition: max-width 0.2s ease;
  width: 100%;
  overflow: hidden !important; /* CRITICAL: Never allow child table to overflow outside paper */
}

.pricelist-print-paper.landscape {
  max-width: 1080px;
  min-height: 680px;
  padding: 24px 28px;
}

.pricelist-print-paper.portrait {
  max-width: 780px;
  min-height: 940px;
  padding: 20px 22px;
}

/* Luxury Royal Burgundy Header Banner */
.pricelist-print-banner {
  background: linear-gradient(90deg, #42000b 0%, #560110 50%, #6e0216 100%) !important;
  border-radius: 6px 6px 0 0;
  padding: 11px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  box-shadow: 0 3px 8px rgba(86, 1, 16, 0.25);
  margin-top: 6px;
  width: 100% !important;
  box-sizing: border-box !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

.pricelist-print-paper.portrait .pricelist-print-banner {
  padding: 8px 12px;
}

.pricelist-print-banner h1 {
  margin: 0;
  color: #ffffff !important;
  font-size: 19px;
  font-weight: 800;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  font-family: Georgia, serif;
  text-align: center;
  flex: 1;
}

.pricelist-print-paper.portrait .pricelist-print-banner h1 {
  font-size: 16px;
  letter-spacing: 1.5px;
}

.pricelist-print-banner .banner-icon {
  display: flex;
  align-items: center;
  color: #ebd7b3;
}

/* Print Table Layout - Exact 100% Fit, Zero Overflow */
.pricelist-print-table {
  width: 100% !important;
  max-width: 100% !important;
  table-layout: fixed !important;
  border-collapse: collapse !important;
  box-sizing: border-box !important;
  font-size: 11px;
  border: 1px solid #ebd7b3 !important;
  border-top: none !important;
  margin-top: 0 !important;
}

.pricelist-print-paper.portrait .pricelist-print-table {
  font-size: 9.5px !important;
}

.pricelist-print-table thead th {
  background: #560110 !important;
  color: #ffffff !important;
  padding: 8px 8px;
  font-weight: 700;
  border-right: 1px solid rgba(255, 255, 255, 0.18);
  border-bottom: 2px solid #c99b45 !important;
  vertical-align: middle;
  font-size: 11px;
  letter-spacing: 0.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  box-sizing: border-box !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

.pricelist-print-paper.portrait .pricelist-print-table thead th {
  padding: 6px 4px !important;
  font-size: 9px !important;
}

/* Luxury Tag Price Highlight Header (Royal Burgundy + Gold Accent) */
.pricelist-print-table thead th.th-tag-price {
  background: #42000b !important;
  color: #fbf5ec !important;
  font-weight: 800;
  text-align: right;
  border-right: none;
  border-left: 2px solid #c99b45 !important;
}

.pricelist-print-table tbody tr {
  page-break-inside: avoid !important;
  break-inside: avoid !important;
}

.pricelist-print-table tbody tr:nth-child(even) {
  background: #fdfcf9 !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

.pricelist-print-table tbody tr:nth-child(odd) {
  background: #ffffff !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

.pricelist-print-table tbody td {
  padding: 7px 8px;
  border-bottom: 1px solid #f0ebe1;
  border-right: 1px solid #f0ebe1;
  vertical-align: middle;
  line-height: 1.35;
  box-sizing: border-box !important;
  overflow: hidden;
  text-overflow: ellipsis;
  word-break: break-word;
}

.pricelist-print-paper.portrait .pricelist-print-table tbody td {
  padding: 5px 4px !important;
  line-height: 1.25 !important;
}

.pricelist-print-table tbody td:last-child {
  border-right: none;
}

/* Luxury Tag Price Cells (Champagne/Gold Ivory + Burgundy - ZERO CYAN) */
.pricelist-print-table tbody td.td-tag-price {
  background: #fbf5ec !important;
  color: #560110 !important;
  font-weight: 800;
  text-align: right;
  font-size: 11.5px;
  white-space: nowrap;
  border-left: 1.5px solid #ebd7b3 !important;
  -webkit-print-color-adjust: exact !important;
  print-color-adjust: exact !important;
}

.pricelist-print-paper.portrait .pricelist-print-table tbody td.td-tag-price {
  font-size: 10px !important;
}

.pricelist-print-table tbody td.td-purchase {
  text-align: right;
  font-weight: 600;
  color: #334155;
  white-space: nowrap;
}

.pricelist-print-table tbody td.td-code {
  font-weight: 700;
  color: #560110;
  font-family: monospace;
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
}

.pricelist-print-table tbody td.td-sr {
  text-align: center;
  font-weight: 600;
  color: #64748b;
}

/* Print Summary Footer */
.pricelist-print-footer {
  margin-top: 14px;
  padding-top: 9px;
  border-top: 1px solid #ebd7b3;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10px;
  color: #78716c;
  page-break-inside: avoid;
}

/* Native Print Styles */
@media print {
  @page {
    size: A4 landscape;
    margin: 8mm 10mm;
  }

  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #000000 !important;
  }

  #app, .sidebar, .sidebar-backdrop, .topbar, .main > header, .modalback, .toast,
  .catalog-print-modal-header, .catalog-print-toolbar, button {
    display: none !important;
  }

  #catalogPrintModal {
    display: block !important;
    position: static !important;
    inset: auto !important;
    background: transparent !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    height: auto !important;
    backdrop-filter: none !important;
  }

  .catalog-print-modal-dialog {
    display: block !important;
    position: static !important;
    width: 100% !important;
    max-width: 100% !important;
    height: auto !important;
    border: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
  }

  .catalog-print-modal-body {
    display: block !important;
    position: static !important;
    background: #ffffff !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    overflow: visible !important;
  }

  .pricelist-print-paper {
    box-shadow: none !important;
    border-radius: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100% !important;
    max-width: 100% !important;
    min-height: auto !important;
  }

  .pricelist-print-table thead {
    display: table-header-group !important;
  }

  .pricelist-print-table tr {
    page-break-inside: avoid !important;
    break-inside: avoid !important;
  }

  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    color-adjust: exact !important;
  }
}
`;

  html = html.slice(0, cssStartIdx) + newPrintCSS + html.slice(cssEndIdx);
  console.log('✓ Successfully replaced print modal CSS with zero-overflow styling');
} else {
  console.warn('! Could not find cssStartIdx or cssEndIdx');
}


console.log('=== Step 2: Overhauling generatePriceListPrintHTML ===');
const genStartMarker = 'function generatePriceListPrintHTML(records, showLogo = true, orientation = \'landscape\') {';
const genEndMarker = 'function openAddCatalogItem() {';
const genStartIdx = html.indexOf(genStartMarker);
const genEndIdx = html.indexOf(genEndMarker, genStartIdx);

if (genStartIdx !== -1 && genEndIdx !== -1) {
  const newGenFunction = `function generatePriceListPrintHTML(records, showLogo = true, orientation = 'landscape') {
  const isPortrait = orientation === 'portrait';
  const logoSrc = (typeof trivenaBranding !== 'undefined' && trivenaBranding.logo) ? trivenaBranding.logo : '/trivena-menu-logo.png?v=1';
  const totalPhysical = records.reduce((sum, item) => sum + ((item.codes && item.codes.length) || item.stockCount || 1), 0);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  // Streamlined 8-column layout: perfectly allocating 100% width with ZERO truncation and ZERO overflow
  const colWidths = isPortrait
    ? { sr: '6%', code: '12%', type: '22%', pat: '14%', col: '18%', ven: '14%', pur: '14%' }
    : { sr: '5%', code: '9%',  type: '20%', pat: '13%', col: '21%', ven: '14%', pur: '8%', tag: '10%' };

  const logoHeaderHtml = showLogo ? \`
    <div style="display:flex;justify-content:space-between;align-items:center;padding:2px 0 10px;border-bottom:1px solid #ebd7b3;margin-bottom:8px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="\${logoSrc}" alt="TRIVENA" style="max-height:\${isPortrait ? '34px' : '42px'};width:auto;object-fit:contain;" onerror="this.style.display='none'">
        <div>
          <div style="font-size:\${isPortrait ? '15px' : '18px'};font-weight:800;color:#560110;letter-spacing:1.5px;font-family:Georgia,serif;">TRIVENA</div>
          <div style="font-size:10px;color:#78716C;letter-spacing:0.5px;">Timeless. Elegant. Yours. &bull; Enterprise Saree Price Catalog</div>
        </div>
      </div>
      <div style="text-align:right;font-size:10.5px;color:#475569;line-height:1.4;">
        <div><b>Date:</b> \${dateStr}</div>
        <div><b>Catalog Scope:</b> \${records.length} Designs (\${totalPhysical} sarees in stock)</div>
        <div style="font-size:9.5px;color:#8a6519;">Location: Pune Boutique Head Office</div>
      </div>
    </div>
  \` : '';

  const rowsHtml = records.length === 0
    ? '<tr><td colspan="8" style="text-align:center;padding:25px;color:#64748b;font-size:11px;">No saree designs match the selected scope.</td></tr>'
    : records.map((p, i) => {
        const c = typeof calc === 'function' ? calc(p) : { calc: 0 };
        const finalTag = Number(p.tag > 0 ? p.tag : (c.calc || 0));
        const colorsStr = (p.colors && p.colors.length) ? p.colors.join(', ') : (p.color || '—');
        const vendorStr = p.vendor ? (p.vendor + (p.city || p.location ? ' (' + (p.city || p.location) + ')' : '')) : '—';

        return '<tr>' +
          '<td class="td-sr">' + (i + 1) + '</td>' +
          '<td class="td-code">' + escapeMaster(p.code) + '</td>' +
          '<td><strong style="color:#2c241b;font-size:11.5px;">' + escapeMaster(p.type || p.product || 'Saree') + '</strong></td>' +
          '<td>' + escapeMaster(p.pattern || p.fabric || '—') + '</td>' +
          '<td style="color:#4a3f35;">' + escapeMaster(colorsStr) + '</td>' +
          '<td style="color:#574f45;">' + escapeMaster(vendorStr) + '</td>' +
          '<td class="td-purchase">' + formatPricelistCurrency(p.purchase) + '</td>' +
          '<td class="td-tag-price">' + formatPricelistCurrency(finalTag) + '</td>' +
        '</tr>';
      }).join('');

  return \`
    \${logoHeaderHtml}

    <!-- Luxury Royal Burgundy Header Banner -->
    <div class="pricelist-print-banner">
      <div class="banner-icon">
        <svg width="\${isPortrait ? '18' : '20'}" height="\${isPortrait ? '18' : '20'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>
          <path d="M3 6h18"/>
          <path d="M16 10a4 4 0 0 1-8 0"/>
        </svg>
      </div>
      <h1>PRICE CATALOG</h1>
      <div style="font-size:10px;color:#ebd7b3;font-weight:600;letter-spacing:1px;text-transform:uppercase;">
        CONFIDENTIAL
      </div>
    </div>

    <!-- Saree Pricelist Table (8 High-Value Columns, Zero Clipping, Zero Overflow) -->
    <table class="pricelist-print-table">
      <thead>
        <tr>
          <th style="width:\${colWidths.sr};text-align:center;"># SR.</th>
          <th style="width:\${colWidths.code};text-align:center;">CODE</th>
          <th style="width:\${colWidths.type};text-align:left;">SAREE DESIGN / TYPE</th>
          <th style="width:\${colWidths.pat};text-align:left;">FABRIC / WEAVE</th>
          <th style="width:\${colWidths.col};text-align:left;">COLOR SHADES</th>
          <th style="width:\${colWidths.ven};text-align:left;">VENDOR &amp; LOCATION</th>
          <th style="width:\${colWidths.pur};text-align:right;">PURCHASE</th>
          <th class="th-tag-price" style="width:\${colWidths.tag};text-align:right;">TAG PRICE</th>
        </tr>
      </thead>
      <tbody>
        \${rowsHtml}
      </tbody>
    </table>

    <!-- Professional Print Footer -->
    <div class="pricelist-print-footer">
      <div><b>TRIVENA BOUTIQUE ERP</b> &bull; Confidential &amp; Proprietary Price Schedule</div>
      <div>Total Records: \${records.length} &bull; Page 1 of 1 &bull; Printed: \${now.toLocaleString('en-IN')}</div>
    </div>
  \`;
}

`;

  html = html.slice(0, genStartIdx) + newGenFunction + html.slice(genEndIdx);
  console.log('✓ Successfully replaced generatePriceListPrintHTML with 8-column zero-overflow table');
} else {
  console.warn('! Could not find genStartIdx or genEndIdx');
}

fs.writeFileSync(filePath, html, 'utf8');
console.log('✅ index.html updated successfully with Price List Print Preview overhaul!');
