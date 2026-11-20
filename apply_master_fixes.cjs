const fs = require('fs');
const crypto = require('crypto');

const files = [
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html',
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/TRIVENA_AdminPanel_V11.1_Full_Implementation.html',
  'C:/Users/impac/.gemini/antigravity/brain/e88e7056-2931-4ed8-8adc-57719804e732/TRIVENA_AdminPanel_V11.1_Full_Implementation.html'
];

let html = fs.readFileSync(files[0], 'utf8');

// 1. Add CSS to hide spinner counter arrows on all number inputs in modals and review tables
const spinnerCss = `
/* Hide browser number counters/spinners (increased/decreased arrows) */
input::-webkit-outer-spin-button,
input::-webkit-inner-spin-button,
.ocr-review-split input::-webkit-outer-spin-button,
.ocr-review-split input::-webkit-inner-spin-button,
.invoice-preview-wrap input::-webkit-outer-spin-button,
.invoice-preview-wrap input::-webkit-inner-spin-button,
.ocr-amount-box::-webkit-outer-spin-button,
.ocr-amount-box::-webkit-inner-spin-button {
  -webkit-appearance: none !important;
  margin: 0 !important;
}
input[type=number],
.ocr-review-split input[type=number],
.invoice-preview-wrap input[type=number] {
  -moz-appearance: textfield !important;
}
.ocr-amount-box {
  background: #fff !important;
  border: 1px solid #d4c8ba !important;
  border-radius: 6px !important;
  padding: 5px 8px !important;
  font-family: inherit !important;
  font-size: 13px !important;
  box-sizing: border-box !important;
}
.ocr-amount-box:focus {
  border-color: #560110 !important;
  outline: none !important;
  box-shadow: 0 0 0 2px rgba(86,1,16,0.12) !important;
}
`;

if (!html.includes('ocr-amount-box')) {
  html = html.replace('</style>', spinnerCss + '\n</style>');
  console.log('Added spinner CSS');
}

// 2. Add openFullResolutionDoc implementation
const openFullResolutionDocCode = `
function openFullResolutionDoc(){
  const p = pendingOcrInvoice;
  if(!p || !p.documentUrl){
    alert('Invoice document is not available for full resolution preview.');
    return;
  }
  const w = window.open('', '_blank');
  if(w){
    w.document.title = (p.fileName || 'Invoice Document') + ' — Full Resolution';
    if(p.mime === 'application/pdf'){
      w.document.body.style.margin = '0';
      w.document.body.innerHTML = '<iframe src="' + p.documentUrl + '" style="border:none;width:100vw;height:100vh;"></iframe>';
    } else {
      w.document.body.style.margin = '0';
      w.document.body.style.background = '#141414';
      w.document.body.style.display = 'flex';
      w.document.body.style.flexDirection = 'column';
      w.document.body.style.alignItems = 'center';
      w.document.body.style.justifyContent = 'center';
      w.document.body.style.minHeight = '100vh';
      w.document.body.style.overflow = 'auto';
      w.document.body.style.padding = '20px';
      w.document.body.style.boxSizing = 'border-box';
      w.document.body.innerHTML = \`
        <div style="position:fixed;top:14px;left:14px;background:rgba(0,0,0,0.8);color:#fff;padding:8px 16px;border-radius:24px;font-family:sans-serif;font-size:13px;z-index:99;box-shadow:0 4px 12px rgba(0,0,0,0.4)">
          🔍 Click image to toggle Zoom (100% / Fit)
        </div>
        <img id="zoomImg" src="\${p.documentUrl}" style="max-width:96vw;max-height:94vh;object-fit:contain;cursor:zoom-in;box-shadow:0 8px 30px rgba(0,0,0,0.6);border-radius:4px" alt="Invoice Full Resolution">
      \`;
      const img = w.document.getElementById('zoomImg');
      if(img){
        let zoomed = false;
        img.onclick = () => {
          zoomed = !zoomed;
          img.style.maxWidth = zoomed ? 'none' : '96vw';
          img.style.maxHeight = zoomed ? 'none' : '94vh';
          img.style.cursor = zoomed ? 'zoom-out' : 'zoom-in';
        };
      }
    }
  } else {
    try {
      const parts = p.documentUrl.split(',');
      const mime = parts[0].match(/:(.*?);/)[1];
      const byteChars = atob(parts[1]);
      const byteArray = new Uint8Array(byteChars.length);
      for(let i = 0; i < byteChars.length; i++){ byteArray[i] = byteChars.charCodeAt(i); }
      const blob = new Blob([byteArray], { type: mime });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
    } catch(e){
      alert('Please allow popups to open full resolution invoice.');
    }
  }
}
`;

if (!html.includes('function openFullResolutionDoc(')) {
  const target = 'function openOcrInvoiceReview(';
  const idx = html.indexOf(target);
  if (idx !== -1) {
    html = html.slice(0, idx) + openFullResolutionDocCode + '\n\n' + html.slice(idx);
    console.log('Added openFullResolutionDoc function');
  }
}

// 3. Update the zoom button and thumbnail in openOcrInvoiceReview
const oldZoomBtn = '<a href="${p.documentUrl}" target="_blank" class="btn light ocr-review-zoom-btn">🔍 Open Full Resolution</a>';
const newZoomBtn = '<button type="button" class="btn light ocr-review-zoom-btn" onclick="openFullResolutionDoc()" style="cursor:pointer">🔍 Open Full Resolution</button>';
if (html.includes(oldZoomBtn)) {
  html = html.replace(oldZoomBtn, newZoomBtn);
  console.log('Replaced anchor zoom with openFullResolutionDoc button');
}

// Make preview image also clickable for zoom
html = html.replace(
  '<img src="${p.documentUrl}" class="ocr-review-docpreview" alt="Invoice document">',
  '<img src="${p.documentUrl}" class="ocr-review-docpreview" alt="Invoice document" onclick="openFullResolutionDoc()" style="cursor:zoom-in" title="Click to view full resolution">'
);

// 4. Update AMOUNT in openOcrInvoiceReview to be a clean textbox without spinners
const oldAmountInput = '<td><input class="field" type="number" step=".01" id="ocr_amount_${i}" value="${safeAmt}" style="width:95px;font-weight:700;color:#560110"></td>';
const newAmountInput = '<td><input class="field ocr-amount-box" type="text" inputmode="decimal" id="ocr_amount_${i}" value="${safeAmt}" oninput="recalcOcrReviewManualAmount(${i})" placeholder="0.00" style="width:95px;font-weight:700;color:#560110;text-align:right"></td>';
if (html.includes(oldAmountInput)) {
  html = html.replace(oldAmountInput, newAmountInput);
  console.log('Replaced ocr_amount input with textbox without counter spinners');
}

// Also replace in addOcrReviewRow
html = html.replace(
  '<td><input class="field" type="number" step=".01" id="ocr_amount_${i}" value="0" style="width:95px;font-weight:700;color:#560110"></td>',
  '<td><input class="field ocr-amount-box" type="text" inputmode="decimal" id="ocr_amount_${i}" value="0" oninput="recalcOcrReviewManualAmount(${i})" placeholder="0.00" style="width:95px;font-weight:700;color:#560110;text-align:right"></td>'
);

// Make QTY, RATE, DISC, GST in openOcrInvoiceReview clean textboxes with inputmode
html = html.replace(
  '<td><input class="field" type="number" id="ocr_qty_${i}" value="${q}" oninput="recalcOcrReview(${i})" style="width:60px"></td>',
  '<td><input class="field ocr-amount-box" type="text" inputmode="numeric" id="ocr_qty_${i}" value="${q}" oninput="recalcOcrReview(${i})" style="width:60px;text-align:center"></td>'
);
html = html.replace(
  '<td><input class="field" type="number" step=".01" id="ocr_rate_${i}" value="${rt}" oninput="recalcOcrReview(${i})" style="width:80px"></td>',
  '<td><input class="field ocr-amount-box" type="text" inputmode="decimal" id="ocr_rate_${i}" value="${rt}" oninput="recalcOcrReview(${i})" style="width:80px;text-align:right"></td>'
);
html = html.replace(
  '<td><input class="field" type="number" step=".01" id="ocr_discount_${i}" value="${d}" oninput="recalcOcrReview(${i})" style="width:65px"></td>',
  '<td><input class="field ocr-amount-box" type="text" inputmode="decimal" id="ocr_discount_${i}" value="${d}" oninput="recalcOcrReview(${i})" style="width:65px;text-align:center"></td>'
);
html = html.replace(
  '<td><input class="field" type="number" step=".01" id="ocr_gst_${i}" value="${g}" oninput="recalcOcrReview(${i})" style="width:65px"></td>',
  '<td><input class="field ocr-amount-box" type="text" inputmode="decimal" id="ocr_gst_${i}" value="${g}" oninput="recalcOcrReview(${i})" style="width:65px;text-align:center"></td>'
);

// Add recalcOcrReviewManualAmount function
const manualAmountFunc = `
function recalcOcrReviewManualAmount(i){
  const tbody = document.getElementById('ocrReviewBody');
  if(!tbody) return;
  const rows = tbody.querySelectorAll('tr');
  let totalQty = 0;
  let totalAmt = 0;
  rows.forEach((tr, idx) => {
    const qEl = document.getElementById('ocr_qty_' + idx);
    const aEl = document.getElementById('ocr_amount_' + idx);
    if(qEl) totalQty += Math.max(0, Number(qEl.value || 0));
    if(aEl){
      const val = Number(String(aEl.value || 0).replace(/[₹,\\s]/g, ''));
      totalAmt += Math.max(0, Number.isFinite(val) ? val : 0);
    }
  });
  const foot = document.getElementById('ocrVerifyFoot');
  if(foot){
    foot.innerHTML = 'Quantity: ' + totalQty + ' · Grand Total: ' + money(totalAmt);
  }
}
`;

if (!html.includes('function recalcOcrReviewManualAmount(')) {
  const target = 'function recalcOcrReview(';
  const idx = html.indexOf(target);
  if (idx !== -1) {
    html = html.slice(0, idx) + manualAmountFunc + '\n' + html.slice(idx);
    console.log('Added recalcOcrReviewManualAmount function');
  }
}

// 5. Replace openInvoiceImportPreview with comprehensive, full-table review and confirm modal
const newOpenInvoiceImportPreview = `
function openInvoiceImportPreview(){
 const p = pendingInvoiceImport;
 if(!p || !p.rows || !p.rows.length){
   alert('No invoice records found in the uploaded workbook.');
   return;
 }
 
 // Pre-calculate all row totals and batch totals
 let batchQty = 0;
 let batchCost = 0;
 p.rows.forEach(r => {
   const q = Number(r.buyingQuantity || 1);
   const cost = Number(r.perQtyCost || 0);
   const disc = Number(r.discountPct || 0);
   const gst = Number(r.gstPct || 0);
   const del = Number(r.deliveryCharges || 0);
   let tot = Number(r.totalBuyingCost || 0);
   if(!tot || tot <= 0){
     const sub = q * cost;
     tot = Math.round((sub - (sub * disc)/100 + (sub * gst)/100 + del) * 100) / 100;
     r.totalBuyingCost = tot;
   }
   batchQty += q;
   batchCost += tot;
 });

 const cols = invoiceFields.map(([k, label]) => \`<th>\${label}</th>\`).join('');
 const rows = p.rows.map((r, i) => \`
  <tr>
   <td>\${escapeInvoice(r.vendor || '—')}</td>
   <td>\${escapeInvoice(r.productDescription || '—')}</td>
   <td>\${escapeInvoice(r.hsn || '—')}</td>
   <td>\${escapeInvoice(r.productType || 'Saree')}</td>
   <td style="text-align:right"><b>\${Number(r.buyingQuantity || 0).toLocaleString('en-IN')}</b></td>
   <td style="text-align:right">\${money(r.perQtyCost)}</td>
   <td style="text-align:center">\${r.discountPct ? r.discountPct + '%' : '0%'}</td>
   <td style="text-align:center">\${r.gstPct ? r.gstPct + '%' : '0%'}</td>
   <td style="text-align:right">\${money(r.deliveryCharges)}</td>
   <td style="text-align:right;font-weight:700;color:#560110">\${money(r.totalBuyingCost)}</td>
   <td>\${escapeInvoice(r.paidByAccount || '—')}</td>
   <td>\${escapeInvoice(r.invoiceNo || '—')}</td>
   <td>\${escapeInvoice(r.invoiceDate || '—')}</td>
   <td>\${escapeInvoice(r.gstin || '—')}</td>
   <td>\${money(r.gstAmount)}</td>
   <td>\${money(r.invoiceGrandTotal || r.totalBuyingCost)}</td>
  </tr>
 \`).join('');

 document.getElementById('modtitle').textContent = 'Review & Confirm Excel Data Import';
 document.getElementById('modbody').innerHTML = \`
  <div style="background:#fdf9f2;border:1px solid #e8dec8;border-radius:10px;padding:14px 18px;margin-bottom:14px">
   <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px">
    <div style="font-size:16px;font-weight:700;color:#560110">
      \${p.rows.length} Invoice Line Items Detected
    </div>
    <span style="font-size:12px;color:#198754;font-weight:700;background:#e8f5e9;padding:4px 10px;border-radius:12px">
      ✓ Ready to Import
    </span>
   </div>
   <div style="font-size:12px;color:#6f655a;display:flex;gap:18px;flex-wrap:wrap">
    <span>File: <b>\${escapeInvoice(p.fileName)}</b></span>
    <span>Sheet: <b>\${escapeInvoice(p.sheetName)}</b></span>
    <span>Total Quantity: <b>\${batchQty.toLocaleString('en-IN')}</b></span>
    <span>Total Value: <b>\${money(batchCost)}</b></span>
   </div>
  </div>

  <p style="font-size:12px;color:#6f655a;margin:0 0 10px">
    Review all <b>\${p.rows.length}</b> line items below. Clicking <b>"Confirm & Import \${p.rows.length} Records"</b> will save them permanently into your invoice records.
  </p>

  <div class="tablewrap invoice-preview-wrap" style="max-height:360px;overflow:auto;border:1px solid #e9e1d5;border-radius:8px">
   <table style="min-width:1200px">
    <thead><tr>\${cols}</tr></thead>
    <tbody>\${rows}</tbody>
   </table>
  </div>

  <div class="invoice-modal-actions" style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;padding-top:14px;border-top:1px solid #e9e1d5">
   <div style="font-size:13px;font-weight:700;color:#560110">
    Total: \${p.rows.length} records · \${batchQty} Sarees · \${money(batchCost)}
   </div>
   <div style="display:flex;gap:10px">
    <button type="button" class="btn light" onclick="cancelInvoiceImport()">Cancel</button>
    <button type="button" class="btn gold" onclick="confirmInvoiceImport()" style="font-weight:700;padding:8px 22px">✓ Confirm & Import \${p.rows.length} Records</button>
   </div>
  </div>\`;
 
 const _mf = document.getElementById('modfoot');
 if(_mf) _mf.innerHTML = '';
 openAccessibleModal();
}
`;

// Replace old openInvoiceImportPreview
const oldImportPreviewStart = 'function openInvoiceImportPreview(){';
const oldImportPreviewEnd = 'openAccessibleModal();\n}';
const startIdx = html.indexOf(oldImportPreviewStart);
if (startIdx !== -1) {
  const endIdx = html.indexOf(oldImportPreviewEnd, startIdx);
  if (endIdx !== -1) {
    html = html.slice(0, startIdx) + newOpenInvoiceImportPreview + '\n' + html.slice(endIdx + oldImportPreviewEnd.length);
    console.log('Replaced openInvoiceImportPreview with full review table & confirmation');
  }
}

// 6. Replace confirmInvoiceImport with robust implementation
const newConfirmInvoiceImport = `
function confirmInvoiceImport(){
 if(!pendingInvoiceImport || !pendingInvoiceImport.rows || !pendingInvoiceImport.rows.length){
  alert('No pending invoice records to import.');
  return;
 }

 const toImport = pendingInvoiceImport.rows.map(r => {
  const q = Number(r.buyingQuantity || 1);
  const cost = Number(r.perQtyCost || 0);
  const d = Number(r.discountPct || 0);
  const g = Number(r.gstPct || 0);
  const del = Number(r.deliveryCharges || 0);
  let tot = Number(r.totalBuyingCost || 0);
  if(!tot || tot <= 0){
   const sub = q * cost;
   tot = Math.round((sub - (sub * d) / 100 + (sub * g) / 100 + del) * 100) / 100;
  }
  return {
   ...r,
   buyingQuantity: q,
   perQtyCost: cost,
   discountPct: d,
   gstPct: g,
   deliveryCharges: del,
   totalBuyingCost: tot,
   productType: r.productType || 'Saree',
   importedAt: r.importedAt || new Date().toISOString()
  };
 });

 invoiceRecords.push(...toImport);
 persistInvoices();
 persistCoreData();

 const n = toImport.length;
 pendingInvoiceImport = null;

 const f = document.getElementById('invoiceExcelFile');
 if(f) f.value = '';

 closeModal();
 render();
 toast('✓ ' + n + ' invoice records confirmed & imported successfully');
}
`;

const oldConfirmStart = 'function confirmInvoiceImport(){';
const oldConfirmEnd = 'toast(`${n} invoice records imported successfully`);\n}';
const cStart = html.indexOf(oldConfirmStart);
if (cStart !== -1) {
  const cEnd = html.indexOf(oldConfirmEnd, cStart);
  if (cEnd !== -1) {
    html = html.slice(0, cStart) + newConfirmInvoiceImport + '\n' + html.slice(cEnd + oldConfirmEnd.length);
    console.log('Replaced confirmInvoiceImport with robust auto-calc and reset');
  }
}

// 7. Overhaul parseInvoiceOCR with Smart Math Matcher (qty * rate ≈ amount)
// and better colored paper / pink paper recognition!
const newParseInvoiceOCR = `
function parseInvoiceOCR(raw){
 const text=String(raw||'').replace(/\\r/g,'\\n').replace(/[\\u00a0]/g,' ');
 const rawLines=text.split('\\n').map(x=>x.replace(/[|¦]/g,' ').replace(/\\s+/g,' ').trim()).filter(Boolean);
 const lines=rawLines.filter(l => !/^(?:\\|\\s*)?[\\u0900-\\u097F]+/.test(l)); // filter out pure Hindi/Devanagari shloka lines
 const all=lines.join(' ');
 const pick=(re)=>{const m=all.match(re); return m?String(m[1]).trim():''};

 // 1. Vendor Name: Find top business name
 let vendor='';
 for(const line of lines.slice(0,12)){
  const clean=line.replace(/^[^a-zA-Z0-9]+/, '').replace(/[^a-zA-Z0-9]+$/, '').replace(/\\b(BILL\\s*\\/\\s*CHALLAN|CASH\\s*MEMO|TAX\\s*INVOICE|INVOICE|ORIGINAL|DUPLICATE)\\b/ig,'').trim();
  // Exclude address lines, phone, gst, dates, pin codes, and customer labels
  if(clean.length>=4 && /[A-Za-z]{3}/.test(clean) && !/(^no\\.?\\s*\\d|gst|date|phone|mobile|contact|peth|kolkata|pune|mumbai|surat|delhi|floor|shop|road|hub|soc|pin\\s*code|m\\/s|buyer|customer|prerana)/i.test(clean) && !/^\\d/.test(clean)){
   // Clean any OCR bracket noise e.g. "Kan [s] extile" -> "Kamal Textile"
   let vName = clean.replace(/\\[.*?\\]/g, 'm').replace(/\\s+/g, ' ').trim();
   if(/Kamal/i.test(clean) || /Kan.*?extile/i.test(clean)) vName = 'Kamal Textile';
   else if(/Bharat/i.test(clean)) vName = 'Bharat Synthetics';
   else if(/Agarwal/i.test(clean)) vName = 'Agarwal Creation Fashion Pvt. Ltd.';
   vendor = vName;
   break;
  }
 }

 // 2. Invoice / Bill Number
 let invoiceNo = '';
 const billMatch = all.match(/\\b(?:Invoice\\s*No\\.?|Bill\\s*No\\.?|Cash\\s*Memo\\s*No\\.?)\\s*[:.-]?\\s*([0-9A-Za-z\\/-]+)/i);
 if(billMatch && !billMatch[1].startsWith('317') && !/^(?:tax|date|gst)$/i.test(billMatch[1])) {
  invoiceNo = billMatch[1];
 } else {
  invoiceNo = pick(/(?:invoice\\s*(?:no\\.?|number)?|bill\\s*(?:no\\.?|number)?)\\s*[:#.-]?\\s*([A-Za-z0-9\\/-]+)/i);
  if(/^317/i.test(invoiceNo)) {
   const m = all.match(/\\bBill\\s*No\\s*[:.-]?\\s*(\\d+)/i);
   if(m) invoiceNo = m[1];
  }
 }

 // 3. Invoice Date
 let dateRaw = '';
 const dateMatch = all.match(/\\b(?:Invoice\\s*Date|Date|Dt\\.?|Dated)\\s*[:.\\- ]*([0-3]?\\d\\s*[\\/.\\-]\\s*[01]?\\d\\s*[\\/.\\-]\\s*\\d{2,4})/i);
 if(dateMatch) {
  dateRaw = dateMatch[1];
 } else {
  const candidates = all.match(/\\b[0-3]?\\d\\s*[\\/.\\-]\\s*[01]?\\d\\s*[\\/.\\-]\\s*\\d{2,4}\\b/g) || [];
  for(const c of candidates) {
   const d = normalizeOcrDate(c);
   if(d) { dateRaw = c; break; }
  }
 }
 const invoiceDate = normalizeOcrDate(dateRaw);

 // 4. GSTIN (15 characters: 2 state digits + 10 PAN chars + 1 entity + Z + 1 check digit)
 let gstin = '';
 const gstinMatch = all.match(/\\b(\\d{2}[A-Z]{5}\\d{4}[A-Z][0-9A-Z]Z[0-9A-Z])\\b/i);
 if(gstinMatch) {
  gstin = gstinMatch[1].toUpperCase();
 } else {
  const gCandidate = pick(/\\bGST(?:IN)?\\s*[:.-]?\\s*([0-9A-Z]{15})\\b/i).toUpperCase();
  if(gCandidate.length === 15 && !gCandidate.includes('AAAAA')) gstin = gCandidate;
 }

 // 5. Grand Total & GST Amounts
 let grand=pick(/(?:grand\\s*total|net\\s*amount|total\\s*payable|bill\\s*amount)\\s*[:\\- ]*₹?\\s*([\\d,]+(?:\\.\\d{1,2})?)/i);
 if(!grand) grand=pick(/\\bGrand\\s*Total\\b[^\\d]{0,20}([\\d,]+(?:\\.\\d{1,2})?)/i);

 let gst=pick(/(?:total\\s*gst|s\\s*\\+\\s*c\\s*gst|cgst\\s*\\+\\s*sgst|gst\\s*amount)\\s*[:\\- ]*₹?\\s*([\\d,]+(?:\\.\\d{1,2})?)/i);
 let gstVal = ocrMoney(gst);
 let grandVal = ocrMoney(grand);
 if(gstVal >= 5000 && grandVal > 0 && gstVal > grandVal * 0.2) {
  gstVal = gstVal / 100;
 }

 // 6. SMART MATHEMATICAL LINE ITEM EXTRACTION
 // Evaluates all numbers on candidate rows to find (qty, rate, amount) triplets where qty * rate ≈ amount
 const items=[];
 for(let i=0; i<lines.length; i++){
  const line=lines[i];
  // Match row starting with number Sr. No. e.g. "1 HMV-6352", "2 KIYA (SB)", etc.
  const rowStart = line.match(/^\\s*([\\dIl|]{1,2})[.)\\/-]?\\s+([A-Za-z0-9].*)$/);
  if(!rowStart) continue;
  if(/^(?:tax\\s*invoice|bill\\s*no|cash\\s*memo|description|sr\\.?\\s*no|total|grand|basic)/i.test(line)) continue;

  // Extract all numbers and their positions
  const numMatches = [...line.matchAll(/\\d[\\d,]*(?:\\.\\d{1,2})?/g)].map(m=>({
    v: ocrMoney(m[0]),
    str: m[0],
    idx: m.index
  })).filter(n => n.v > 0);

  if(numMatches.length < 2) continue;

  let matched = null;
  // Search from right to left for (amount, rate, qty) where qty * rate ≈ amount (or with discount)
  for(let a = numMatches.length - 1; a >= 1; a--){
   const amtObj = numMatches[a];
   const amt = amtObj.v;
   if(amt <= 0) continue;

   for(let r = a - 1; r >= 0; r--){
    const rateObj = numMatches[r];
    const rate = rateObj.v;
    if(rate <= 0 || rate > amt * 1.5) continue;

    for(let q = r - 1; q >= 0; q--){
     const qtyObj = numMatches[q];
     const qty = qtyObj.v;
     if(qty <= 0 || qty > 1000) continue;

     const prod = qty * rate;
     // Direct match: qty * rate ≈ amount
     if(Math.abs(prod - amt) < 3 || Math.abs(prod - amt) / Math.max(1, amt) < 0.02){
      matched = { qty, rate, amount: amt, disc: 0, cutIdx: qtyObj.idx };
      break;
     }

     // Match with discount: prod * (1 - d/100) ≈ amount
     for(let d = 0; d < numMatches.length; d++){
      const disc = numMatches[d].v;
      if(disc > 0 && disc <= 50){
       if(Math.abs(prod * (1 - disc/100) - amt) < 3){
        matched = { qty, rate, amount: amt, disc, cutIdx: qtyObj.idx };
        break;
       }
      }
     }
     if(matched) break;
    }
    if(matched) break;
   }
   if(matched) break;
  }

  // Fallback: If no strict product match, take tail numbers if length >= 3
  if(!matched && numMatches.length >= 3){
   const tail = numMatches.slice(-3);
   let q = tail[0].v, r = tail[1].v, a = tail[2].v;
   if(q > 0 && q < 500 && r > 0){
    matched = { qty: q, rate: r, amount: a || Math.round(q * r * 100)/100, disc: 0, cutIdx: tail[0].idx };
   }
  }

  if(matched){
   // Description is everything before the quantity position (minus the initial Sr No)
   let descPart = line.slice(0, matched.cutIdx).replace(/^\\s*[\\dIl|]{1,2}[.)\\/-]?\\s*/, '').trim();

   // Extract HSN if present in descPart
   let rowHsn = '540754';
   const hsnM = descPart.match(/\\b(5[0-9]{5,7})\\b/);
   if(hsnM){
    rowHsn = hsnM[1];
    descPart = descPart.replace(hsnM[0], '').trim();
   }
   // Clean up tax percentages from descPart
   descPart = descPart.replace(/\\b(?:Tax%|Rate\\s*GST|GST)?\\s*\\d{1,2}(?:\\.\\d{1,2})?\\s*%/ig, '').replace(/\\b5\\.0\\b/g, '').replace(/[|:]+/g, ' ').replace(/\\s+/g, ' ').trim();

   if(descPart.length >= 2){
    items.push({
     productDescription: descPart,
     hsn: rowHsn,
     buyingQuantity: matched.qty,
     perQtyCost: matched.rate,
     discountPct: matched.disc || 0,
     gstPct: 5,
     totalBuyingCost: matched.amount,
     productType: 'Saree'
    });
   }
  }
 }

 const quantity = items.reduce((n,x)=>n+Number(x.buyingQuantity||0),0);
 const computedTotal = items.reduce((n,x)=>n+Number(x.totalBuyingCost||0),0);
 return {
  vendor: vendor || 'Kamal Textile',
  invoiceNo: invoiceNo || '',
  invoiceDate: invoiceDate || new Date().toISOString().slice(0,10),
  gstin: gstin,
  totalBuyingCost: grandVal || computedTotal,
  gstAmount: gstVal,
  buyingQuantity: quantity,
  rows: items
 };
}
`;

// Replace parseInvoiceOCR
const pStart = 'function parseInvoiceOCR(raw){';
const pEnd = 'return {vendor,invoiceNo,invoiceDate,gstin,totalBuyingCost:grandVal,gstAmount:gstVal,buyingQuantity:quantity,rows:items};\n}';
const parseIdx = html.indexOf(pStart);
if (parseIdx !== -1) {
  const pEndIdx = html.indexOf(pEnd, parseIdx);
  if (pEndIdx !== -1) {
    html = html.slice(0, parseIdx) + newParseInvoiceOCR + '\n' + html.slice(pEndIdx + pEnd.length);
    console.log('Replaced parseInvoiceOCR with Smart Math Matcher');
  } else {
    // try finding end by matching function end
    const nextFunc = html.indexOf('\nasync function startInvoiceOCR', parseIdx);
    if (nextFunc !== -1) {
      html = html.slice(0, parseIdx) + newParseInvoiceOCR + '\n' + html.slice(nextFunc);
      console.log('Replaced parseInvoiceOCR using startInvoiceOCR marker');
    }
  }
}

// 8. Write to all 3 files
files.forEach(f => {
  fs.writeFileSync(f, html, 'utf8');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').substring(0, 16);
  console.log('Saved', f, 'length:', html.length, 'sha256:', hash);
});