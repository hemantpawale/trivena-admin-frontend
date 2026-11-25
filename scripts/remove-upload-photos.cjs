const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

console.log('Original index.html length:', html.length);

// 1. Remove Upload Excel button and invImportPanel from renderInventoryTab()
const oldInventoryHeaderSlice = `'<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
      '<button class="btn light" id="btnToggleInvImport" onclick="toggleInventoryImportPanel()" style="display:inline-flex;align-items:center;gap:5px;font-weight:600;"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> 📥 Upload Excel</button>' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'`;

const newInventoryHeaderSlice = `'<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
      '<button class="btn light" onclick="exportInventoryCSV()" title="Export complete 23-column inventory to CSV"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Export CSV</button>' +
      '<button class="btn gold" onclick="openAddInventoryModal()"><svg viewBox="0 0 24 24" style="width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> + Add Product</button>' +
    '</div>'`;

// Check if oldInventoryHeaderSlice is found
if (html.includes(oldInventoryHeaderSlice)) {
  html = html.replace(oldInventoryHeaderSlice, newInventoryHeaderSlice);
  console.log('✓ Successfully removed "Upload Excel" button from Inventory header');
} else {
  console.log('⚠ oldInventoryHeaderSlice not found directly, checking partial match...');
}

// Check invImportPanel
const invPanelStart = html.indexOf('<div class="panel import-panel" id="invImportPanel"');
const invPanelMarker = '<!-- ── INVENTORY EXCEL & PHOTO UPLOAD PANEL (MATCHING PURCHASE DETAILS) ── -->';
const invCommentMarker = '// ── INVENTORY EXCEL & PHOTO UPLOAD PANEL (MATCHING PURCHASE DETAILS) ──';

if (invPanelStart !== -1) {
  // Find where invImportPanel ends
  const afterPanelStart = html.indexOf('<div class="panel" style="padding:10px 14px;margin-bottom:12px;', invPanelStart);
  if (afterPanelStart !== -1) {
    // Find the comment right before invPanelStart if any
    let cutStart = invPanelStart;
    const commentIdx = html.lastIndexOf('// ── INVENTORY EXCEL', invPanelStart);
    if (commentIdx !== -1 && invPanelStart - commentIdx < 200) {
      cutStart = commentIdx;
    }
    // Remove from cutStart to afterPanelStart
    const cutEnd = afterPanelStart;
    console.log('Cutting invImportPanel from index', cutStart, 'to', cutEnd);
    html = html.slice(0, cutStart) + html.slice(cutEnd);
    console.log('✓ Successfully removed invImportPanel from Inventory tab');
  }
}

// 2. In purchasePage(), remove "2. Select Saree Photos (Optional)"
const oldPurchaseCardPhoto = `    <div class="bulk-upload-card">
     <div style="font-size:30px;margin-bottom:6px">🖼️</div>
     <div><strong>2. Select Saree Photos (Optional)</strong></div>
     <div class="muted" style="font-size:11px;margin:4px 0 10px">Select multiple saree photos (JPG, PNG, WEBP). Auto-matched to Code (TRIS) filename.</div>
     <label class="btn light" for="sareeBulkImagesFile" style="cursor:pointer;font-size:12px;padding:6px 14px">Browse Photos</label>
     <input type="file" id="sareeBulkImagesFile" accept="image/jpeg,image/png,image/webp" multiple onchange="handleBulkImagesSelect(this)" style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label="Upload Saree Photos">
     <div id="bulkImagesStatus" class="bulk-upload-status" style="display:none"></div>
    </div>`;

if (html.includes(oldPurchaseCardPhoto)) {
  html = html.replace(oldPurchaseCardPhoto, '');
  console.log('✓ Successfully removed "2. Select Saree Photos (Optional)" from purchasePage');
} else {
  // Let's check with regex or substring
  console.log('Checking purchasePage photos with regex...');
  const photoRegex = /<div class="bulk-upload-card">\s*<div[^>]*>🖼️<\/div>\s*<div><strong>2\.\s*Select Saree Photos \(Optional\)<\/strong><\/div>[\s\S]*?id="sareeBulkImagesFile"[\s\S]*?<\/div>\s*<\/div>/;
  if (photoRegex.test(html)) {
    html = html.replace(photoRegex, '');
    console.log('✓ Successfully removed "2. Select Saree Photos (Optional)" from purchasePage via regex');
  } else {
    console.log('⚠ purchasePage photo block not matched');
  }
}

// Also update "1. Choose Excel File" to "Choose Excel File" in purchasePage
html = html.replace(
  '<div><strong>1. Choose Excel File</strong></div>',
  '<div><strong>Choose Excel File</strong></div>'
);
html = html.replace(
  '<h3>Import Saree Excel with Product Images</h3>',
  '<h3>Import Saree Excel</h3>'
);
html = html.replace(
  'Upload your saree worksheet with optional product images auto-matched by Saree Code (e.g. TRIS101) or Image URL.',
  'Upload your saree worksheet containing Code (TRIS), SKU, Purchase Price, and Product Details.'
);
html = html.replace(
  'Download Template (with Image URL)',
  'Download Template'
);

// Center the single Excel card in purchasePage
html = html.replace(
  '<div class="bulk-upload-split">\n    <div class="bulk-upload-card">',
  '<div class="bulk-upload-split" style="grid-template-columns:1fr;max-width:540px;margin:0 auto;">\n    <div class="bulk-upload-card">'
);

// Toast message update
html = html.replace(
  "toast('Please choose a valid Saree Excel file or select Saree Photos first.');",
  "toast('Please choose a valid Saree Excel file first.');"
);

fs.writeFileSync('index.html', html, 'utf8');
console.log('Updated index.html length:', html.length);
