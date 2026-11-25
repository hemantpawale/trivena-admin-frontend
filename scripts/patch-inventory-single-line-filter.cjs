const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

console.log('Original index.html length:', html.length);

// 1. Add CSS for .inv-single-row-toolbar
const cssTarget = `/* ── EDIT INVOICE LUXURY MODAL STYLING ── */`;

const singleLineFilterCss = `/* ── INVENTORY 1-LINE COMPACT FILTER TOOLBAR ── */
.inv-single-row-toolbar {
  display: flex !important;
  align-items: center !important;
  gap: 6px !important;
  flex-wrap: nowrap !important;
  width: 100% !important;
  overflow-x: auto !important;
  scrollbar-width: thin !important;
  padding: 1px 0 3px !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}

.inv-single-row-toolbar::-webkit-scrollbar {
  height: 4px;
}
.inv-single-row-toolbar::-webkit-scrollbar-thumb {
  background: #d8c8b8;
  border-radius: 4px;
}

/* Reduced search bar width */
.inv-single-row-toolbar .trivena-search-wrap {
  width: 155px !important;
  min-width: 130px !important;
  max-width: 170px !important;
  flex: 0 0 auto !important;
  height: 33px !important;
  min-height: 33px !important;
  max-height: 33px !important;
  margin: 0 !important;
  position: relative !important;
}

.inv-single-row-toolbar .trivena-search-wrap input,
.inv-single-row-toolbar .trivena-search-input {
  height: 33px !important;
  min-height: 33px !important;
  max-height: 33px !important;
  padding-left: 28px !important;
  padding-right: 18px !important;
  font-size: 11.5px !important;
  border-radius: 7px !important;
  border: 1px solid #d8c8b8 !important;
  background: #ffffff !important;
  width: 100% !important;
  box-sizing: border-box !important;
}

.inv-single-row-toolbar .trivena-search-icon {
  left: 8px !important;
  width: 13px !important;
  height: 13px !important;
  position: absolute !important;
  top: 50% !important;
  transform: translateY(-50%) !important;
  pointer-events: none !important;
}

.inv-single-row-toolbar .trivena-search-icon svg {
  width: 13px !important;
  height: 13px !important;
}

/* Space-optimized compact dropdowns */
.inv-single-row-toolbar select {
  height: 33px !important;
  min-height: 33px !important;
  max-height: 33px !important;
  padding: 4px 18px 4px 7px !important;
  font-size: 11.5px !important;
  font-weight: 500 !important;
  border-radius: 7px !important;
  border: 1px solid #d8c8b8 !important;
  background: #ffffff !important;
  color: #3a2e22 !important;
  flex: 0 0 auto !important;
  max-width: 125px !important;
  white-space: nowrap !important;
  text-overflow: ellipsis !important;
  cursor: pointer !important;
  box-sizing: border-box !important;
}

/* Reset button on same line */
.inv-single-row-toolbar .btn-inv-reset {
  height: 33px !important;
  min-height: 33px !important;
  max-height: 33px !important;
  padding: 0 13px !important;
  font-size: 11.5px !important;
  font-weight: 700 !important;
  border-radius: 7px !important;
  background: #560110 !important;
  color: #ffffff !important;
  border: none !important;
  cursor: pointer !important;
  flex: 0 0 auto !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  transition: opacity 0.15s ease !important;
}

.inv-single-row-toolbar .btn-inv-reset:hover {
  opacity: 0.9 !important;
}

/* Delete Selected button on same line */
.inv-single-row-toolbar .inv-bulk-delete {
  height: 33px !important;
  min-height: 33px !important;
  max-height: 33px !important;
  padding: 0 10px !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  border-radius: 7px !important;
  flex: 0 0 auto !important;
  margin-left: auto !important;
  white-space: nowrap !important;
}

`;

if (html.includes(cssTarget)) {
  html = html.replace(cssTarget, singleLineFilterCss + cssTarget);
  console.log('✓ Injected .inv-single-row-toolbar CSS');
} else {
  console.log('⚠ cssTarget not found for toolbar CSS');
}

// 2. Replace the markup in renderInventoryTab()
const oldToolbarMarkupStart = `'<div class="table-tools" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0;padding:0;">'`;

const newToolbarMarkup = `'<div class="table-tools inv-single-row-toolbar">' +
      // Search (reduced space)
      '<div class="trivena-search-wrap">' +
        '<span class="trivena-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" stroke="#8c8275" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></span>' +
        '<input type="search" class="trivena-search-input" placeholder="Search Code, SKU..." value="' + escapeMaster(inventoryFilters.search) + '" oninput="setInventorySearch(this.value)">' +
        (inventoryFilters.search ? '<span class="trivena-search-clear" onclick="setInventorySearch(&quot;&quot;)" title="Clear search">×</span>' : '') +
      '</div>' +
      // Saree Type
      '<select onchange="setInventoryType(this.value)">' +
        '<option value="">All Types (' + types.length + ')</option>' +
        types.map(t => '<option value="' + escapeMaster(t) + '"' + (inventoryFilters.type === t ? ' selected' : '') + '>' + escapeMaster(t) + '</option>').join('') +
      '</select>' +
      // Fabric / Pattern
      '<select onchange="setInventoryPattern(this.value)">' +
        '<option value="">All Fabrics (' + patterns.length + ')</option>' +
        patterns.map(p => '<option value="' + escapeMaster(p) + '"' + (inventoryFilters.pattern === p ? ' selected' : '') + '>' + escapeMaster(p) + '</option>').join('') +
      '</select>' +
      // Color
      '<select onchange="setInventoryColor(this.value)">' +
        '<option value="">All Colors (' + colors.length + ')</option>' +
        colors.map(c => '<option value="' + escapeMaster(c) + '"' + (inventoryFilters.color === c ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
      '</select>' +
      // Vendor
      '<select onchange="setInventoryVendor(this.value)">' +
        '<option value="">All Vendors (' + vendors.length + ')</option>' +
        vendors.map(v => '<option value="' + escapeMaster(v) + '"' + (inventoryFilters.vendor === v ? ' selected' : '') + '>' + escapeMaster(v) + '</option>').join('') +
      '</select>' +
      // Stock Status
      '<select onchange="setInventoryStatus(this.value)">' +
        '<option value="">All Statuses</option>' +
        '<option value="In Stock"' + (inventoryFilters.status === 'In Stock' ? ' selected' : '') + '>In Stock</option>' +
        '<option value="Low Stock"' + (inventoryFilters.status === 'Low Stock' ? ' selected' : '') + '>Low Stock</option>' +
        '<option value="Out of Stock"' + (inventoryFilters.status === 'Out of Stock' ? ' selected' : '') + '>Out of Stock</option>' +
        '<option value="Sold"' + (inventoryFilters.status === 'Sold' ? ' selected' : '') + '>Sold</option>' +
      '</select>' +
      // Sort
      '<select onchange="setInventorySortDropdown(this.value)">' +
        '<option value="sr-asc"' + (inventoryFilters.sortCol === 'sr' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Sr. No.</option>' +
        '<option value="code-asc"' + (inventoryFilters.sortCol === 'code' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Code (A-Z)</option>' +
        '<option value="tag-desc"' + (inventoryFilters.sortCol === 'tag' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (High)</option>' +
        '<option value="tag-asc"' + (inventoryFilters.sortCol === 'tag' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (Low)</option>' +
        '<option value="landing-desc"' + (inventoryFilters.sortCol === 'landing' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Landing</option>' +
        '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin</option>' +
      '</select>' +
      // Reset button in same line
      '<button type="button" class="btn-inv-reset" onclick="resetInventoryFilters()" title="Reset all filters">Reset</button>' +
      // Delete Selected button in same line
      '<button type="button" class="actionbtn danger bulk-delete inv-bulk-delete" id="invBulkDeleteBtn" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>' +
      '<span class="bulk-count" style="display:none;"></span>' +
    '</div>'`;

// Find where the old toolbar ends (before activeChipsHtml)
const startIdx = html.indexOf(oldToolbarMarkupStart);
if (startIdx !== -1) {
  const endMarker = "+ activeChipsHtml";
  const endIdx = html.indexOf(endMarker, startIdx);
  if (endIdx !== -1) {
    console.log('Replacing toolbar between index', startIdx, 'and', endIdx);
    html = html.slice(0, startIdx) + newToolbarMarkup + ' + ' + html.slice(endIdx);
    console.log('✓ Successfully replaced toolbar markup with 1-line compact toolbar');
  } else {
    console.log('⚠ Could not find endMarker activeChipsHtml');
  }
} else {
  console.log('⚠ oldToolbarMarkupStart not found');
}

fs.writeFileSync('index.html', html, 'utf8');
console.log('Updated index.html length:', html.length);
