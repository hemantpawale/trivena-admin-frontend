const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

// 1. Ensure types array is defined in inventoryPage
const colorsDecl = "const colors = [...new Set(all.map(r => String(r.color || '').trim()).filter(Boolean))].sort();";
if (!html.includes("const types = [...new Set(all.map(r => String(r.type ||")) {
  const replacementDecl = colorsDecl + "\r\n  const types = [...new Set(all.map(r => String(r.type || '').trim()).filter(Boolean))].sort();";
  if (html.includes(colorsDecl)) {
    html = html.replace(colorsDecl, replacementDecl);
    console.log('Added types array to inventoryPage()');
  } else {
    // Try LF
    const colorsDeclLF = colorsDecl.replace(/\r\n/g, '\n');
    const replacementDeclLF = colorsDeclLF + "\n  const types = [...new Set(all.map(r => String(r.type || '').trim()).filter(Boolean))].sort();";
    html = html.replace(colorsDeclLF, replacementDeclLF);
    console.log('Added types array with LF to inventoryPage()');
  }
}

// 2. Update activeChips to include type, marginRange, priceRange and remove segment
const activeChipsStart = 'const activeChips = [];';
const activeChipsEnd = 'const activeChipsHtml = activeChips.length === 0 ? \'\' :';

const acStartIdx = html.indexOf(activeChipsStart);
const acEndIdx = html.indexOf(activeChipsEnd);

if (acStartIdx === -1 || acEndIdx === -1) {
  console.error('activeChips anchors not found!');
  process.exit(1);
}

const newActiveChips = `const activeChips = [];
  if (inventoryFilters.search) {
    activeChips.push({ label: 'Search: "' + escapeMaster(inventoryFilters.search) + '"', clear: 'setInventorySearch(&quot;&quot;)' });
  }
  if (inventoryFilters.vendor) {
    activeChips.push({ label: 'Vendor: ' + escapeMaster(inventoryFilters.vendor), clear: 'setInventoryVendor(&quot;&quot;)' });
  }
  if (inventoryFilters.pattern) {
    activeChips.push({ label: 'Fabric: ' + escapeMaster(inventoryFilters.pattern), clear: 'setInventoryPattern(&quot;&quot;)' });
  }
  if (inventoryFilters.color) {
    activeChips.push({ label: 'Color: ' + escapeMaster(inventoryFilters.color), clear: 'setInventoryColor(&quot;&quot;)' });
  }
  if (inventoryFilters.type) {
    activeChips.push({ label: 'Type: ' + escapeMaster(inventoryFilters.type), clear: 'setInventoryType(&quot;&quot;)' });
  }
  if (inventoryFilters.status) {
    activeChips.push({ label: 'Status: ' + escapeMaster(inventoryFilters.status), clear: 'setInventoryStatus(&quot;&quot;)' });
  }
  if (inventoryFilters.marginRange) {
    const mLabels = { high: 'High Margin (≥95%)', standard: 'Standard (70%–94%)', low: 'Low (<70%)' };
    activeChips.push({ label: 'Margin: ' + (mLabels[inventoryFilters.marginRange] || inventoryFilters.marginRange), clear: 'setInventoryMarginRange(&quot;&quot;)' });
  }
  if (inventoryFilters.priceRange) {
    const pLabels = { budget: 'Budget (< ₹1,000)', mid: 'Mid-Range (₹1,000–₹1,500)', premium: 'Premium (> ₹1,500)' };
    activeChips.push({ label: 'Price: ' + (pLabels[inventoryFilters.priceRange] || inventoryFilters.priceRange), clear: 'setInventoryPriceRange(&quot;&quot;)' });
  }

  `;

html = html.substring(0, acStartIdx) + newActiveChips.replace(/\n/g, '\r\n') + html.substring(acEndIdx);
console.log('Updated activeChips logic');

// 3. Replace summary cards + segment bar + filter toolbar with space-optimized Advance Filter panel
const cardAnchor = '// ── 3. INVENTORY DASHBOARD SUMMARY CARDS (6 CARDS) ──';
const tableAnchor = '// ── 5. LUXURY INVENTORY TABLE MATCHING USER REFERENCE DESIGN ──';

const cardIdx = html.indexOf(cardAnchor);
const tableIdx = html.indexOf(tableAnchor);

if (cardIdx === -1 || tableIdx === -1) {
  console.error('Card/Table anchors not found!');
  process.exit(1);
}

const newAdvanceFilterPanel = `// ── ADVANCE FILTER & BULK TOOLBAR PANEL (SPACE-OPTIMIZED) ──
  '<div class="panel" style="padding:14px 16px;margin-bottom:14px;border:1px solid #ebd7b3;border-radius:10px;background:#ffffff;box-shadow:0 1px 3px rgba(42,32,24,0.04);">' +
    '<div class="table-tools" style="margin-bottom:8px;gap:8px;align-items:center;flex-wrap:wrap;">' +
      '<div class="table-filter-group" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex:1;">' +
        // Search Input
        '<div style="position:relative;display:inline-flex;align-items:center;flex:1 1 200px;min-width:180px;">' +
          '<input type="search" placeholder="Search Code, SKU, Type, Color, Vendor..." value="' + escapeMaster(inventoryFilters.search) + '" oninput="setInventorySearch(this.value)" style="width:100%;height:36px;padding:0 26px 0 10px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;">' +
          (inventoryFilters.search ? '<span onclick="setInventorySearch(&quot;&quot;)" style="position:absolute;right:8px;cursor:pointer;font-weight:700;color:#991b1b;font-size:13px;" title="Clear search">×</span>' : '') +
        '</div>' +
        // Advance Dropdowns
        '<select onchange="setInventoryVendor(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Vendors (' + vendors.length + ')</option>' +
          vendors.map(v => '<option value="' + escapeMaster(v) + '"' + (inventoryFilters.vendor === v ? ' selected' : '') + '>' + escapeMaster(v) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryPattern(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Fabrics (' + patterns.length + ')</option>' +
          patterns.map(p => '<option value="' + escapeMaster(p) + '"' + (inventoryFilters.pattern === p ? ' selected' : '') + '>' + escapeMaster(p) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryColor(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Colors (' + colors.length + ')</option>' +
          colors.map(c => '<option value="' + escapeMaster(c) + '"' + (inventoryFilters.color === c ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryType(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Types (' + types.length + ')</option>' +
          types.map(t => '<option value="' + escapeMaster(t) + '"' + (inventoryFilters.type === t ? ' selected' : '') + '>' + escapeMaster(t) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryStatus(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Stock Statuses</option>' +
          '<option value="In Stock"' + (inventoryFilters.status === 'In Stock' ? ' selected' : '') + '>In Stock</option>' +
          '<option value="Low Stock"' + (inventoryFilters.status === 'Low Stock' ? ' selected' : '') + '>Low Stock</option>' +
          '<option value="Out of Stock"' + (inventoryFilters.status === 'Out of Stock' ? ' selected' : '') + '>Out of Stock</option>' +
          '<option value="Sold"' + (inventoryFilters.status === 'Sold' ? ' selected' : '') + '>Sold</option>' +
        '</select>' +
        '<select onchange="setInventoryMarginRange(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Margins</option>' +
          '<option value="high"' + (inventoryFilters.marginRange === 'high' ? ' selected' : '') + '>High Margin (≥95%)</option>' +
          '<option value="standard"' + (inventoryFilters.marginRange === 'standard' ? ' selected' : '') + '>Standard (70%–94%)</option>' +
          '<option value="low"' + (inventoryFilters.marginRange === 'low' ? ' selected' : '') + '>Low (&lt;70%)</option>' +
        '</select>' +
        '<select onchange="setInventoryPriceRange(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="">All Prices</option>' +
          '<option value="budget"' + (inventoryFilters.priceRange === 'budget' ? ' selected' : '') + '>Budget (&lt; ₹1,000)</option>' +
          '<option value="mid"' + (inventoryFilters.priceRange === 'mid' ? ' selected' : '') + '>Mid-Range (₹1,000–₹1,500)</option>' +
          '<option value="premium"' + (inventoryFilters.priceRange === 'premium' ? ' selected' : '') + '>Premium (&gt; ₹1,500)</option>' +
        '</select>' +
        '<select onchange="setInventorySortDropdown(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="sr-asc"' + (inventoryFilters.sortCol === 'sr' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Sr. No.</option>' +
          '<option value="code-asc"' + (inventoryFilters.sortCol === 'code' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Code (A → Z)</option>' +
          '<option value="tag-desc"' + (inventoryFilters.sortCol === 'tag' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag Price (High → Low)</option>' +
          '<option value="tag-asc"' + (inventoryFilters.sortCol === 'tag' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag Price (Low → High)</option>' +
          '<option value="landing-desc"' + (inventoryFilters.sortCol === 'landing' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Landing (High → Low)</option>' +
          '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin % (High → Low)</option>' +
          '<option value="actualSelling-desc"' + (inventoryFilters.sortCol === 'actualSelling' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Actual Selling (High → Low)</option>' +
        '</select>' +
        '<button type="button" class="btn light" onclick="resetInventoryFilters()" style="height:36px;padding:0 12px;font-size:12px;font-weight:600;" title="Reset all filters">Reset</button>' +
      '</div>' +
      '<div class="bulk-tools" id="invBulkTools">' +
        '<span class="bulk-count">0 selected</span>' +
        '<button class="actionbtn danger bulk-delete" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>' +
      '</div>' +
    '</div>' +

    // Active Filter Badges/Chips
    activeChipsHtml +

  `;

html = html.substring(0, cardIdx) + newAdvanceFilterPanel.replace(/\n/g, '\r\n') + html.substring(tableIdx);
console.log('Replaced summary cards and segment bar with space-optimized Advance Filter');

fs.writeFileSync('index.html', html, 'utf8');
console.log('Successfully saved index.html');
