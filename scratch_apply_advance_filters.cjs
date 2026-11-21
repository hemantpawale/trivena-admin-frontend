const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

function replaceFlexible(content, targetStr, replacementStr) {
  const normContent = content.replace(/\r\n/g, '\n');
  const normTarget = targetStr.replace(/\r\n/g, '\n');
  const normReplacement = replacementStr.replace(/\r\n/g, '\n');

  if (!normContent.includes(normTarget)) {
    console.error('Target not found:', normTarget.slice(0, 100));
    return content;
  }
  const replaced = normContent.replace(normTarget, normReplacement);
  return replaced.replace(/\n/g, '\r\n');
}

// =========================================================================
// 1. UPDATE inventoryFilters and getFilteredInventory()
// =========================================================================
const oldInvFilters = `let inventoryFilters = {
  search: '',
  vendor: '',
  pattern: '',
  color: '',
  status: '',
  segment: 'all',
  sortCol: 'sr',
  sortAsc: true
};`;

const newInvFilters = `let inventoryFilters = {
  search: '',
  vendor: '',
  pattern: '',
  color: '',
  type: '',
  status: '',
  marginRange: '',
  priceRange: '',
  sortCol: 'sr',
  sortAsc: true
};`;

html = replaceFlexible(html, oldInvFilters, newInvFilters);
console.log('1. Updated inventoryFilters state');

// Update getFilteredInventory() to handle new advance filter fields
const oldFilteredLogic = `  // Segment filtering
  if (seg === 'in_stock') {
    list = list.filter(r => (Number(r.stock) > 0 && r.status !== 'Sold'));
  } else if (seg === 'sold') {
    list = list.filter(r => (Number(r.sold) > 0 || r.status === 'Sold'));
  } else if (seg === 'high_margin') {
    list = list.filter(r => Number(r.margin || 0) >= 95);
  } else if (seg === 'premium') {
    list = list.filter(r => Number(r.tag || r.calcPrice || 0) >= 1500);
  } else if (seg === 'budget') {
    list = list.filter(r => Number(r.tag || r.calcPrice || 0) < 1500);
  }`;

const newFilteredLogic = `  const t = String(inventoryFilters.type || '').trim();
  const mRange = String(inventoryFilters.marginRange || '').trim();
  const pRange = String(inventoryFilters.priceRange || '').trim();

  if (t) {
    list = list.filter(r => String(r.type || '').trim().toLowerCase() === t.toLowerCase());
  }

  if (mRange === 'high') {
    list = list.filter(r => Number(r.margin || 0) >= 95);
  } else if (mRange === 'standard') {
    list = list.filter(r => Number(r.margin || 0) >= 70 && Number(r.margin || 0) < 95);
  } else if (mRange === 'low') {
    list = list.filter(r => Number(r.margin || 0) < 70);
  }

  if (pRange === 'budget') {
    list = list.filter(r => Number(r.tag || r.calcPrice || 0) < 1000);
  } else if (pRange === 'mid') {
    list = list.filter(r => Number(r.tag || r.calcPrice || 0) >= 1000 && Number(r.tag || r.calcPrice || 0) <= 1500);
  } else if (pRange === 'premium') {
    list = list.filter(r => Number(r.tag || r.calcPrice || 0) > 1500);
  }`;

html = replaceFlexible(html, oldFilteredLogic, newFilteredLogic);
console.log('2. Updated getFilteredInventory() logic');

// =========================================================================
// 2. REWRITE inventoryPage() to REMOVE 6 KPI cards & segment pills,
//    and ADD the comprehensive ADVANCE FILTER BAR
// =========================================================================
const oldInventoryPageHeaderToTable = `  return header(
    'SALES &amp; FINANCE',
    'Inventory Management',
    'Primary store inventory, landing cost analysis, margin calculation, and real-time stock control.',
    '<div style="display:flex;gap:6px;align-items:center;">' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'
  ) +
  
  // ── 3. INVENTORY DASHBOARD SUMMARY CARDS (6 CARDS) ──
  '<div class="inv-summary-grid">' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Total Products</span><span class="inv-kpi-icon">📦</span></div>' +
      '<div class="inv-kpi-val">' + totalProducts + '</div>' +
      '<div class="inv-kpi-sub">Unique SKU entries registered</div>' +
    '</div>' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Total Stock Value</span><span class="inv-kpi-icon">💎</span></div>' +
      '<div class="inv-kpi-val" style="color:#560110;">' + money(totalStockValue) + '</div>' +
      '<div class="inv-kpi-sub">Realized potential asset value</div>' +
    '</div>' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Total Purchase Amount</span><span class="inv-kpi-icon">🏷️</span></div>' +
      '<div class="inv-kpi-val">' + money(totalPurchase) + '</div>' +
      '<div class="inv-kpi-sub">Direct inventory investment</div>' +
    '</div>' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Total Landing Cost</span><span class="inv-kpi-icon">🚚</span></div>' +
      '<div class="inv-kpi-val">' + money(totalLanding) + '</div>' +
      '<div class="inv-kpi-sub">Purchase + landed freight/handling</div>' +
    '</div>' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Average Margin %</span><span class="inv-kpi-icon">📈</span></div>' +
      '<div class="inv-kpi-val" style="color:#198754;">' + avgMargin + '%</div>' +
      '<div class="inv-kpi-sub">Profit markup on landing cost</div>' +
    '</div>' +
    '<div class="inv-kpi-card">' +
      '<div class="inv-kpi-head"><span class="inv-kpi-title">Total Available Stock</span><span class="inv-kpi-icon">🥻</span></div>' +
      '<div class="inv-kpi-val" style="color:#b7791f;">' + totalStock + ' <span style="font-size:12px;font-weight:600;">pcs</span></div>' +
      '<div class="inv-kpi-sub">' + (totalProducts - totalStock) + ' items sold</div>' +
    '</div>' +
  '</div>' +

  // ── 4. MODERN ADVANCED FILTER & BULK TOOLBAR PANEL ──
  '<div class="panel" style="padding:16px 18px;margin-bottom:16px;">' +
    // Trending Quick Status Segment Pills
    '<div class="inv-segment-bar">' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'all' ? ' active' : '') + '" onclick="setInventorySegment(&quot;all&quot;)">All <span class="inv-segment-count">' + countAll + '</span></button>' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'in_stock' ? ' active' : '') + '" onclick="setInventorySegment(&quot;in_stock&quot;)">In Stock <span class="inv-segment-count">' + countInStock + '</span></button>' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'sold' ? ' active' : '') + '" onclick="setInventorySegment(&quot;sold&quot;)">Sold <span class="inv-segment-count">' + countSold + '</span></button>' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'high_margin' ? ' active' : '') + '" onclick="setInventorySegment(&quot;high_margin&quot;)">High Margin (≥95%) <span class="inv-segment-count">' + countHighMargin + '</span></button>' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'premium' ? ' active' : '') + '" onclick="setInventorySegment(&quot;premium&quot;)">Premium (≥₹1,500) <span class="inv-segment-count">' + countPremium + '</span></button>' +
      '<button type="button" class="inv-segment-pill' + (curSeg === 'budget' ? ' active' : '') + '" onclick="setInventorySegment(&quot;budget&quot;)">Budget (&lt;₹1,500) <span class="inv-segment-count">' + countBudget + '</span></button>' +
    '</div>' +

    // Filter Controls & Bulk Action Tools
    '<div class="table-tools" style="margin-bottom:8px;">' +
      '<div class="table-filter-group">' +
        '<div style="position:relative;display:inline-flex;align-items:center;flex:1 1 200px;min-width:180px;">' +
          '<input type="text" placeholder="Search Code, SKU, Type, Color, Vendor..." value="' + escapeMaster(inventoryFilters.search) + '" oninput="setInventorySearch(this.value)" style="width:100%;padding-right:26px;">' +
          (inventoryFilters.search ? '<span onclick="setInventorySearch(&quot;&quot;)" style="position:absolute;right:8px;cursor:pointer;font-weight:700;color:#991b1b;font-size:13px;" title="Clear search">×</span>' : '') +
        '</div>' +
        '<select onchange="setInventoryVendor(this.value)">' +
          '<option value="">All Vendors (' + vendors.length + ')</option>' +
          vendors.map(v => '<option value="' + escapeMaster(v) + '"' + (inventoryFilters.vendor === v ? ' selected' : '') + '>' + escapeMaster(v) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryPattern(this.value)">' +
          '<option value="">All Fabrics / Patterns (' + patterns.length + ')</option>' +
          patterns.map(p => '<option value="' + escapeMaster(p) + '"' + (inventoryFilters.pattern === p ? ' selected' : '') + '>' + escapeMaster(p) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryColor(this.value)">' +
          '<option value="">All Colors (' + colors.length + ')</option>' +
          colors.map(c => '<option value="' + escapeMaster(c) + '"' + (inventoryFilters.color === c ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
        '</select>' +
        '<select onchange="setInventoryStatus(this.value)">' +
          '<option value="">All Stock Statuses</option>' +
          '<option value="In Stock"' + (inventoryFilters.status === 'In Stock' ? ' selected' : '') + '>In Stock</option>' +
          '<option value="Low Stock"' + (inventoryFilters.status === 'Low Stock' ? ' selected' : '') + '>Low Stock</option>' +
          '<option value="Out of Stock"' + (inventoryFilters.status === 'Out of Stock' ? ' selected' : '') + '>Out of Stock</option>' +
          '<option value="Sold"' + (inventoryFilters.status === 'Sold' ? ' selected' : '') + '>Sold</option>' +
        '</select>' +
        '<select onchange="setInventorySortDropdown(this.value)">' +
          '<option value="sr-asc"' + (inventoryFilters.sortCol === 'sr' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Sr. No. (1-' + totalProducts + ')</option>' +
          '<option value="code-asc"' + (inventoryFilters.sortCol === 'code' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Code (A → Z)</option>' +
          '<option value="tag-desc"' + (inventoryFilters.sortCol === 'tag' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag Price (High → Low)</option>' +
          '<option value="tag-asc"' + (inventoryFilters.sortCol === 'tag' && inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Tag Price (Low → High)</option>' +
          '<option value="landing-desc"' + (inventoryFilters.sortCol === 'landing' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Landing Cost (High → Low)</option>' +
          '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin % (High → Low)</option>' +
          '<option value="actualSelling-desc"' + (inventoryFilters.sortCol === 'actualSelling' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Actual Selling (High → Low)</option>' +
        '</select>' +
        '<button type="button" class="btn light" onclick="resetInventoryFilters()" style="height:38px;padding:6px 14px;font-size:12px;font-weight:600;" title="Reset all filters">Reset</button>' +
      '</div>' +
      '<div class="bulk-tools" id="invBulkTools">' +
        '<span class="bulk-count">0 selected</span>' +
        '<button class="bulk-delete" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>' +
      '</div>' +
    '</div>' +

    // Active Filter Badges/Chips
    activeChipsHtml +

    // ── 5. LUXURY INVENTORY TABLE MATCHING USER REFERENCE DESIGN ──
    '<div class="tablewrap" id="inventoryTableWrap">';`;

const newInventoryPageHeaderToTable = `  const types = [...new Set(all.map(r => String(r.type || '').trim()).filter(Boolean))].sort();

  return header(
    'SALES &amp; FINANCE',
    'Inventory Management',
    'Primary store inventory, landing cost analysis, margin calculation, and real-time stock control.',
    '<div style="display:flex;gap:6px;align-items:center;">' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'
  ) +

  // ── ADVANCE FILTER & BULK TOOLBAR PANEL (SPACE-OPTIMIZED) ──
  '<div class="panel" style="padding:14px 16px;margin-bottom:12px;border:1px solid #ebd7b3;border-radius:10px;background:#ffffff;box-shadow:0 1px 3px rgba(42,32,24,0.04);">' +
    '<div class="table-tools" style="margin-bottom:4px;gap:10px;align-items:center;flex-wrap:wrap;">' +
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
          '<option value="margin-desc"' + (inventoryFilters.sortCol === 'margin' && !inventoryFilters.sortAsc ? ' selected' : '') + '>Sort: Margin (High → Low)</option>' +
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
  '</div>' +

  // ── LUXURY SPACE-OPTIMIZED INVENTORY TABLE ──
  '<div class="tablewrap" id="inventoryTableWrap">';`;

html = replaceFlexible(html, oldInventoryPageHeaderToTable, newInventoryPageHeaderToTable);
console.log('3. Rewrote inventoryPage() with Advance Filter and without stat cards or pills');

// Add helper setters for inventory filters
const oldResetInv = `function resetInventoryFilters() {
  inventoryFilters = {
    search: '',
    vendor: '',
    pattern: '',
    color: '',
    status: '',
    segment: 'all',
    sortCol: 'sr',
    sortAsc: true
  };
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('inventory');
  render();
}`;

const newResetInv = `function setInventoryType(val) {
  inventoryFilters.type = val;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('inventory');
  render();
}
function setInventoryMarginRange(val) {
  inventoryFilters.marginRange = val;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('inventory');
  render();
}
function setInventoryPriceRange(val) {
  inventoryFilters.priceRange = val;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('inventory');
  render();
}
function resetInventoryFilters() {
  inventoryFilters = {
    search: '',
    vendor: '',
    pattern: '',
    color: '',
    type: '',
    status: '',
    marginRange: '',
    priceRange: '',
    sortCol: 'sr',
    sortAsc: true
  };
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('inventory');
  render();
}`;

html = replaceFlexible(html, oldResetInv, newResetInv);
console.log('4. Added setInventoryType, setInventoryMarginRange, setInventoryPriceRange');

// =========================================================================
// 3. REWRITE exhibitionPage() to REMOVE 4 KPI cards & segment pills,
//    and ADD the comprehensive ADVANCE FILTER BAR
// =========================================================================
const oldExhibitionPageBody = `function exhibitionPage() {
  const all = Array.isArray(exhibitions) ? exhibitions : [];
  const today = new Date().toISOString().slice(0, 10);

  // Filter list
  let filtered = all.filter(e => {
    // Search filter
    if (exhibitionFilters.search) {
      const q = exhibitionFilters.search.trim().toLowerCase();
      const match = ((e.name || '') + ' ' + (e.area || '') + ' ' + (e.city || '') + ' ' + (e.contactPerson || '') + ' ' + (e.contactNumber || '')).toLowerCase();
      if (!match.includes(q)) return false;
    }
    // Segment filter
    const status = getExhibitionStatus(e).cls;
    if (exhibitionFilters.segment === 'upcoming' && status !== 'upcoming') return false;
    if (exhibitionFilters.segment === 'active' && status !== 'active') return false;
    if (exhibitionFilters.segment === 'completed' && status !== 'completed') return false;

    // City filter
    if (exhibitionFilters.city !== 'all' && (e.city || '').toLowerCase() !== exhibitionFilters.city.toLowerCase()) return false;

    return true;
  });

  // Calculate metrics
  const totalCount = all.length;
  const totalCharges = all.reduce((sum, e) => sum + Number(e.charges || 0), 0);
  const activeCount = all.filter(e => getExhibitionStatus(e).cls === 'active').length;
  const upcomingCount = all.filter(e => getExhibitionStatus(e).cls === 'upcoming').length;
  const completedCount = all.filter(e => getExhibitionStatus(e).cls === 'completed').length;
  const cities = [...new Set(all.map(e => (e.city || '').trim()).filter(Boolean))].sort();

  // Pagination
  const s = (typeof trivenaPagi !== 'undefined') ? trivenaPagi.getState('exhibition', 10) : { page: 1, pageSize: 10 };
  const totalFiltered = filtered.length;
  const pageSize = s.pageSize;
  const totalPages = pageSize === -1 ? 1 : Math.max(1, Math.ceil(totalFiltered / pageSize));
  if (s.page > totalPages) s.page = totalPages;
  const curPage = s.page;
  const startIdx = totalFiltered === 0 ? 0 : (pageSize === -1 ? 1 : (curPage - 1) * pageSize + 1);
  const endIdx = pageSize === -1 ? totalFiltered : Math.min(curPage * pageSize, totalFiltered);
  const pagedList = pageSize === -1 ? filtered : filtered.slice((curPage - 1) * pageSize, curPage * pageSize);

  // Pagination Controls
  let pageButtonsHtml = '';
  const makePagiNumBtn = (p, label, isActive = false) => {
    return '<button type="button" class="trivena-clean-pagi-num' + (isActive ? ' active' : '') + '" onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + p + ')">' + label + '</button>';
  };
  const prevDisabled = curPage <= 1;
  const nextDisabled = curPage >= totalPages;

  pageButtonsHtml += '<button type="button" class="trivena-clean-pagi-arrow' + (prevDisabled ? ' disabled' : '') + '" ' + (prevDisabled ? 'disabled' : '') + ' onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + (curPage - 1) + ')" title="Previous Page">‹</button>';

  let startP = Math.max(1, curPage - 1);
  let endP = Math.min(totalPages, curPage + 1);
  if (curPage === 1) endP = Math.min(totalPages, 3);
  if (curPage === totalPages) startP = Math.max(1, totalPages - 2);

  if (startP > 1) {
    pageButtonsHtml += makePagiNumBtn(1, '1', curPage === 1);
    if (startP > 2) pageButtonsHtml += '<span class="trivena-clean-pagi-ellipsis">...</span>';
  }
  for (let p = startP; p <= endP; p++) {
    pageButtonsHtml += makePagiNumBtn(p, p, p === curPage);
  }
  if (endP < totalPages) {
    if (endP < totalPages - 1) pageButtonsHtml += '<span class="trivena-clean-pagi-ellipsis">...</span>';
    pageButtonsHtml += makePagiNumBtn(totalPages, totalPages, curPage === totalPages);
  }
  pageButtonsHtml += '<button type="button" class="trivena-clean-pagi-arrow' + (nextDisabled ? ' disabled' : '') + '" ' + (nextDisabled ? 'disabled' : '') + ' onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + (curPage + 1) + ')" title="Next Page">›</button>';

  const pagiBarHtml = '<div class="trivena-clean-pagi-wrap">' +
    '<div class="trivena-clean-pagi-left">' +
      '<span>Showing <strong>' + startIdx + '</strong> to <strong>' + endIdx + '</strong> of <strong>' + totalFiltered + '</strong> exhibitions</span>' +
      '<span style="display:inline-flex;align-items:center;gap:4px;">' +
        'Show ' +
        '<select class="trivena-clean-pagi-select" onchange="trivenaPagi.setPageSize(&quot;exhibition&quot;, this.value)">' +
          [10, 25, 50, 100, -1].map(sz => '<option value="' + sz + '"' + (pageSize === sz ? ' selected' : '') + '>' + (sz === -1 ? 'All' : sz) + '</option>').join('') +
        '</select>' +
        ' per page' +
      '</span>' +
    '</div>' +
    '<div class="trivena-clean-pagi-card">' +
      pageButtonsHtml +
    '</div>' +
  '</div>';

  // Table rows
  const rowsHtml = pagedList.map((e, idx) => {
    const rowNum = (curPage - 1) * (pageSize === -1 ? 0 : pageSize) + idx + 1;
    const st = getExhibitionStatus(e);
    const safeName = escapeMaster(e.name || 'Untitled Exhibition');
    const safeArea = escapeMaster(e.area || '—');
    const safeCity = escapeMaster(e.city || '—');
    const safeContact = escapeMaster(e.contactPerson || '—');
    const rawNumber = String(e.contactNumber || '').trim();
    const safeNumber = escapeMaster(rawNumber || '—');
    const phoneLink = rawNumber ? \`<a href="tel:\${rawNumber.replace(/[^0-9+]/g, '')}" class="tel-link" title="Call \${safeContact}">📞 \${safeNumber}</a>\` : '—';

    return \`<tr>
      <td class="select-col">
        <input class="row-select" type="checkbox" data-kind="exhibition" data-value="\${escapeMaster(e.id)}" onchange="updateBulkToolbar(this.closest('.tablewrap'))" aria-label="Select \${safeName}">
      </td>
      <td class="col-sr">\${rowNum}</td>
      <td>
        <div style="font-weight:700;color:#560110;font-size:13px;margin-bottom:2px;">\${safeName}</div>
        <div style="display:inline-flex;gap:6px;align-items:center;">
          <span class="exh-status-tag \${st.cls}">\${st.label}</span>
          \${e.notes ? \`<span style="font-size:11px;color:#8c8275;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">\${escapeMaster(e.notes)}</span>\` : ''}
        </div>
      </td>
      <td>
        <div style="font-weight:500;color:#2a2018;margin-bottom:2px;">\${safeArea}</div>
        <span class="exh-city-pill">\${safeCity}</span>
      </td>
      <td>
        <div class="exh-date-badge">📅 \${formatExhibitionDate(e.fromDate)}</div>
      </td>
      <td>
        <div class="exh-date-badge">📅 \${formatExhibitionDate(e.toDate)}</div>
      </td>
      <td class="money" style="font-weight:700;color:#560110;font-size:13px;">
        \${money(e.charges)}
      </td>
      <td style="font-weight:600;color:#3d3126;">
        \${safeContact}
      </td>
      <td>
        \${phoneLink}
      </td>
      <td style="text-align:right;">
        <div class="rowactions" style="justify-content:flex-end;">
          <button type="button" class="actionbtn" onclick="viewExhibition('\${escapeMaster(e.id)}')" title="View full exhibition details">View</button>
          <button type="button" class="actionbtn" onclick="openEditExhibitionModal('\${escapeMaster(e.id)}')" title="Edit exhibition">Edit</button>
          <button type="button" class="actionbtn danger" onclick="deleteExhibition('\${escapeMaster(e.id)}')" title="Delete exhibition">Delete</button>
        </div>
      </td>
    </tr>\`;
  }).join('');

  return \`
    \${header('SALES & FINANCE', 'Exhibition Management', 'Manage boutique exhibition stalls, venues, event dates, coordinator contacts, and venue charges.', '<button type="button" class="btn gold" onclick="openAddExhibitionModal()" style="box-shadow:0 2px 6px rgba(86,1,16,0.18);">＋ Add Exhibition</button>')}

    <!-- Stat Summary Cards -->
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:16px;">
      <div class="card" style="padding:16px;background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;box-shadow:0 1px 3px rgba(42,32,24,0.04);">
        <div style="font-size:11px;font-weight:700;color:#8c8275;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Total Exhibitions</div>
        <div style="font:700 24px Georgia,serif;color:#560110;">\${totalCount}</div>
        <div style="font-size:11.5px;color:#8c8275;margin-top:3px;">Registered event showcases</div>
      </div>
      <div class="card" style="padding:16px;background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;box-shadow:0 1px 3px rgba(42,32,24,0.04);">
        <div style="font-size:11px;font-weight:700;color:#8c8275;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Total Stall Charges</div>
        <div style="font:700 24px Georgia,serif;color:#560110;">\${money(totalCharges)}</div>
        <div style="font-size:11.5px;color:#8c8275;margin-top:3px;">Direct venue investments</div>
      </div>
      <div class="card" style="padding:16px;background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;box-shadow:0 1px 3px rgba(42,32,24,0.04);">
        <div style="font-size:11px;font-weight:700;color:#8c8275;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Active & Upcoming</div>
        <div style="font:700 24px Georgia,serif;color:#560110;">\${activeCount + upcomingCount}</div>
        <div style="font-size:11.5px;color:#8c8275;margin-top:3px;">\${activeCount} active · \${upcomingCount} upcoming</div>
      </div>
      <div class="card" style="padding:16px;background:#ffffff;border:1px solid #ebd7b3;border-radius:10px;box-shadow:0 1px 3px rgba(42,32,24,0.04);">
        <div style="font-size:11px;font-weight:700;color:#8c8275;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Cities Covered</div>
        <div style="font:700 24px Georgia,serif;color:#560110;">\${cities.length}</div>
        <div style="font-size:11.5px;color:#8c8275;margin-top:3px;">\${cities.slice(0, 3).join(', ') || 'No locations'}</div>
      </div>
    </div>

    <!-- Segment Filter Pills -->
    <div class="inv-segment-bar" style="margin-bottom:12px;">
      <button type="button" class="inv-segment-pill \${exhibitionFilters.segment === 'all' ? 'active' : ''}" onclick="setExhibitionSegment('all')">
        <span>All</span>
        <span class="inv-segment-count">\${totalCount}</span>
      </button>
      <button type="button" class="inv-segment-pill \${exhibitionFilters.segment === 'upcoming' ? 'active' : ''}" onclick="setExhibitionSegment('upcoming')">
        <span>Upcoming</span>
        <span class="inv-segment-count">\${upcomingCount}</span>
      </button>
      <button type="button" class="inv-segment-pill \${exhibitionFilters.segment === 'active' ? 'active' : ''}" onclick="setExhibitionSegment('active')">
        <span>Active Now</span>
        <span class="inv-segment-count">\${activeCount}</span>
      </button>
      <button type="button" class="inv-segment-pill \${exhibitionFilters.segment === 'completed' ? 'active' : ''}" onclick="setExhibitionSegment('completed')">
        <span>Completed</span>
        <span class="inv-segment-count">\${completedCount}</span>
      </button>
    </div>

    <!-- Toolbar: Search & Bulk Controls -->
    <div class="table-tools" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:10px 0 8px;flex-wrap:wrap;">
      <div style="display:flex;align-items:center;gap:10px;flex:1;max-width:540px;">
        <div style="position:relative;flex:1;">
          <span style="position:absolute;left:11px;top:10px;color:#9b8c7b;pointer-events:none;font-size:13px;">🔍</span>
          <input type="search" placeholder="Search exhibition name, city, area, coordinator..." value="\${escapeMaster(exhibitionFilters.search)}" onchange="setExhibitionSearch(this.value)" onkeydown="if(event.key==='Enter')setExhibitionSearch(this.value)" style="width:100%;height:38px;padding:0 12px 0 34px;border:1px solid #dcd1c2;border-radius:8px;background:#ffffff;font-size:12.5px;color:#2a2018;outline:none;box-sizing:border-box;">
        </div>
        <select onchange="setExhibitionCity(this.value)" style="height:38px;padding:0 10px;border:1px solid #dcd1c2;border-radius:8px;background:#ffffff;font-size:12px;font-weight:600;color:#560110;cursor:pointer;">
          <option value="all" \${exhibitionFilters.city === 'all' ? 'selected' : ''}>All Cities (\${cities.length})</option>
          \${cities.map(c => \`<option value="\${escapeMaster(c)}" \${exhibitionFilters.city.toLowerCase() === c.toLowerCase() ? 'selected' : ''}>\${escapeMaster(c)}</option>\`).join('')}
        </select>
      </div>

      <div class="bulk-tools" style="display:flex;align-items:center;gap:10px;">
        <span class="bulk-count" style="font-size:12px;font-weight:600;color:#6d6255;">0 selected</span>
        <button type="button" class="actionbtn danger bulk-delete" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>
      </div>
    </div>`;

const newExhibitionPageBody = `let exhibitionFilters = {
  search: '',
  city: 'all',
  status: 'all',
  timeline: 'all',
  chargesRange: 'all',
  sort: 'date-asc'
};

function resetExhibitionFilters() {
  exhibitionFilters = {
    search: '',
    city: 'all',
    status: 'all',
    timeline: 'all',
    chargesRange: 'all',
    sort: 'date-asc'
  };
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('exhibition');
  render();
}

function setExhibitionStatus(status) {
  exhibitionFilters.status = status;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('exhibition');
  render();
}

function setExhibitionTimeline(timeline) {
  exhibitionFilters.timeline = timeline;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('exhibition');
  render();
}

function setExhibitionChargesRange(range) {
  exhibitionFilters.chargesRange = range;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('exhibition');
  render();
}

function setExhibitionSort(sort) {
  exhibitionFilters.sort = sort;
  if (typeof trivenaPagi !== 'undefined') trivenaPagi.reset('exhibition');
  render();
}

function exhibitionPage() {
  const all = Array.isArray(exhibitions) ? exhibitions : [];
  const today = new Date().toISOString().slice(0, 10);

  // Filter list with rich advance filters
  let filtered = all.filter(e => {
    // Search
    if (exhibitionFilters.search) {
      const q = exhibitionFilters.search.trim().toLowerCase();
      const match = ((e.name || '') + ' ' + (e.area || '') + ' ' + (e.city || '') + ' ' + (e.contactPerson || '') + ' ' + (e.contactNumber || '') + ' ' + (e.notes || '')).toLowerCase();
      if (!match.includes(q)) return false;
    }

    // City
    if (exhibitionFilters.city !== 'all' && (e.city || '').toLowerCase() !== exhibitionFilters.city.toLowerCase()) return false;

    // Status
    const st = getExhibitionStatus(e).cls;
    if (exhibitionFilters.status !== 'all' && st !== exhibitionFilters.status) return false;

    // Timeline / Date
    if (exhibitionFilters.timeline !== 'all') {
      const from = e.fromDate || '';
      const to = e.toDate || from;
      const now = new Date();
      const curMonth = (now.getMonth() + 1).toString().padStart(2, '0');
      const curYear = now.getFullYear().toString();
      const ym = curYear + '-' + curMonth;

      if (exhibitionFilters.timeline === 'this_month') {
        if (!from.startsWith(ym) && !to.startsWith(ym)) return false;
      } else if (exhibitionFilters.timeline === 'next_30') {
        const d30 = new Date(now.getTime() + 30 * 86400000).toISOString().slice(0, 10);
        if (from < today || from > d30) return false;
      } else if (exhibitionFilters.timeline === 'next_90') {
        const d90 = new Date(now.getTime() + 90 * 86400000).toISOString().slice(0, 10);
        if (from < today || from > d90) return false;
      } else if (exhibitionFilters.timeline === 'past') {
        if (to >= today) return false;
      }
    }

    // Charges Range
    if (exhibitionFilters.chargesRange !== 'all') {
      const c = Number(e.charges || 0);
      if (exhibitionFilters.chargesRange === 'under_30k' && c >= 30000) return false;
      if (exhibitionFilters.chargesRange === '30k_50k' && (c < 30000 || c > 50000)) return false;
      if (exhibitionFilters.chargesRange === 'above_50k' && c <= 50000) return false;
    }

    return true;
  });

  // Sorting
  const sortKey = exhibitionFilters.sort || 'date-asc';
  filtered.sort((a, b) => {
    if (sortKey === 'date-asc') return String(a.fromDate || '').localeCompare(String(b.fromDate || ''));
    if (sortKey === 'date-desc') return String(b.fromDate || '').localeCompare(String(a.fromDate || ''));
    if (sortKey === 'charges-desc') return (Number(b.charges || 0)) - (Number(a.charges || 0));
    if (sortKey === 'charges-asc') return (Number(a.charges || 0)) - (Number(b.charges || 0));
    if (sortKey === 'name-asc') return String(a.name || '').localeCompare(String(b.name || ''));
    if (sortKey === 'city-asc') return String(a.city || '').localeCompare(String(b.city || ''));
    return 0;
  });

  const cities = [...new Set(all.map(e => (e.city || '').trim()).filter(Boolean))].sort();

  // Active filter chips
  const activeChips = [];
  if (exhibitionFilters.search) {
    activeChips.push({ label: 'Search: "' + escapeMaster(exhibitionFilters.search) + '"', clear: 'setExhibitionSearch(&quot;&quot;)' });
  }
  if (exhibitionFilters.city !== 'all') {
    activeChips.push({ label: 'City: ' + escapeMaster(exhibitionFilters.city), clear: 'setExhibitionCity(&quot;all&quot;)' });
  }
  if (exhibitionFilters.status !== 'all') {
    const stLabels = { upcoming: 'Upcoming', active: 'Active Now', completed: 'Completed' };
    activeChips.push({ label: 'Status: ' + (stLabels[exhibitionFilters.status] || exhibitionFilters.status), clear: 'setExhibitionStatus(&quot;all&quot;)' });
  }
  if (exhibitionFilters.timeline !== 'all') {
    const tLabels = { this_month: 'This Month', next_30: 'Next 30 Days', next_90: 'Next 90 Days', past: 'Past Events' };
    activeChips.push({ label: 'Timeline: ' + (tLabels[exhibitionFilters.timeline] || exhibitionFilters.timeline), clear: 'setExhibitionTimeline(&quot;all&quot;)' });
  }
  if (exhibitionFilters.chargesRange !== 'all') {
    const cLabels = { under_30k: 'Under ₹30,000', '30k_50k': '₹30k–₹50k', above_50k: 'Above ₹50,000' };
    activeChips.push({ label: 'Charges: ' + (cLabels[exhibitionFilters.chargesRange] || exhibitionFilters.chargesRange), clear: 'setExhibitionChargesRange(&quot;all&quot;)' });
  }

  const activeChipsHtml = activeChips.length === 0 ? '' :
    '<div class="exh-active-chips" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 10px;background:#fcf9f4;border:1px solid #ebdcc5;border-radius:6px;margin-top:8px;">' +
      '<span style="font-size:11px;font-weight:700;color:#786c5e;text-transform:uppercase;letter-spacing:0.5px;margin-right:4px;">Active Filters:</span>' +
      activeChips.map(ch => '<span style="display:inline-flex;align-items:center;gap:5px;background:#ffffff;border:1px solid #d8c8b8;color:#560110;padding:2px 8px;border-radius:12px;font-size:11px;font-weight:600;">' + ch.label + ' <span onclick="' + ch.clear + '" style="cursor:pointer;font-weight:800;color:#991b1b;margin-left:2px;font-size:12px;" title="Remove filter">×</span></span>').join('') +
      '<button type="button" onclick="resetExhibitionFilters()" style="background:none;border:none;color:#560110;font-size:11.5px;font-weight:700;text-decoration:underline;cursor:pointer;padding:2px 6px;margin-left:auto;">Clear All Filters</button>' +
    '</div>';

  // Pagination
  const s = (typeof trivenaPagi !== 'undefined') ? trivenaPagi.getState('exhibition', 10) : { page: 1, pageSize: 10 };
  const totalFiltered = filtered.length;
  const pageSize = s.pageSize;
  const totalPages = pageSize === -1 ? 1 : Math.max(1, Math.ceil(totalFiltered / pageSize));
  if (s.page > totalPages) s.page = totalPages;
  const curPage = s.page;
  const startIdx = totalFiltered === 0 ? 0 : (pageSize === -1 ? 1 : (curPage - 1) * pageSize + 1);
  const endIdx = pageSize === -1 ? totalFiltered : Math.min(curPage * pageSize, totalFiltered);
  const pagedList = pageSize === -1 ? filtered : filtered.slice((curPage - 1) * pageSize, curPage * pageSize);

  // Pagination Controls
  let pageButtonsHtml = '';
  const makePagiNumBtn = (p, label, isActive = false) => {
    return '<button type="button" class="trivena-clean-pagi-num' + (isActive ? ' active' : '') + '" onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + p + ')">' + label + '</button>';
  };
  const prevDisabled = curPage <= 1;
  const nextDisabled = curPage >= totalPages;

  pageButtonsHtml += '<button type="button" class="trivena-clean-pagi-arrow' + (prevDisabled ? ' disabled' : '') + '" ' + (prevDisabled ? 'disabled' : '') + ' onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + (curPage - 1) + ')" title="Previous Page">‹</button>';

  let startP = Math.max(1, curPage - 1);
  let endP = Math.min(totalPages, curPage + 1);
  if (curPage === 1) endP = Math.min(totalPages, 3);
  if (curPage === totalPages) startP = Math.max(1, totalPages - 2);

  if (startP > 1) {
    pageButtonsHtml += makePagiNumBtn(1, '1', curPage === 1);
    if (startP > 2) pageButtonsHtml += '<span class="trivena-clean-pagi-ellipsis">...</span>';
  }
  for (let p = startP; p <= endP; p++) {
    pageButtonsHtml += makePagiNumBtn(p, p, p === curPage);
  }
  if (endP < totalPages) {
    if (endP < totalPages - 1) pageButtonsHtml += '<span class="trivena-clean-pagi-ellipsis">...</span>';
    pageButtonsHtml += makePagiNumBtn(totalPages, totalPages, curPage === totalPages);
  }
  pageButtonsHtml += '<button type="button" class="trivena-clean-pagi-arrow' + (nextDisabled ? ' disabled' : '') + '" ' + (nextDisabled ? 'disabled' : '') + ' onclick="trivenaPagi.setPage(&quot;exhibition&quot;, ' + (curPage + 1) + ')" title="Next Page">›</button>';

  const pagiBarHtml = '<div class="trivena-clean-pagi-wrap">' +
    '<div class="trivena-clean-pagi-left">' +
      '<span>Showing <strong>' + startIdx + '</strong> to <strong>' + endIdx + '</strong> of <strong>' + totalFiltered + '</strong> exhibitions</span>' +
      '<span style="display:inline-flex;align-items:center;gap:4px;">' +
        'Show ' +
        '<select class="trivena-clean-pagi-select" onchange="trivenaPagi.setPageSize(&quot;exhibition&quot;, this.value)">' +
          [10, 25, 50, 100, -1].map(sz => '<option value="' + sz + '"' + (pageSize === sz ? ' selected' : '') + '>' + (sz === -1 ? 'All' : sz) + '</option>').join('') +
        '</select>' +
        ' per page' +
      '</span>' +
    '</div>' +
    '<div class="trivena-clean-pagi-card">' +
      pageButtonsHtml +
    '</div>' +
  '</div>';

  return header('SALES &amp; FINANCE', 'Exhibition Management', 'Manage boutique exhibition stalls, venues, event dates, coordinator contacts, and venue charges.', '<button type="button" class="btn gold" onclick="openAddExhibitionModal()" style="box-shadow:0 2px 6px rgba(86,1,16,0.18);">＋ Add Exhibition</button>') +

  // ── ADVANCE FILTER & BULK TOOLBAR PANEL (SPACE-OPTIMIZED) ──
  '<div class="panel" style="padding:14px 16px;margin-bottom:12px;border:1px solid #ebd7b3;border-radius:10px;background:#ffffff;box-shadow:0 1px 3px rgba(42,32,24,0.04);">' +
    '<div class="table-tools" style="margin-bottom:4px;gap:10px;align-items:center;flex-wrap:wrap;">' +
      '<div class="table-filter-group" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex:1;">' +
        // Search Input
        '<div style="position:relative;display:inline-flex;align-items:center;flex:1 1 200px;min-width:180px;">' +
          '<input type="search" placeholder="Search exhibition name, city, area, coordinator..." value="' + escapeMaster(exhibitionFilters.search) + '" oninput="setExhibitionSearch(this.value)" style="width:100%;height:36px;padding:0 26px 0 10px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;">' +
          (exhibitionFilters.search ? '<span onclick="setExhibitionSearch(&quot;&quot;)" style="position:absolute;right:8px;cursor:pointer;font-weight:700;color:#991b1b;font-size:13px;" title="Clear search">×</span>' : '') +
        '</div>' +
        // Advance Dropdowns
        '<select onchange="setExhibitionCity(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="all">All Cities (' + cities.length + ')</option>' +
          cities.map(c => '<option value="' + escapeMaster(c) + '"' + (exhibitionFilters.city.toLowerCase() === c.toLowerCase() ? ' selected' : '') + '>' + escapeMaster(c) + '</option>').join('') +
        '</select>' +
        '<select onchange="setExhibitionStatus(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="all">All Statuses</option>' +
          '<option value="upcoming"' + (exhibitionFilters.status === 'upcoming' ? ' selected' : '') + '>Upcoming</option>' +
          '<option value="active"' + (exhibitionFilters.status === 'active' ? ' selected' : '') + '>Active Now</option>' +
          '<option value="completed"' + (exhibitionFilters.status === 'completed' ? ' selected' : '') + '>Completed</option>' +
        '</select>' +
        '<select onchange="setExhibitionTimeline(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="all">All Dates</option>' +
          '<option value="this_month"' + (exhibitionFilters.timeline === 'this_month' ? ' selected' : '') + '>This Month</option>' +
          '<option value="next_30"' + (exhibitionFilters.timeline === 'next_30' ? ' selected' : '') + '>Next 30 Days</option>' +
          '<option value="next_90"' + (exhibitionFilters.timeline === 'next_90' ? ' selected' : '') + '>Next 90 Days</option>' +
          '<option value="past"' + (exhibitionFilters.timeline === 'past' ? ' selected' : '') + '>Past Events</option>' +
        '</select>' +
        '<select onchange="setExhibitionChargesRange(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="all">All Charges</option>' +
          '<option value="under_30k"' + (exhibitionFilters.chargesRange === 'under_30k' ? ' selected' : '') + '>Under ₹30,000</option>' +
          '<option value="30k_50k"' + (exhibitionFilters.chargesRange === '30k_50k' ? ' selected' : '') + '>₹30,000 – ₹50,000</option>' +
          '<option value="above_50k"' + (exhibitionFilters.chargesRange === 'above_50k' ? ' selected' : '') + '>Above ₹50,000</option>' +
        '</select>' +
        '<select onchange="setExhibitionSort(this.value)" style="height:36px;padding:0 8px;border:1px solid #dcd1c2;border-radius:6px;font-size:12px;color:#4a3b2c;background:#fff;">' +
          '<option value="date-asc"' + (exhibitionFilters.sort === 'date-asc' ? ' selected' : '') + '>Sort: Date (Nearest First)</option>' +
          '<option value="date-desc"' + (exhibitionFilters.sort === 'date-desc' ? ' selected' : '') + '>Sort: Date (Furthest First)</option>' +
          '<option value="charges-desc"' + (exhibitionFilters.sort === 'charges-desc' ? ' selected' : '') + '>Sort: Charges (High → Low)</option>' +
          '<option value="charges-asc"' + (exhibitionFilters.sort === 'charges-asc' ? ' selected' : '') + '>Sort: Charges (Low → High)</option>' +
          '<option value="name-asc"' + (exhibitionFilters.sort === 'name-asc' ? ' selected' : '') + '>Sort: Name (A → Z)</option>' +
          '<option value="city-asc"' + (exhibitionFilters.sort === 'city-asc' ? ' selected' : '') + '>Sort: City (A → Z)</option>' +
        '</select>' +
        '<button type="button" class="btn light" onclick="resetExhibitionFilters()" style="height:36px;padding:0 12px;font-size:12px;font-weight:600;" title="Reset all filters">Reset</button>' +
      '</div>' +
      '<div class="bulk-tools" style="display:flex;align-items:center;gap:10px;">' +
        '<span class="bulk-count">0 selected</span>' +
        '<button type="button" class="actionbtn danger bulk-delete" disabled onclick="bulkDeleteFromTable(this)">Delete Selected</button>' +
      '</div>' +
    '</div>' +

    // Active Filter Badges/Chips
    activeChipsHtml +
  '</div>';`;

html = replaceFlexible(html, oldExhibitionPageBody, newExhibitionPageBody);
console.log('5. Rewrote exhibitionPage() with Advance Filter and without stat cards or pills');

fs.writeFileSync('index.html', html, 'utf8');
console.log('All changes applied successfully!');
