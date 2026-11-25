const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');

console.log('Original index.html length:', html.length);

// 1. Add CSS for .modal.edit-invoice-modal before </style> around line 5910
const cssTarget = `.master-view-tablewrap::-webkit-scrollbar-thumb {
  background: #d8c3a5;
  border-radius: 4px;
}`;

const editInvoiceCss = `

/* ── EDIT INVOICE LUXURY MODAL STYLING ── */
.modal.edit-invoice-modal {
  width: min(840px, calc(100vw - 32px)) !important;
  max-width: 840px !important;
  max-height: 88vh !important;
  padding: 22px 26px !important;
  border: 1.5px solid #ebd7b3 !important;
  border-radius: 16px !important;
  background: #ffffff !important;
  box-shadow: 0 20px 50px rgba(45, 28, 18, 0.24) !important;
  box-sizing: border-box !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
}

.modal.edit-invoice-modal .modalhead {
  margin-bottom: 14px !important;
  padding-bottom: 12px !important;
  border-bottom: 1px solid #ebdcc5 !important;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
}

.modal.edit-invoice-modal .modalhead h3 {
  font-size: 19px !important;
  color: #560110 !important;
  font-family: Georgia, serif !important;
  font-weight: 700 !important;
  margin: 0 !important;
}

.modal.edit-invoice-modal #modbody {
  overflow-y: auto !important;
  overflow-x: hidden !important;
  padding-right: 4px !important;
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  gap: 14px !important;
}

.edit-inv-section {
  background: #fdfbf7;
  border: 1px solid #ebdcc5;
  border-radius: 12px;
  padding: 13px 16px;
}

.edit-inv-section-title {
  font-size: 11px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #8c6827;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.edit-inv-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.edit-inv-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.edit-inv-grid-4 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.edit-inv-formgroup {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.edit-inv-formgroup.full {
  grid-column: 1 / -1;
}

.edit-inv-label {
  font-size: 11.5px;
  font-weight: 700;
  color: #4a2d18;
  letter-spacing: 0.2px;
}

.edit-inv-label .req {
  color: #a12d3b;
  margin-left: 2px;
}

.edit-inv-input {
  width: 100% !important;
  box-sizing: border-box !important;
  background: #ffffff !important;
  border: 1px solid #dcd0be !important;
  border-radius: 9px !important;
  padding: 9px 12px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  color: #2a2018 !important;
  outline: none !important;
  transition: all 0.2s ease !important;
}

.edit-inv-input:focus {
  border-color: #560110 !important;
  box-shadow: 0 0 0 3px rgba(86, 1, 16, 0.12) !important;
  background: #ffffff !important;
}

.edit-inv-summary-card {
  background: linear-gradient(135deg, #faf4ec, #f5ecd8);
  border: 1.5px solid #e2cb9d;
  border-radius: 12px;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

@media (max-width: 768px) {
  .modal.edit-invoice-modal {
    width: 96vw !important;
    padding: 16px !important;
  }
  .edit-inv-grid-2,
  .edit-inv-grid-3,
  .edit-inv-grid-4 {
    grid-template-columns: 1fr !important;
    gap: 10px !important;
  }
  .edit-inv-formgroup.full {
    grid-column: 1 !important;
  }
  .edit-inv-summary-card {
    flex-direction: column !important;
    align-items: flex-start !important;
  }
}`;

if (html.includes(cssTarget)) {
  html = html.replace(cssTarget, cssTarget + editInvoiceCss);
  console.log('✓ Injected .modal.edit-invoice-modal CSS');
} else {
  console.log('⚠ cssTarget not found, checking alternatives...');
}

// 2. Add 'edit-invoice-modal' to closeModal()
const oldCloseModalRemove = `'master-view-modal', 'import-expense-modal', 'selling-modal', 'expense-modal',
      'master-value-modal', 'master-color-modal', 'modal-ocr-wide',
      'modal-ocr-scanning', 'modal-bulk-wide', 'modal-inv-wide'`;

const newCloseModalRemove = `'master-view-modal', 'import-expense-modal', 'selling-modal', 'expense-modal',
      'master-value-modal', 'master-color-modal', 'modal-ocr-wide',
      'modal-ocr-scanning', 'modal-bulk-wide', 'modal-inv-wide', 'edit-invoice-modal'`;

if (html.includes(oldCloseModalRemove)) {
  html = html.replace(oldCloseModalRemove, newCloseModalRemove);
  console.log('✓ Added edit-invoice-modal to closeModal()');
}

// 3. Replace editInvoiceRecord function with the refined implementation
const oldEditInvoiceFnStart = 'function editInvoiceRecord(i){';
const oldEditInvoiceFnEnd = 'function saveInvoiceEdit(i){';

const startIdx = html.indexOf(oldEditInvoiceFnStart);
const endIdx = html.indexOf(oldEditInvoiceFnEnd);

if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
  const newEditInvoiceImplementation = `function updateEditInvoiceLiveCalculation() {
  const qty = Number(document.getElementById('edit_inv_qty')?.value || 0);
  const cost = Number(document.getElementById('edit_inv_cost')?.value || 0);
  const disc = Number(document.getElementById('edit_inv_disc')?.value || 0);
  const gst = Number(document.getElementById('edit_inv_gst')?.value || 0);
  const del = Number(document.getElementById('edit_inv_delivery')?.value || 0);

  const subtotal = qty * cost;
  const discountAmt = (subtotal * disc) / 100;
  const afterDisc = Math.max(0, subtotal - discountAmt);
  const gstAmt = (afterDisc * gst) / 100;
  const total = Math.round((afterDisc + gstAmt + del) * 100) / 100;

  const subEl = document.getElementById('edit_inv_live_subtotal');
  const discEl = document.getElementById('edit_inv_live_discount');
  const gstEl = document.getElementById('edit_inv_live_gst');
  const totalEl = document.getElementById('edit_inv_live_total');

  if (subEl) subEl.textContent = '₹' + subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (discEl) discEl.textContent = '-₹' + discountAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' (' + disc + '%)';
  if (gstEl) gstEl.textContent = '+₹' + gstAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' (' + gst + '%)';
  if (totalEl) totalEl.textContent = '₹' + total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function editInvoiceRecord(i) {
  const r = invoiceRecords[i];
  if (!r) return;

  const modal = document.querySelector('.modal');
  if (modal) modal.classList.add('edit-invoice-modal');

  document.getElementById('modtitle').innerHTML = \`
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <span>Edit Invoice Record #\${i + 1}</span>
      <span style="font-size:12px;font-weight:600;background:#faf4ec;color:#8c6827;border:1px solid #ebd7b3;padding:2px 10px;border-radius:20px;">\${escapeInvoice(r.vendor || 'Supplier')}</span>
    </div>
  \`;

  const qty = Number(r.buyingQuantity || 1);
  const cost = Number(r.perQtyCost || 0);
  const disc = Number(r.discountPct || 0);
  const gst = Number(r.gstPct || 0);
  const del = Number(r.deliveryCharges || 0);
  const subtotal = qty * cost;
  const discountAmt = (subtotal * disc) / 100;
  const afterDisc = Math.max(0, subtotal - discountAmt);
  const gstAmt = (afterDisc * gst) / 100;
  const total = Math.round((afterDisc + gstAmt + del) * 100) / 100;

  document.getElementById('modbody').innerHTML = \`
    <!-- SECTION 1: Supplier & Bill Identification -->
    <div class="edit-inv-section">
      <div class="edit-inv-section-title">
        <svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" fill="none" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        Supplier &amp; Bill Identification
      </div>
      <div class="edit-inv-grid-2">
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Vendor / Supplier <span class="req">*</span></label>
          <input type="text" id="edit_inv_vendor" class="edit-inv-input" placeholder="e.g. Resale Saree, Kamal Textile" value="\${escapeInvoice(r.vendor || '')}">
        </div>
        <div class="edit-inv-grid-2" style="gap:8px;">
          <div class="edit-inv-formgroup">
            <label class="edit-inv-label">Invoice / Bill No</label>
            <input type="text" id="edit_inv_no" class="edit-inv-input" placeholder="e.g. 0001" value="\${escapeInvoice(r.invoiceNo || '')}">
          </div>
          <div class="edit-inv-formgroup">
            <label class="edit-inv-label">Invoice Date</label>
            <input type="date" id="edit_inv_date" class="edit-inv-input" value="\${(r.invoiceDate || '').slice(0, 10)}">
          </div>
        </div>
      </div>
    </div>

    <!-- SECTION 2: Item Description & Category -->
    <div class="edit-inv-section">
      <div class="edit-inv-section-title">
        <svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" fill="none" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
        Item Description &amp; Specifications
      </div>
      <div class="edit-inv-grid-3">
        <div class="edit-inv-formgroup full">
          <label class="edit-inv-label">Product Description <span class="req">*</span></label>
          <input type="text" id="edit_inv_desc" class="edit-inv-input" placeholder="e.g. Banarasi Saree Contrast Blouse Zari Border" value="\${escapeInvoice(r.productDescription || '')}">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Product Type</label>
          <input type="text" id="edit_inv_type" class="edit-inv-input" placeholder="e.g. Saree, Silk" value="\${escapeInvoice(r.productType || '')}">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">HSN / SAC Code</label>
          <input type="text" id="edit_inv_hsn" class="edit-inv-input" placeholder="e.g. 540754" value="\${escapeInvoice(r.hsn || '')}">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Paid By Account / Mode</label>
          <input type="text" id="edit_inv_paid" class="edit-inv-input" placeholder="e.g. Bank Transfer, Cash" value="\${escapeInvoice(r.paidByAccount || '')}">
        </div>
      </div>
    </div>

    <!-- SECTION 3: Cost, Rates & Quantity -->
    <div class="edit-inv-section">
      <div class="edit-inv-section-title">
        <svg viewBox="0 0 24 24" width="13" height="13" stroke="currentColor" fill="none" stroke-width="2.5"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
        Rates, Quantity &amp; Tax Breakdown
      </div>
      <div class="edit-inv-grid-4">
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Buying Quantity <span class="req">*</span></label>
          <input type="number" id="edit_inv_qty" class="edit-inv-input" min="1" step="1" value="\${qty}" oninput="updateEditInvoiceLiveCalculation()">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Per Qty Cost (₹) <span class="req">*</span></label>
          <input type="number" id="edit_inv_cost" class="edit-inv-input" min="0" step="0.01" value="\${cost}" oninput="updateEditInvoiceLiveCalculation()">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">Discount %</label>
          <input type="number" id="edit_inv_disc" class="edit-inv-input" min="0" max="100" step="0.01" value="\${disc}" oninput="updateEditInvoiceLiveCalculation()">
        </div>
        <div class="edit-inv-formgroup">
          <label class="edit-inv-label">GST %</label>
          <select id="edit_inv_gst" class="edit-inv-input" onchange="updateEditInvoiceLiveCalculation()">
            <option value="0" \${gst === 0 ? 'selected' : ''}>0% (Exempt)</option>
            <option value="5" \${gst === 5 ? 'selected' : ''}>5% (Standard Textiles)</option>
            <option value="12" \${gst === 12 ? 'selected' : ''}>12% (Ready-made)</option>
            <option value="18" \${gst === 18 ? 'selected' : ''}>18% (Luxury / Services)</option>
            <option value="28" \${gst === 28 ? 'selected' : ''}>28% (Special)</option>
          </select>
        </div>
        <div class="edit-inv-formgroup" style="grid-column: span 2;">
          <label class="edit-inv-label">Delivery Charges (₹)</label>
          <input type="number" id="edit_inv_delivery" class="edit-inv-input" min="0" step="0.01" value="\${del}" oninput="updateEditInvoiceLiveCalculation()">
        </div>
      </div>
    </div>

    <!-- SECTION 4: Live Real-Time Financial Summary -->
    <div class="edit-inv-summary-card">
      <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;">
        <div>
          <span style="font-size:11px;color:#7a6d5f;text-transform:uppercase;font-weight:700;">Subtotal:</span>
          <span id="edit_inv_live_subtotal" style="font-size:12.5px;font-weight:700;color:#2a2018;margin-left:4px;">₹\${subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div>
          <span style="font-size:11px;color:#7a6d5f;text-transform:uppercase;font-weight:700;">Discount:</span>
          <span id="edit_inv_live_discount" style="font-size:12.5px;font-weight:700;color:#a12d3b;margin-left:4px;">-₹\${discountAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (\${disc}%)</span>
        </div>
        <div>
          <span style="font-size:11px;color:#7a6d5f;text-transform:uppercase;font-weight:700;">GST:</span>
          <span id="edit_inv_live_gst" style="font-size:12.5px;font-weight:700;color:#287447;margin-left:4px;">+₹\${gstAmt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (\${gst}%)</span>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span style="font-size:11px;color:#560110;text-transform:uppercase;font-weight:800;letter-spacing:0.5px;">Net Total Buying Cost:</span>
        <span id="edit_inv_live_total" style="font-family:Georgia,serif;font-size:18px;font-weight:800;color:#560110;">₹\${total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
      </div>
    </div>
  \`;

  const _mf2 = document.getElementById('modfoot');
  if (_mf2) {
    _mf2.innerHTML = \`
      <div style="display:flex;justify-content:flex-end;gap:10px;width:100%;padding-top:12px;border-top:1px solid #ebdcc5;">
        <button type="button" class="btn light" onclick="closeModal()" style="font-weight:600;padding:9px 18px;border-radius:9px;border:1px solid #ebdcc5;cursor:pointer;background:#faf6ee;color:#560110;">Cancel</button>
        <button type="button" class="btn gold" onclick="saveInvoiceEdit(\${i})" style="font-weight:700;padding:9px 24px;border-radius:9px;background:#560110;color:#fff;border:none;cursor:pointer;box-shadow:0 2px 6px rgba(86,1,16,0.25);">Save Changes</button>
      </div>
    \`;
  }

  openModal();
}

`;

  html = html.slice(0, startIdx) + newEditInvoiceImplementation + html.slice(endIdx);
  console.log('✓ Successfully patched editInvoiceRecord implementation');
} else {
  console.log('⚠ Could not locate editInvoiceRecord start/end indices', { startIdx, endIdx });
}

fs.writeFileSync('index.html', html, 'utf8');
console.log('Final index.html length:', html.length);
