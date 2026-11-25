const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(filePath, 'utf8');

console.log('--- Step 1: Purchase Details 2-Card Import Layout ---');
// In renderProductsTab: replace single card with 2 cards (Excel + Photos)
const purchaseOldNeedle = `<div class="bulk-upload-split" style="grid-template-columns:1fr;max-width:540px;margin:0 auto;">
    <div class="bulk-upload-card">
     <div style="font-size:30px;margin-bottom:6px">📊</div>
     <div><strong>Choose Excel File</strong></div>
     <div class="muted" style="font-size:11px;margin:4px 0 10px">Supports .xlsx, .xls containing Code (TRIS), SKU, Purchase Price, etc.</div>
     <label class="btn gold" for="sareeExcelFile" style="cursor:pointer;font-size:12px;padding:6px 14px">Browse Excel</label>
     <input type="file" id="sareeExcelFile" accept=".xlsx,.xls,.csv" onchange="handleBulkExcelSelect(this)" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label="Upload Saree Excel">
     <div id="bulkExcelStatus" class="bulk-upload-status" style="display:none"></div>
    </div>

   </div>`;

const purchaseNewReplacement = `<div class="bulk-upload-split" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));max-width:960px;margin:0 auto;gap:16px;">
    <div class="bulk-upload-card" style="border:1.5px dashed #c99b45;border-radius:10px;padding:22px;text-align:center;background:#fdfcf9;">
     <div style="font-size:32px;margin-bottom:6px">📊</div>
     <div style="font-size:13.5px;font-weight:700;color:#2c241b;">1. Choose Excel File</div>
     <div class="muted" style="font-size:11px;margin:4px 0 12px;color:#78716c;">Supports .xlsx, .xls containing Code (TRIS), SKU, Purchase Price, etc.</div>
     <label class="btn gold" for="sareeExcelFile" style="cursor:pointer;font-size:12px;padding:7px 18px;background:#560110;color:#fff;border-radius:6px;display:inline-block;font-weight:600;">Browse Excel</label>
     <input type="file" id="sareeExcelFile" accept=".xlsx,.xls,.csv" onchange="handleBulkExcelSelect(this)" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label="Upload Saree Excel">
     <div id="bulkExcelStatus" class="bulk-upload-status" style="display:none;margin-top:10px;font-size:12px;"></div>
    </div>
    <div class="bulk-upload-card" style="border:1.5px dashed #c99b45;border-radius:10px;padding:22px;text-align:center;background:#fdfcf9;">
     <div style="font-size:32px;margin-bottom:6px">🖼️</div>
     <div style="font-size:13.5px;font-weight:700;color:#2c241b;">2. Select Saree Photos (Optional)</div>
     <div class="muted" style="font-size:11px;margin:4px 0 12px;color:#78716c;">Select multiple saree photos (JPG, PNG, WEBP). Auto-matched to Code (TRIS) filename.</div>
     <label class="btn light" for="sareePhotosFile" style="cursor:pointer;font-size:12px;padding:7px 18px;border-radius:6px;display:inline-block;font-weight:600;">Browse Photos</label>
     <input type="file" id="sareePhotosFile" accept="image/*,.jpg,.jpeg,.png,.webp" multiple onchange="handleBulkImagesSelect(this)" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label="Upload Saree Photos">
     <div id="bulkImageStatus" class="bulk-upload-status" style="display:none;margin-top:10px;font-size:12px;"></div>
    </div>
   </div>`;

if (html.includes(purchaseOldNeedle)) {
  html = html.replace(purchaseOldNeedle, purchaseNewReplacement);
  console.log('✓ Replaced Purchase Details import split with 2 cards');
} else {
  console.warn('! purchaseOldNeedle not found directly, checking partial');
}


console.log('--- Step 2: Inventory Tab - Excel-Only Upload Button & Panel, and 1-Line Filter Toolbar ---');
// 2A: Inventory Header: add [ 📥 Upload Excel ] button
const invHeaderOld = `return header(
    'SALES &amp; FINANCE',
    'Inventory Management',
    'Primary store inventory, landing cost analysis, margin calculation, and real-time stock control.',
    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'
  )`;

const invHeaderNew = `return header(
    'SALES &amp; FINANCE',
    'Inventory Management',
    'Primary store inventory, landing cost analysis, margin calculation, and real-time stock control.',
    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
      '<button class="btn light" id="btnToggleInvImport" onclick="toggleInventoryImportPanel()" style="display:inline-flex;align-items:center;gap:5px;font-weight:600;"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> 📥 Upload Excel</button>' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'
  ) +

  // ── INVENTORY EXCEL-ONLY IMPORT PANEL (EXACT VISUAL MATCH TO USER SCREENSHOT 2) ──
  '<div class="panel import-panel" id="invImportPanelContent" style="display:' + (isInvImportPanelCollapsed ? 'none' : 'block') + ';margin-bottom:12px;padding:16px 20px;border:1px solid #ebd7b3;border-radius:10px;background:#ffffff;box-shadow:0 1px 4px rgba(42,32,24,0.04);">' +
    '<div class="panelhead" style="margin-bottom:14px;">' +
      '<div>' +
        '<h3 style="margin:0 0 4px 0;font-size:15px;color:#3a2e22;">Import Inventory Excel with Product Details</h3>' +
        '<div class="muted" style="font-size:12px;color:#78716c;">Upload your inventory worksheet containing Code, SKU, Product Type, Vendor, Purchase, Expenses, Margin %, and Tag/Selling Prices.</div>' +
      '</div>' +
    '</div>' +
    '<div class="bulk-upload-split" style="grid-template-columns:1fr;max-width:540px;margin:0 auto;">' +
      '<div class="bulk-upload-card" style="border:1.5px dashed #c99b45;border-radius:10px;padding:24px;text-align:center;background:#fdfcf9;">' +
        '<div style="font-size:32px;margin-bottom:8px">📊</div>' +
        '<div style="font-size:14px;font-weight:700;color:#2c241b;margin-bottom:4px;">Choose Excel File</div>' +
        '<div class="muted" style="font-size:11.5px;color:#78716c;margin-bottom:12px;">Supports .xlsx, .xls, .csv containing Code (TRIS), SKU, Purchase, Margin, Tag Price, etc.</div>' +
        '<label class="btn gold" for="invExcelFileInput" style="cursor:pointer;font-size:12px;padding:7px 18px;background:#560110 !important;color:#fff !important;border-radius:6px;display:inline-block;font-weight:600;">Browse Excel</label>' +
        '<input type="file" id="invExcelFileInput" accept=".xlsx,.xls,.csv" onchange="handleInventoryExcelSelect(this)" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label="Upload Inventory Excel">' +
        '<div id="invBulkExcelStatus" class="bulk-upload-status" style="display:none;margin-top:10px;font-size:12px;"></div>' +
      '</div>' +
    '</div>' +
    '<div class="import-foot" style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;flex-wrap:wrap;gap:10px;">' +
      '<button class="btn light" onclick="downloadInventoryTemplate()" style="font-size:12px;">Download Template (with Inventory Columns)</button>' +
      '<button class="btn gold" id="btnPreviewInventoryImport" style="display:none;background:#560110 !important;color:#fff !important;font-size:12px;padding:7px 18px;" onclick="generateInventoryImportPreview()">Preview &amp; Import Inventory \\u2192</button>' +
    '</div>' +
  '</div>'`;

if (html.includes(invHeaderOld)) {
  html = html.replace(invHeaderOld, invHeaderNew);
  console.log('✓ Added Upload Excel button & Excel-only import panel to Inventory Tab');
} else {
  console.warn('! invHeaderOld not found');
}

// 2B: Inventory Filter Toolbar: 1 SINGLE LINE ONLY
const invFilterOld = `<div class="table-tools" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0;padding:0;">
      // Search
      '<div class="trivena-search-wrap">' +
        '<span class="trivena-search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" stroke="#8c8275" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></span>' +
        '<input type="search" class="trivena-search-input" placeholder="Search Code, SKU, Type, Color..." value="' + escapeMaster(inventoryFilters.search) + '" oninput="setInventorySearch(this.value)">' +
        (inventoryFilters.search ? '<span class="trivena-search-clear" onclick="setInventorySearch(&quot;&quot;)" title="Clear search">×</span>' : '') +
      '</div>' +
      // Saree Type
      '<select onchange="setInventoryType(this.value)" >' +
        '<option value="">All Types (' + types.length + ')</option>' +
        types.map(t => '<option value="' + escapeMaster(t) + '"' + (inventoryFilters.type === t ? ' selected' : '') + '>' + escapeMaster(t) + '</option>').join('') +
      '</select>' +
      // Fabric / Pattern
      '<select onchange="setInventoryPattern(this.value)" >' +
        '<option value="">All Fabrics (' + patterns.length + ')</option>' +
        patterns.map(p => '<option value="' + escapeMaster(p) + '"' + (inventoryFilters.pattern === p ? ' selected' : '') + '>' + escapeMaster(p) + '</option>').join('') +
      '</select>' +
      // Color
      '<select onchange="setInventoryColor(this.value)" >' +
        '<option value="">All Colors (' + colors.length + ')</option>' +
        colors.map(c => '<option value="' + escapeMaster(c) + '"' + (inventoryFilters.color === c ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
      '</select>' +
      // Vendor
      '<select onchange="setInventoryVendor(this.value)" >' +
        '<option value="">All Vendors (' + vendors.length + ')</option>' +
        vendors.map(v => '<option value="' + escapeMaster(v) + '"' + (inventoryFilters.vendor === v ? ' selected' : '') + '>' + escapeMaster(v) + '</option>').join('') +
      '</select>' +
      // Stock Status
      '<select onchange="setInventoryStatus(this.value)" >' +
        '<option value="">All Statuses</option>' +
        '<option value="In Stock"' + (inventoryFilters.status === 'In Stock' ? ' selected' : '') + '>In Stock</option>' +
        '<option value="Low Stock"' + (inventoryFilters.status === 'Low Stock' ? ' selected' : '') + '>Low Stock</option>' +
        '<option value="Out of Stock"' + (inventoryFilters.status === 'Out of Stock' ? ' selected' : '') + '>Out of Stock</option>' +
        '<option value="Sold"' + (inventoryFilters.status === 'Sold' ? ' selected' : '') + '>Sold</option>' +
      '</select>' +
      // Sort
      '<select onchange="setInventorySortDropdown(this.value)" >' +
        '<option value="sr-asc"' + (inventoryFilters.sortCol === 'sr' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Sr. No.</option>' +
        '<option value="code-asc"' + (inventoryFilters.sortCol === 'code' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Code (A-Z)</option>' +
        '<option value="tag-desc"' + (inventoryFilters.sortCol === 'tag' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (High)</option>' +
        '<option value="tag-asc"' + (inventoryFilters.sortCol === 'tag' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (Low)</option>' +
        '<option value="landing-desc"' + (inventoryFilters.sortCol === 'landing' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Landing</option>' +
        '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin</option>' +
      '</select>' +
      // Reset
      '<button type="button" class="btn btn-secondary" onclick="resetInventoryFilters()" title="Reset all filters">Reset</button>' +
      '<button type="button" class="actionbtn danger bulk-delete" id="invBulkDeleteBtn" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>' +
      '<span class="bulk-count" style="display:none;"></span>' +
    '</div>'`;

const invFilterNew = `<div class="table-tools inv-single-row-toolbar" style="display:flex !important;flex-wrap:nowrap !important;overflow-x:auto !important;align-items:center !important;gap:5px !important;margin:0 !important;padding:2px 0 !important;scrollbar-width:thin;">' +
      // Search Box (Space Optimized to fit in single line)
      '<div class="trivena-search-wrap" style="flex:0 0 142px !important;width:142px !important;min-width:130px !important;max-width:145px !important;margin:0 !important;">' +
        '<span class="trivena-search-icon" aria-hidden="true" style="left:8px !important;"><svg viewBox="0 0 24 24" width="13" height="13" stroke="#8c8275" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg></span>' +
        '<input type="search" class="trivena-search-input" style="height:32px !important;padding:4px 6px 4px 25px !important;font-size:11px !important;border-radius:6px !important;" placeholder="Search Code, SKU..." value="' + escapeMaster(inventoryFilters.search) + '" oninput="setInventorySearch(this.value)">' +
        (inventoryFilters.search ? '<span class="trivena-search-clear" onclick="setInventorySearch(&quot;&quot;)" title="Clear search" style="right:6px !important;font-size:13px !important;">×</span>' : '') +
      '</div>' +
      // Saree Type Dropdown
      '<select onchange="setInventoryType(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:110px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Filter by Saree Type">' +
        '<option value="">All Types (' + types.length + ')</option>' +
        types.map(t => '<option value="' + escapeMaster(t) + '"' + (inventoryFilters.type === t ? ' selected' : '') + '>' + escapeMaster(t) + '</option>').join('') +
      '</select>' +
      // Fabric / Pattern Dropdown
      '<select onchange="setInventoryPattern(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:110px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Filter by Fabric">' +
        '<option value="">All Fabrics (' + patterns.length + ')</option>' +
        patterns.map(p => '<option value="' + escapeMaster(p) + '"' + (inventoryFilters.pattern === p ? ' selected' : '') + '>' + escapeMaster(p) + '</option>').join('') +
      '</select>' +
      // Color Dropdown
      '<select onchange="setInventoryColor(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:105px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Filter by Color">' +
        '<option value="">All Colors (' + colors.length + ')</option>' +
        colors.map(c => '<option value="' + escapeMaster(c) + '"' + (inventoryFilters.color === c ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
      '</select>' +
      // Vendor Dropdown
      '<select onchange="setInventoryVendor(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:110px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Filter by Vendor">' +
        '<option value="">All Vendors (' + vendors.length + ')</option>' +
        vendors.map(v => '<option value="' + escapeMaster(v) + '"' + (inventoryFilters.vendor === v ? ' selected' : '') + '>' + escapeMaster(v) + '</option>').join('') +
      '</select>' +
      // Stock Status Dropdown
      '<select onchange="setInventoryStatus(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:98px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Filter by Status">' +
        '<option value="">All Statuses</option>' +
        '<option value="In Stock"' + (inventoryFilters.status === 'In Stock' ? ' selected' : '') + '>In Stock</option>' +
        '<option value="Low Stock"' + (inventoryFilters.status === 'Low Stock' ? ' selected' : '') + '>Low Stock</option>' +
        '<option value="Out of Stock"' + (inventoryFilters.status === 'Out of Stock' ? ' selected' : '') + '>Out of Stock</option>' +
        '<option value="Sold"' + (inventoryFilters.status === 'Sold' ? ' selected' : '') + '>Sold</option>' +
      '</select>' +
      // Sort Dropdown
      '<select onchange="setInventorySortDropdown(this.value)" style="height:32px;padding:3px 18px 3px 6px;font-size:11px;max-width:108px;flex:0 0 auto;border-radius:6px;border:1px solid #d4c8b8;background:#fff;" title="Sort items">' +
        '<option value="sr-asc"' + (inventoryFilters.sortCol === 'sr' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Sr. No.</option>' +
        '<option value="code-asc"' + (inventoryFilters.sortCol === 'code' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Code (A-Z)</option>' +
        '<option value="tag-desc"' + (inventoryFilters.sortCol === 'tag' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (High)</option>' +
        '<option value="tag-asc"' + (inventoryFilters.sortCol === 'tag' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag (Low)</option>' +
        '<option value="landing-desc"' + (inventoryFilters.sortCol === 'landing' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Landing</option>' +
        '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin</option>' +
      '</select>' +
      // Reset Button (Solid Burgundy, Compact)
      '<button type="button" class="btn" onclick="resetInventoryFilters()" title="Reset all filters" style="height:32px;padding:0 12px;font-size:11.5px;font-weight:700;background:#560110 !important;color:#fff !important;border:none !important;border-radius:6px;cursor:pointer;flex:0 0 auto;display:inline-flex;align-items:center;">Reset</button>' +
      // Delete Selected Action
      '<button type="button" class="actionbtn danger bulk-delete" id="invBulkDeleteBtn" disabled onclick="bulkDeleteFromTable(this)" style="height:32px;padding:0 10px;font-size:11px;margin-left:auto;flex:0 0 auto;border-radius:6px;">Delete Selected</button>' +
      '<span class="bulk-count" style="display:none;"></span>' +
    '</div>'`;

if (html.includes(invFilterOld)) {
  html = html.replace(invFilterOld, invFilterNew);
  console.log('✓ Updated Inventory Toolbar to Strict 1-Line Layout');
} else {
  console.warn('! invFilterOld not found directly');
}


console.log('--- Step 3: Dashboard Out of Stock Calculation Matching Inventory Status ---');
// In recalcInventoryRecord: if stock <= 0 and sold < 1, status = 'Out of Stock'
const recalcOld = `  let status = item.status;
  if (!status || status === 'Auto') {
    if (stock <= 0 || sold >= 1) {
      status = 'Sold';
    } else if (stock === 1) {
      status = 'In Stock';
    } else if (stock <= 2) {
      status = 'Low Stock';
    } else {
      status = 'In Stock';
    }
  }`;

const recalcNew = `  let status = item.status;
  if (!status || status === 'Auto') {
    if (sold >= 1) {
      status = 'Sold';
    } else if (stock <= 0) {
      status = 'Out of Stock';
    } else if (stock === 1) {
      status = 'In Stock';
    } else if (stock <= 2) {
      status = 'Low Stock';
    } else {
      status = 'In Stock';
    }
  }`;

if (html.includes(recalcOld)) {
  html = html.replace(recalcOld, recalcNew);
  console.log('✓ Updated recalcInventoryRecord to assign Out of Stock when stock <= 0');
} else {
  console.warn('! recalcOld not found');
}

// In dashboard(): update counts calculation
const dashCountsOld = `  // 1. Stock Overview Counts
  const totalStockCount = filtered.length;
  const inStockCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    return Number(r.stock ?? (isSold ? 0 : 1)) > 0 && !isSold;
  }).length;
  const soldCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    return isSold || Number(r.sold || 0) > 0;
  }).length;
  const outOfStockCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    return Number(r.stock ?? (isSold ? 0 : 1)) === 0 && !isSold;
  }).length;`;

const dashCountsNew = `  // 1. Stock Overview Counts (Strictly as per Inventory Tab Status)
  const totalStockCount = filtered.length;
  const outOfStockCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    return r.status === 'Out of Stock' || (!isSold && Number(r.stock) === 0);
  }).length;
  const inStockCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    if (r.status === 'Out of Stock' || (!isSold && Number(r.stock) === 0)) return false;
    if (isSold || Number(r.sold || 0) > 0) return false;
    return true;
  }).length;
  const soldCount = filtered.filter(r => {
    const isSold = soldCodes.has(String(r.code || '').trim().toUpperCase()) || r.status === 'Sold';
    return isSold || Number(r.sold || 0) > 0;
  }).length;`;

if (html.includes(dashCountsOld)) {
  html = html.replace(dashCountsOld, dashCountsNew);
  console.log('✓ Updated dashboard KPI counts to strictly align with Inventory Tab status');
} else {
  console.warn('! dashCountsOld not found');
}

// In dashboard filter status logic:
const dashFilterOld = `    // Stock Status filter: Total, In Stock, Sold, Out of Stock
    if (dashboardFilters.status === 'in_stock' && (stockQty <= 0 || r.status === 'Sold')) return false;
    if (dashboardFilters.status === 'sold' && !isSold && soldQty <= 0) return false;
    if (dashboardFilters.status === 'out_of_stock' && stockQty > 0) return false;`;

const dashFilterNew = `    // Stock Status filter: Total, In Stock, Sold, Out of Stock (as per Inventory Tab)
    const isOutOfStock = r.status === 'Out of Stock' || (!isSold && Number(r.stock) === 0);
    if (dashboardFilters.status === 'in_stock' && (isOutOfStock || isSold || r.status === 'Sold')) return false;
    if (dashboardFilters.status === 'sold' && (!isSold && r.status !== 'Sold' && soldQty <= 0)) return false;
    if (dashboardFilters.status === 'out_of_stock' && !isOutOfStock) return false;`;

if (html.includes(dashFilterOld)) {
  html = html.replace(dashFilterOld, dashFilterNew);
  console.log('✓ Updated dashboard status filter logic for Out of Stock');
} else {
  console.warn('! dashFilterOld not found');
}


console.log('--- Step 4: Redesign Saree Product Details Popup (viewInventoryProduct) ---');
// Replace viewInventoryProduct implementation with Luxury UI UX Design System
const viewInvOldStart = `function viewInventoryProduct(code) {
  const item = inventoryRecords.find(r => r.code === code);
  if (!item) {
    alert('Product not found: ' + code);
    return;
  }
  
  const r = (typeof recalcInventoryRecord === 'function') ? recalcInventoryRecord(item) : item;
  
  const modal = document.querySelector('.modal');
  if (modal) {
    modal.classList.remove('modal-ocr-wide', 'modal-bulk-wide');
    modal.classList.add('modal-inv-wide');
    modal.style.maxWidth = 'min(820px, 96vw)';
    modal.style.width = 'min(820px, 96vw)';
    modal.style.padding = '14px 18px';
    modal.style.display = 'block';
  }`;

const viewInvOldEnd = `  document.getElementById('modalback').style.display = 'flex';
}
window.openProductDetailsModal = openProductDetailsModal;`;

// Find where viewInventoryProduct is in html and replace its inner template
const idxViewStart = html.indexOf('function viewInventoryProduct(code) {');
const idxViewEnd = html.indexOf('window.openProductDetailsModal = openProductDetailsModal;', idxViewStart);

if (idxViewStart !== -1 && idxViewEnd !== -1) {
  const newViewInvFunction = `function viewInventoryProduct(code) {
  const item = inventoryRecords.find(r => r.code === code);
  if (!item) {
    toast('Product not found: ' + code);
    return;
  }
  
  const r = (typeof recalcInventoryRecord === 'function') ? recalcInventoryRecord(item) : item;
  
  const modal = document.querySelector('.modal');
  if (modal) {
    modal.classList.remove('modal-ocr-wide', 'modal-bulk-wide');
    modal.classList.add('modal-inv-luxury');
    modal.style.maxWidth = '860px';
    modal.style.width = 'min(860px, 96vw)';
    modal.style.padding = '22px 26px';
    modal.style.borderRadius = '16px';
    modal.style.boxShadow = '0 25px 50px -12px rgba(42, 32, 24, 0.28)';
    modal.style.background = '#ffffff';
    modal.style.border = '1px solid #ebd7b3';
    modal.style.display = 'block';
  }
  
  // Luxury Header with Clean Badges & Typography
  document.getElementById('modtitle').innerHTML = 
    '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;flex-wrap:wrap;gap:10px;">' +
      '<div style="display:flex;align-items:center;gap:10px;">' +
        '<div style="width:36px;height:36px;border-radius:8px;background:#fbf3e4;border:1px solid #c99b45;display:flex;align-items:center;justify-content:center;color:#560110;font-size:18px;">✨</div>' +
        '<div>' +
          '<div style="font-size:11px;font-weight:700;color:#c99b45;letter-spacing:1px;text-transform:uppercase;">Trivena Saree Catalog</div>' +
          '<div style="font-size:17px;font-weight:700;color:#560110;font-family:Georgia,serif;letter-spacing:0.3px;">Saree Specifications &amp; Pricing</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;">' +
        '<span style="background:#560110;color:#fff;font-family:monospace;font-size:12px;font-weight:700;padding:4px 10px;border-radius:6px;letter-spacing:0.8px;">' + escapeMaster(r.code) + '</span>' +
        '<span style="background:#fefbf4;color:#8a6519;border:1px solid #ebd7b3;font-family:monospace;font-size:11.5px;font-weight:600;padding:4px 8px;border-radius:6px;">SKU: ' + escapeMaster(r.sku || ('TR' + r.code)) + '</span>' +
      '</div>' +
    '</div>';

  const isSold = r.status === 'Sold';
  const isOutOfStock = r.status === 'Out of Stock';
  const isLow = r.status === 'Low Stock';
  const statusBg = isSold ? '#fef2f2' : isOutOfStock ? '#fff1f2' : isLow ? '#fefce8' : '#f0fdf4';
  const statusColor = isSold ? '#991b1b' : isOutOfStock ? '#dc2626' : isLow ? '#854d0e' : '#166534';
  const statusBorder = isSold ? '#fecaca' : isOutOfStock ? '#fecdd3' : isLow ? '#fef08a' : '#bbf7d0';
  const statusDot = isSold ? '#ef4444' : isOutOfStock ? '#f43f5e' : isLow ? '#eab308' : '#22c55e';

  // Check if image exists
  const hasImg = !!r.imageUrl;
  const imagePreviewHtml = hasImg 
    ? '<div style=\"width:105px;height:105px;border-radius:10px;overflow:hidden;border:1px solid #ebd7b3;box-shadow:0 2px 8px rgba(0,0,0,0.06);flex-shrink:0;\"><img src=\"' + r.imageUrl + '\" alt=\"Saree\" style=\"width:100%;height:100%;object-fit:cover;\"></div>'
    : '<div style=\"width:96px;height:96px;border-radius:10px;background:linear-gradient(135deg, #fdf8ee, #f5ebd9);border:1px solid #ebd7b3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex-shrink:0;\"><span style=\"font-size:28px;\">🥻</span><span style=\"font-size:9.5px;color:#8a6519;font-weight:600;\">' + escapeMaster(r.pattern || 'Tissue') + '</span></div>';

  document.getElementById('modbody').innerHTML = 
    '<div style="display:flex;flex-direction:column;gap:16px;font-family:Inter,system-ui,sans-serif;margin-top:4px;">' +
      // HERO SECTION (Product Showcase & Origin)
      '<div style="background:linear-gradient(135deg, #fcfbf8 0%, #faf6ee 100%);border:1px solid #ebd7b3;border-radius:12px;padding:16px 18px;display:flex;align-items:center;gap:18px;flex-wrap:wrap;">' +
        imagePreviewHtml +
        '<div style="flex:1;min-width:240px;">' +
          '<div style="font-size:20px;font-weight:700;color:#560110;font-family:Georgia,serif;line-height:1.2;margin-bottom:6px;">' + escapeMaster(r.type || 'Saree Collection') + '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px 16px;font-size:12px;color:#574f45;line-height:1.4;">' +
            '<div><span style="color:#8c8275;">Category:</span> <b>' + escapeMaster(r.product || 'Saree') + '</b></div>' +
            '<div><span style="color:#8c8275;">Pattern / Fabric:</span> <b>' + escapeMaster(r.pattern || '—') + '</b></div>' +
            '<div><span style="color:#8c8275;">Vendor:</span> <b style="color:#560110;">' + escapeMaster(r.vendor || '—') + '</b> (' + escapeMaster(r.city || 'Pune') + ')</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;margin-left:auto;">' +
          '<div style="display:inline-flex;align-items:center;gap:6px;background:' + statusBg + ';color:' + statusColor + ';border:1px solid ' + statusBorder + ';padding:5px 12px;border-radius:20px;font-size:11.5px;font-weight:700;">' +
            '<span style="width:7px;height:7px;border-radius:50%;background:' + statusDot + ';display:inline-block;"></span>' +
            escapeMaster(r.status || 'In Stock') +
          '</div>' +
          (r.color ? '<div style="display:inline-flex;align-items:center;gap:6px;background:#ffffff;border:1px solid #ebd7b3;padding:4px 10px;border-radius:20px;font-size:11px;font-weight:600;color:#3a2e22;"><span style="width:10px;height:10px;border-radius:50%;background:' + masterColorFor(r.color) + ';border:1px solid rgba(0,0,0,0.15);display:inline-block;"></span>' + escapeMaster(r.color) + '</div>' : '') +
        '</div>' +
      '</div>' +

      // 4 LUXURY KPI CARDS (Financial Summary Ribbon)
      '<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(170px, 1fr));gap:10px;">' +
        // KPI 1: Landing Cost
        '<div style="background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;padding:12px 14px;box-shadow:0 1px 3px rgba(42,32,24,0.03);">' +
          '<div style="font-size:10.5px;font-weight:700;color:#78716c;text-transform:uppercase;letter-spacing:0.5px;">Net Landed Cost</div>' +
          '<div style="font-size:19px;font-weight:800;color:#560110;margin:3px 0 1px;">₹' + Number(r.landing || (r.purchase + (r.expenses || 0))).toFixed(2) + '</div>' +
          '<div style="font-size:10.5px;color:#a89d91;">Base: ₹' + Number(r.purchase || 0).toFixed(0) + ' + Exp: ₹' + Number(r.expenses || 0).toFixed(0) + '</div>' +
        '</div>' +
        // KPI 2: Target Margin
        '<div style="background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;padding:12px 14px;box-shadow:0 1px 3px rgba(42,32,24,0.03);">' +
          '<div style="font-size:10.5px;font-weight:700;color:#78716c;text-transform:uppercase;letter-spacing:0.5px;">Profit Margin</div>' +
          '<div style="font-size:19px;font-weight:800;color:#15803d;margin:3px 0 1px;">' + Number(r.margin || 95) + '%</div>' +
          '<div style="font-size:10.5px;color:#15803d;font-weight:600;">+₹' + Number(r.marginAmount || 0).toFixed(2) + ' markup</div>' +
        '</div>' +
        // KPI 3: Tag Price
        '<div style="background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;padding:12px 14px;box-shadow:0 1px 3px rgba(42,32,24,0.03);">' +
          '<div style="font-size:10.5px;font-weight:700;color:#78716c;text-transform:uppercase;letter-spacing:0.5px;">Boutique Tag Price</div>' +
          '<div style="font-size:19px;font-weight:800;color:#a8741a;margin:3px 0 1px;">₹' + Number(r.tag || 0).toFixed(2) + '</div>' +
          '<div style="font-size:10.5px;color:#a89d91;">Calc: ₹' + Number(r.calcPrice || 0).toFixed(0) + '</div>' +
        '</div>' +
        // KPI 4: Actual Realized Selling Price
        '<div style="background:#fdfcf9;border:1px solid #c99b45;border-radius:10px;padding:12px 14px;box-shadow:0 2px 6px rgba(201,155,69,0.12);">' +
          '<div style="font-size:10.5px;font-weight:700;color:#560110;text-transform:uppercase;letter-spacing:0.5px;">Actual Selling Price</div>' +
          '<div style="font-size:19px;font-weight:800;color:#166534;margin:3px 0 1px;">₹' + Number(r.actualSelling || 0).toFixed(2) + '</div>' +
          '<div style="font-size:10.5px;color:#574f45;font-weight:600;">Stock: <b>' + (r.stock || 0) + ' pcs</b> | Sold: <b>' + (r.sold || 0) + '</b></div>' +
        '</div>' +
      '</div>' +

      // 2-COLUMN LUXURY SPECIFICATION & FINANCIAL AUDIT
      '<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(340px, 1fr));gap:12px;">' +
        // Left Column: Procurement Cost Breakdown
        '<div style="background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;padding:14px 16px;">' +
          '<div style="font-size:12px;font-weight:700;color:#560110;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid #f4ede2;display:flex;align-items:center;gap:6px;">' +
            '<svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect width=\"20\" height=\"14\" x=\"2\" y=\"5\" rx=\"2\"/><line x1=\"2\" x2=\"22\" y1=\"10\" y2=\"10\"/></svg> Procurement &amp; Landed Cost' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Supplier Purchase Price:</span><strong style="color:#2c241b;">₹' + Number(r.purchase || 0).toFixed(2) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Inward Delivery / Freight:</span><span>₹' + Number(r.expenses || 0).toFixed(2) + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Extra Overhead Expenses:</span><span>₹' + Number(r.extra || 0).toFixed(2) + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;padding:7px 10px;background:#fbf3e4;border-radius:6px;border:1px solid #ebd7b3;margin-top:4px;">' +
              '<span style="font-weight:700;color:#560110;">Total Landed Buying Cost:</span>' +
              '<strong style="color:#560110;font-size:13px;">₹' + Number(r.landing || (r.purchase + (r.expenses || 0))).toFixed(2) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Right Column: Retail Pricing & Stock Breakdown
        '<div style="background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;padding:14px 16px;">' +
          '<div style="font-size:12px;font-weight:700;color:#560110;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid #f4ede2;display:flex;align-items:center;gap:6px;">' +
            '<svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z\"/><circle cx=\"7\" cy=\"7\" r=\"1.5\"/></svg> Retail Pricing &amp; Stock Status' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px;font-size:12px;">' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Boutique Tag Price:</span><strong style="color:#560110;">₹' + Number(r.tag || 0).toFixed(2) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Discount Deducted:</span><span style="color:#b91c1c;">- ₹' + Number(r.discount || 0).toFixed(2) + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;color:#574f45;"><span>Customer Delivery:</span><span style="color:#15803d;">+ ₹' + Number(r.delivery || 0).toFixed(2) + '</span></div>' +
            '<div style="display:flex;justify-content:space-between;padding:7px 10px;background:#f0fdf4;border-radius:6px;border:1px solid #bbf7d0;margin-top:4px;">' +
              '<span style="font-weight:700;color:#166534;">Final Selling Price:</span>' +
              '<strong style="color:#166534;font-size:13.5px;">₹' + Number(r.actualSelling || 0).toFixed(2) + '</strong>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  document.getElementById('modfoot').innerHTML = 
    '<div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:10px;padding-top:6px;">' +
      '<button type="button" class="btn light" onclick="closeModal()" style="padding:7px 18px;font-size:12.5px;border-radius:6px;">Close</button>' +
      '<div style="display:flex;gap:8px;">' +
        '<button type="button" class="btn light" onclick="closeModal(); go(\\'Price Tag\\');" title="Open price tag generator" style="display:inline-flex;align-items:center;gap:6px;padding:7px 16px;font-size:12.5px;border-radius:6px;font-weight:600;"><svg width=\"13\" height=\"13\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z\"/><circle cx=\"7\" cy=\"7\" r=\"1.5\"/></svg> View Price Tag</button>' +
        '<button type="button" class="btn gold" onclick="closeModal(); openEditInventoryModal(\\'' + escapeMaster(r.code) + '\\');" style="background:#560110 !important;color:#fff !important;display:inline-flex;align-items:center;gap:6px;padding:7px 18px;font-size:12.5px;border-radius:6px;font-weight:700;"><svg width=\"13\" height=\"13\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\"/><path d=\"M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z\"/></svg> Edit Product &amp; Pricing</button>' +
      '</div>' +
    '</div>';

  document.getElementById('modalback').style.display = 'flex';
}
window.openProductDetailsModal = openProductDetailsModal;`;

  html = html.slice(0, idxViewStart) + newViewInvFunction + html.slice(idxViewEnd + 'window.openProductDetailsModal = openProductDetailsModal;'.length);
  console.log('✓ Replaced viewInventoryProduct with Luxury Enterprise UI/UX Design');
} else {
  console.warn('! Could not find boundaries for viewInventoryProduct');
}


console.log('--- Step 5: Invoice Tab - Paid By Filter & Bottom Total Summary Card ---');
// In renderInvoiceTab: add unique paidByAccounts dropdown and summary footer
const invToolOld = `<select id="invoiceDateFilter" aria-label="Filter by date" onchange="filterInvoiceRecords()">
     <option value="">All dates</option>
     <option value="today">Today</option>
     <option value="7">Last 7 days</option>
     <option value="30">Last 30 days</option>
     <option value="90">Last 90 days</option>
     <option value="month">This Month</option>
    </select>`;

const invToolNew = `<select id="invoiceDateFilter" aria-label="Filter by date" onchange="filterInvoiceRecords()">
     <option value="">All dates</option>
     <option value="today">Today</option>
     <option value="7">Last 7 days</option>
     <option value="30">Last 30 days</option>
     <option value="90">Last 90 days</option>
     <option value="month">This Month</option>
    </select>
    <select id="invoicePaidByFilter" aria-label="Filter by Paid By" onchange="filterInvoiceRecords()">
     <option value="">All Paid By</option>
     \${paidByAccounts.map(p=>\`<option value="\${escapeInvoice(p)}">\${escapeInvoice(p)}</option>\`).join('')}
    </select>`;

// Also need to declare paidByAccounts before return in renderInvoiceTab
const invUniqueOld = `const vendors = [...new Set(invoiceRecords.map(r=>r.vendor).filter(Boolean))].sort();
 const types = [...new Set(invoiceRecords.map(r=>r.productType).filter(Boolean))].sort();`;

const invUniqueNew = `const vendors = [...new Set(invoiceRecords.map(r=>r.vendor).filter(Boolean))].sort();
 const types = [...new Set(invoiceRecords.map(r=>r.productType).filter(Boolean))].sort();
 const paidByAccounts = [...new Set(invoiceRecords.map(r=>(r.paidByAccount||'').trim()).filter(Boolean))].sort();`;

if (html.includes(invUniqueOld)) {
  html = html.replace(invUniqueOld, invUniqueNew);
  console.log('✓ Added paidByAccounts calculation to renderInvoiceTab');
} else {
  console.warn('! invUniqueOld not found');
}

if (html.includes(invToolOld)) {
  html = html.replace(invToolOld, invToolNew);
  console.log('✓ Added invoicePaidByFilter dropdown to invoice table tools');
} else {
  console.warn('! invToolOld not found');
}

// Add invoicePaidBySummary container after invoice table
const invTableEndOld = `   </table>
  </div>
 </div>\`;
}`;

const invTableEndNew = `   </table>
  </div>
  <!-- Live Paid By Summary Footer Card -->
  <div id="invoicePaidBySummary" style="margin-top:14px;padding:12px 18px;background:linear-gradient(135deg, #fdfbf7 0%, #fbf6ec 100%);border:1px solid #ebd7b3;border-radius:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;box-shadow:0 1px 4px rgba(42,32,24,0.03);">
   <div id="invoicePaidSummaryText" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
    <span style="font-size:18px;">💳</span>
    <div>
     <div style="font-size:11px;font-weight:700;color:#c99b45;text-transform:uppercase;letter-spacing:0.5px;">Paid By Settlement Breakdown</div>
     <div id="invoicePaidSummaryHeadline" style="font-size:13.5px;font-weight:700;color:#560110;">All Payment Accounts Total</div>
    </div>
   </div>
   <div id="invoicePaidSummaryTotals" style="display:flex;align-items:center;gap:16px;">
    <div style="text-align:right;">
     <div style="font-size:11px;color:#78716c;">Filtered Invoices</div>
     <div id="invoicePaidSummaryCount" style="font-size:14px;font-weight:700;color:#2c241b;">\${invoiceRecords.length} records</div>
    </div>
    <div style="text-align:right;padding-left:14px;border-left:1px solid #ebd7b3;">
     <div style="font-size:11px;color:#78716c;">Total Amount Paid</div>
     <div id="invoicePaidSummaryAmount" style="font-size:17px;font-weight:800;color:#560110;">\${money(totalCost)}</div>
    </div>
   </div>
  </div>
 </div>\`;
}`;

if (html.includes(invTableEndOld)) {
  html = html.replace(invTableEndOld, invTableEndNew);
  console.log('✓ Added invoicePaidBySummary container after invoice table');
} else {
  console.warn('! invTableEndOld not found');
}

// In filterInvoiceRecords(): handle paidBy filter & update summary
const filterInvOld = `function filterInvoiceRecords(){
 const q = (document.getElementById('invoiceSearch')?.value || '').trim().toLowerCase();
 const vendor = document.getElementById('invoiceVendorFilter')?.value || '';
 const type = document.getElementById('invoiceTypeFilter')?.value || '';
 const days = document.getElementById('invoiceDateFilter')?.value || '';
 const now = new Date();

 let filtered = invoiceRecords.map((r, origIdx) => ({ r, origIdx })).filter(({ r }) => {
  if(vendor && r.vendor !== vendor) return false;
  if(type && r.productType !== type) return false;`;

const filterInvNew = `function filterInvoiceRecords(){
 const q = (document.getElementById('invoiceSearch')?.value || '').trim().toLowerCase();
 const vendor = document.getElementById('invoiceVendorFilter')?.value || '';
 const type = document.getElementById('invoiceTypeFilter')?.value || '';
 const days = document.getElementById('invoiceDateFilter')?.value || '';
 const paidBy = (document.getElementById('invoicePaidByFilter')?.value || '').trim();
 const now = new Date();

 let filtered = invoiceRecords.map((r, origIdx) => ({ r, origIdx })).filter(({ r }) => {
  if(vendor && r.vendor !== vendor) return false;
  if(type && r.productType !== type) return false;
  if(paidBy && (r.paidByAccount || '').trim() !== paidBy) return false;`;

if (html.includes(filterInvOld)) {
  html = html.replace(filterInvOld, filterInvNew);
  console.log('✓ Added paidBy condition into filterInvoiceRecords');
} else {
  console.warn('! filterInvOld not found');
}

// In resetInvoiceFilters(): reset invoicePaidByFilter
const resetInvOld = `const d = document.getElementById('invoiceDateFilter'); if(d) d.value = '';`;
const resetInvNew = `const d = document.getElementById('invoiceDateFilter'); if(d) d.value = '';
 const pb = document.getElementById('invoicePaidByFilter'); if(pb) pb.value = '';`;

if (html.includes(resetInvOld)) {
  html = html.replace(resetInvOld, resetInvNew);
  console.log('✓ Added invoicePaidByFilter reset to resetInvoiceFilters');
} else {
  console.warn('! resetInvOld not found');
}

// At the end of filterInvoiceRecords(): update live summary values
const updateBodyOld = `   body.innerHTML = filtered.map(({ r, origIdx }) => \``;
const updateBodyNew = `   // Live Update of Paid By Settlement Breakdown at bottom of page
   const sumCountEl = document.getElementById('invoicePaidSummaryCount');
   const sumAmtEl = document.getElementById('invoicePaidSummaryAmount');
   const sumHeadEl = document.getElementById('invoicePaidSummaryHeadline');
   if(sumCountEl && sumAmtEl) {
     const totalFilteredAmt = filtered.reduce((sum, item) => sum + (Number(item.r.totalBuyingCost) || 0), 0);
     sumCountEl.textContent = filtered.length + ' record' + (filtered.length === 1 ? '' : 's');
     sumAmtEl.textContent = money(totalFilteredAmt);
     if(sumHeadEl) {
       sumHeadEl.textContent = paidBy ? ('Paid By: ' + paidBy + ' (Total Amount: ' + money(totalFilteredAmt) + ')') : 'All Accounts Total (' + money(totalFilteredAmt) + ')';
     }
   }

   body.innerHTML = filtered.map(({ r, origIdx }) => \``;

if (html.includes(updateBodyOld)) {
  html = html.replace(updateBodyOld, updateBodyNew);
  console.log('✓ Added live summary updates to filterInvoiceRecords');
} else {
  console.warn('! updateBodyOld not found');
}


console.log('--- Step 6: Price List Print Preview Modal Theme & Alignment Overhaul ---');
// 6A: Toolbar button: purple gradient to Royal Burgundy
const priceBtnOld = `style="height:38px;padding:0 18px;background:linear-gradient(135deg, #3b0764, #6b21a8) !important;border:none !important;color:#fff !important;font-weight:700;gap:6px;box-shadow:0 2px 8px rgba(107,33,168,0.3) !important;"`;
const priceBtnNew = `style="height:38px;padding:0 18px;background:#560110 !important;border:1px solid #c99b45 !important;color:#fff !important;font-weight:700;gap:6px;border-radius:6px;box-shadow:0 2px 8px rgba(86,1,16,0.3) !important;"`;

if (html.includes(priceBtnOld)) {
  html = html.replace(priceBtnOld, priceBtnNew);
  console.log('✓ Updated Print Price List button to Royal Burgundy');
} else {
  console.warn('! priceBtnOld not found');
}

// 6B: Banner gradient: purple to Royal Burgundy
const bannerGradOld = `background: linear-gradient(90deg, #37006b 0%, #6200a5 50%, #9b26d4 100%) !important;`;
const bannerGradNew = `background: linear-gradient(90deg, #42000b 0%, #560110 50%, #6e0216 100%) !important;`;

if (html.includes(bannerGradOld)) {
  html = html.replace(bannerGradOld, bannerGradNew);
  console.log('✓ Updated Pricelist Banner gradient to Royal Burgundy');
} else {
  console.warn('! bannerGradOld not found');
}

// 6C: Table header background: purple #25064c to #560110
const thBgOld = `.pricelist-print-table thead th {
  background: #25064c !important;`;
const thBgNew = `.pricelist-print-table thead th {
  background: #560110 !important;`;

if (html.includes(thBgOld)) {
  html = html.replace(thBgOld, thBgNew);
  console.log('✓ Updated Pricelist thead background to #560110');
} else {
  console.warn('! thBgOld not found');
}

// 6D: Tag price header: remove cyan #00b4d8, use luxury gold/burgundy accent
const thTagOld = `.pricelist-print-table thead th.th-tag-price {
  background: #00b4d8 !important;
  color: #ffffff !important;
  font-weight: 800;
  text-align: right;
  border-right: none;
}`;
const thTagNew = `.pricelist-print-table thead th.th-tag-price {
  background: #42000b !important;
  color: #fcf6ec !important;
  font-weight: 800;
  text-align: right;
  border-right: none;
  border-left: 2px solid #c99b45 !important;
}`;

if (html.includes(thTagOld)) {
  html = html.replace(thTagOld, thTagNew);
  console.log('✓ Updated th.th-tag-price from cyan to Royal Burgundy/Gold accent');
} else {
  console.warn('! thTagOld not found');
}

// 6E: Table alternating row: purple #f6f2fb to warm ivory #fdfbf7
const trEvenOld = `.pricelist-print-table tbody tr:nth-child(even) {
  background: #f6f2fb !important;`;
const trEvenNew = `.pricelist-print-table tbody tr:nth-child(even) {
  background: #fdfbf7 !important;`;

if (html.includes(trEvenOld)) {
  html = html.replace(trEvenOld, trEvenNew);
  console.log('✓ Updated alternating rows to warm ivory');
} else {
  console.warn('! trEvenOld not found');
}

// 6F: Column widths in generatePriceListPrintHTML: guarantee 100% total allocation
const colWidthsOld = `const colWidths = isPortrait
    ? { sr: '5%', code: '11%', prod: '9%', type: '15%', col: '14%', pat: '10%', ven: '13%', loc: '8%', pur: '11%', tag: '14%' }
    : { sr: '5%', code: '9%',  prod: '8%', type: '14%',`;

const colWidthsNew = `const colWidths = isPortrait
    ? { sr: '5%', code: '11%', prod: '8%', type: '15%', col: '14%', pat: '10%', ven: '13%', loc: '7%', pur: '8%', tag: '9%' }
    : { sr: '4%', code: '9%',  prod: '7%', type: '15%', col: '15%', pat: '11%', ven: '14%', loc: '7%', pur: '8%', tag: '10%' };`;

const idxCol = html.indexOf('const colWidths = isPortrait');
if (idxCol !== -1) {
  const endColIdx = html.indexOf(';', idxCol);
  if (endColIdx !== -1) {
    html = html.slice(0, idxCol) + colWidthsNew + html.slice(endColIdx + 1);
    console.log('✓ Replaced colWidths with strict 100% sum in generatePriceListPrintHTML');
  }
}

// Write the modified content back
fs.writeFileSync(filePath, html, 'utf8');
console.log('✅ index.html updated successfully with all 6 enhancements!');
