const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'index.html');
let html = fs.readFileSync(filePath, 'utf8');

console.log('=== PATCH 1: Inventory Single-Line Toolbar ===');
const filterStartIdx = html.indexOf('<div class="table-tools" style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0;padding:0;">');
const filterEndMarker = '<span class="bulk-count" style="display:none;"></span>\' +';
const filterEndIdx = html.indexOf(filterEndMarker, filterStartIdx);

if (filterStartIdx !== -1 && filterEndIdx !== -1) {
  const replacement = `<div class="table-tools inv-single-row-toolbar" style="display:flex !important;flex-wrap:nowrap !important;overflow-x:auto !important;align-items:center !important;gap:5px !important;margin:0 !important;padding:2px 0 !important;scrollbar-width:thin;">' +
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
      '<span class="bulk-count" style="display:none;"></span>' +`;

  html = html.slice(0, filterStartIdx) + replacement + html.slice(filterEndIdx + filterEndMarker.length);
  console.log('✓ Successfully patched Inventory Toolbar to 1-Line layout');
} else {
  console.warn('! Could not find indices for filterStartIdx or filterEndIdx');
}


console.log('=== PATCH 2: Luxury Saree Product Details Popup (openProductDetailsModal) ===');
const modalStartMarker = 'function openProductDetailsModal(code) {';
const modalEndMarker = 'window.openProductDetailsModal = openProductDetailsModal;';
const mStartIdx = html.indexOf(modalStartMarker);
const mEndIdx = html.indexOf(modalEndMarker, mStartIdx);

if (mStartIdx !== -1 && mEndIdx !== -1) {
  const newModalFunction = `function openProductDetailsModal(code) {
  const cleanCode = String(code || '').trim().toUpperCase();
  let item = (typeof inventoryRecords !== 'undefined' ? inventoryRecords : []).find(r => String(r.code || '').trim().toUpperCase() === cleanCode);
  if (!item && typeof products !== 'undefined') {
    item = products.find(r => String(r.code || '').trim().toUpperCase() === cleanCode);
  }
  if (!item) {
    toast('Product record not found: ' + code);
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
    ? '<div style="width:105px;height:105px;border-radius:10px;overflow:hidden;border:1px solid #ebd7b3;box-shadow:0 2px 8px rgba(0,0,0,0.06);flex-shrink:0;"><img src="' + r.imageUrl + '" alt="Saree" style="width:100%;height:100%;object-fit:cover;"></div>'
    : '<div style="width:96px;height:96px;border-radius:10px;background:linear-gradient(135deg, #fdf8ee, #f5ebd9);border:1px solid #ebd7b3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;flex-shrink:0;"><span style="font-size:28px;">🥻</span><span style="font-size:9.5px;color:#8a6519;font-weight:600;">' + escapeMaster(r.pattern || 'Tissue') + '</span></div>';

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
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg> Procurement &amp; Landed Cost' +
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
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg> Retail Pricing &amp; Stock Status' +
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
        '<button type="button" class="btn light" onclick="closeModal(); go(\\'Price Tag\\');" title="Open price tag generator" style="display:inline-flex;align-items:center;gap:6px;padding:7px 16px;font-size:12.5px;border-radius:6px;font-weight:600;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg> View Price Tag</button>' +
        '<button type="button" class="btn gold" onclick="closeModal(); openEditInventoryModal(\\'' + escapeMaster(r.code) + '\\');" style="background:#560110 !important;color:#fff !important;display:inline-flex;align-items:center;gap:6px;padding:7px 18px;font-size:12.5px;border-radius:6px;font-weight:700;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Edit Product &amp; Pricing</button>' +
      '</div>' +
    '</div>';

  document.getElementById('modalback').style.display = 'flex';
}
window.openProductDetailsModal = openProductDetailsModal;`;

  html = html.slice(0, mStartIdx) + newModalFunction + html.slice(mEndIdx + modalEndMarker.length);
  console.log('✓ Successfully patched openProductDetailsModal to Luxury Enterprise UI/UX');
} else {
  console.warn('! Could not find mStartIdx or mEndIdx');
}


console.log('=== PATCH 3: Invoice Page paidByAccounts Declaration ===');
const invTargetStr = `const types=[...new Set(invoiceRecords.map(r=>r.productType).filter(Boolean))].sort();`;
const invReplaceStr = `const types=[...new Set(invoiceRecords.map(r=>r.productType).filter(Boolean))].sort();
 const paidByAccounts = [...new Set(invoiceRecords.map(r=>(r.paidByAccount||'').trim()).filter(Boolean))].sort();`;

if (html.includes(invTargetStr)) {
  html = html.replace(invTargetStr, invReplaceStr);
  console.log('✓ Added paidByAccounts calculation to invoicePage()');
} else {
  console.warn('! invTargetStr not found in html');
}

fs.writeFileSync(filePath, html, 'utf8');
console.log('✅ All 3 remaining patches applied cleanly to index.html!');
