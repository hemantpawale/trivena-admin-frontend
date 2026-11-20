const fs = require('fs');
const crypto = require('crypto');

const files = [
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html',
  'C:/Users/impac/.gemini/antigravity/scratch/trivena/TRIVENA_AdminPanel_V11.1_Full_Implementation.html',
  'C:/Users/impac/.gemini/antigravity/brain/e88e7056-2931-4ed8-8adc-57719804e732/TRIVENA_AdminPanel_V11.1_Full_Implementation.html'
];

let html = fs.readFileSync(files[0], 'utf8');

console.log('Original length:', html.length);

// 1. Ensure modal has <div id="modfoot" class="modalfoot"></div>
if (!html.includes('<div id="modfoot"')) {
  // Find <div id="modbody"></div>
  const target = '<div id="modbody"></div>';
  if (html.includes(target)) {
    html = html.replace(target, '<div id="modbody"></div><div id="modfoot" class="modalfoot"></div>');
    console.log('Added #modfoot to modal container');
  } else {
    console.warn('Could not find exact <div id="modbody"></div>');
  }
}

// 2. Fix closeModal to clean up #modfoot
const oldCloseModal = "function closeModal(){document.getElementById('modalback').style.display='none';";
const newCloseModal = "function closeModal(){document.getElementById('modalback').style.display='none';const _mf=document.getElementById('modfoot');if(_mf)_mf.innerHTML='';";
if (html.includes(oldCloseModal)) {
  html = html.replace(oldCloseModal, newCloseModal);
  console.log('Updated closeModal to clear modfoot');
}

// 3. Fix pointer-events:none on file inputs in CSS
const oldCssPointer = "#sareeExcelFile,#invoiceExcelFile,#invoiceImageFile{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}";
const newCssPointer = "#sareeExcelFile,#invoiceExcelFile,#invoiceImageFile{position:absolute;width:1px;height:1px;opacity:0;left:-9999px}";
if (html.includes(oldCssPointer)) {
  html = html.replace(oldCssPointer, newCssPointer);
  console.log('Removed pointer-events:none from file inputs');
} else {
  // replace any pointer-events:none on invoiceImageFile
  html = html.replace(/#invoiceImageFile\{[^}]*pointer-events:\s*none[^}]*\}/g, '#invoiceImageFile{position:absolute;width:1px;height:1px;opacity:0;left:-9999px}');
}

// 4. Update Choose Image / PDF and Choose File buttons in invoicePage
const oldChooseImg = '<label class="btn gold invoice-file-label" for="invoiceImageFile">Choose Image / PDF</label>';
const newChooseImg = '<label class="btn gold invoice-file-label" for="invoiceImageFile" onclick="document.getElementById(\'invoiceImageFile\').click()">Choose Image / PDF</label>';
if (html.includes(oldChooseImg)) {
  html = html.replace(oldChooseImg, newChooseImg);
  console.log('Updated Choose Image / PDF button with explicit click');
}

const oldChooseExcel = '<label class="btn gold invoice-file-label" for="invoiceExcelFile">Choose File</label>';
const newChooseExcel = '<label class="btn gold invoice-file-label" for="invoiceExcelFile" onclick="document.getElementById(\'invoiceExcelFile\').click()">Choose File</label>';
if (html.includes(oldChooseExcel)) {
  html = html.replace(oldChooseExcel, newChooseExcel);
  console.log('Updated Choose File button with explicit click');
}

// 5. Fix duplicate saveNewInvoice function
// Let's find and remove the broken second saveNewInvoice:
const brokenSecondSave = "function saveNewInvoice(){const r={};invoiceFields.forEach(([k])=>{const el=document.getElementById('inv_add_'+k);r[k]=el?(['buyingQuantity','perQtyCost','discountPct','gstPct','deliveryCharges','totalBuyingCost'].includes(k)?invoiceNumber(el.value):el.value):''});if(!r.vendor&&!r.productDescription){alert('Enter at least Vendor or Product Description.');return}r.importedAt=new Date().toISOString();invoiceRecords.push(r);persistInvoices();closeModal();render();toast('Invoice record added')}";
if (html.includes(brokenSecondSave)) {
  html = html.replace(brokenSecondSave, '/* removed duplicate broken saveNewInvoice */');
  console.log('Removed duplicate broken saveNewInvoice');
}

// 6. Fix openAddInvoice, viewInvoiceRecord, and editInvoiceRecord to safely handle modfoot or inline buttons
// In openAddInvoice:
const oldOpenAddInv = `function openAddInvoice(){
 document.getElementById('modtitle').textContent='Add Invoice Record';
 document.getElementById('modbody').innerHTML=\`
  <div class="grid col2">
   <div class="field"><label>Vendor *</label><input type="text" id="add_inv_vendor" placeholder="e.g. Bharat Synthetics"></div>
   <div class="field"><label>Invoice / Bill No.</label><input type="text" id="add_inv_no" placeholder="e.g. 638"></div>
   <div class="field"><label>Invoice Date</label><input type="date" id="add_inv_date" value="\${new Date().toISOString().slice(0,10)}"></div>
   <div class="field"><label>GSTIN</label><input type="text" id="add_inv_gstin" placeholder="e.g. 27ACDPK9701H1ZM"></div>
   <div class="field full"><label>Product Description *</label><input type="text" id="add_inv_desc" placeholder="e.g. ARIHANT MORANI SEQVENCE"></div>
   <div class="field"><label>HSN No</label><input type="text" id="add_inv_hsn" placeholder="e.g. 540752"></div>
   <div class="field"><label>Product Type</label><input type="text" id="add_inv_type" value="Saree"></div>
   <div class="field"><label>Buying Quantity *</label><input type="number" id="add_inv_qty" value="1" min="1" step="1" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Per Qty Cost *</label><input type="number" id="add_inv_cost" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Discount %</label><input type="number" id="add_inv_disc" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>GST %</label><input type="number" id="add_inv_gst" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Delivery Charges</label><input type="number" id="add_inv_delivery" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Total Buying Cost *</label><input type="number" id="add_inv_total" value="0" step="0.01" style="font-weight:700;color:#560110"></div>
   <div class="field"><label>Paid By Account</label><input type="text" id="add_inv_paid" placeholder="e.g. HDFC Bank"></div>
  </div>\`;
 document.getElementById('modfoot').innerHTML=\`
  <button class="btn light" onclick="closeModal()">Cancel</button>
  <button class="btn gold" onclick="saveNewInvoice()">Save Invoice Record</button>\`;
 openAccessibleModal();
}`;

const newOpenAddInv = `function openAddInvoice(){
 document.getElementById('modtitle').textContent='Add Invoice Record';
 document.getElementById('modbody').innerHTML=\`
  <div class="grid col2">
   <div class="field"><label>Vendor *</label><input type="text" id="add_inv_vendor" placeholder="e.g. Bharat Synthetics"></div>
   <div class="field"><label>Invoice / Bill No.</label><input type="text" id="add_inv_no" placeholder="e.g. 638"></div>
   <div class="field"><label>Invoice Date</label><input type="date" id="add_inv_date" value="\${new Date().toISOString().slice(0,10)}"></div>
   <div class="field"><label>GSTIN</label><input type="text" id="add_inv_gstin" placeholder="e.g. 27ACDPK9701H1ZM"></div>
   <div class="field full"><label>Product Description *</label><input type="text" id="add_inv_desc" placeholder="e.g. ARIHANT MORANI SEQVENCE"></div>
   <div class="field"><label>HSN No</label><input type="text" id="add_inv_hsn" placeholder="e.g. 540752"></div>
   <div class="field"><label>Product Type</label><input type="text" id="add_inv_type" value="Saree"></div>
   <div class="field"><label>Buying Quantity *</label><input type="number" id="add_inv_qty" value="1" min="1" step="1" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Per Qty Cost *</label><input type="number" id="add_inv_cost" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Discount %</label><input type="number" id="add_inv_disc" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>GST %</label><input type="number" id="add_inv_gst" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Delivery Charges</label><input type="number" id="add_inv_delivery" value="0" step="0.01" oninput="recalcAddInvoice()"></div>
   <div class="field"><label>Total Buying Cost *</label><input type="number" id="add_inv_total" value="0" step="0.01" style="font-weight:700;color:#560110"></div>
   <div class="field"><label>Paid By Account</label><input type="text" id="add_inv_paid" placeholder="e.g. HDFC Bank"></div>
  </div>
  <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;padding-top:14px;border-top:1px solid #e9e1d5">
   <button type="button" class="btn light" onclick="closeModal()">Cancel</button>
   <button type="button" class="btn gold" onclick="saveNewInvoice()">Save Invoice Record</button>
  </div>\`;
 const mf = document.getElementById('modfoot');
 if(mf) mf.innerHTML = '';
 openAccessibleModal();
}`;

if (html.includes(oldOpenAddInv)) {
  html = html.replace(oldOpenAddInv, newOpenAddInv);
  console.log('Replaced oldOpenAddInv with resilient newOpenAddInv');
} else {
  console.warn('Could not find exact oldOpenAddInv');
}

// 7. Define the missing OCR functions: recalcOcrReview, addOcrReviewRow, deleteOcrReviewRow, saveOcrInvoice
const ocrFunctionsCode = `
function recalcOcrReview(i){
 const tbody = document.getElementById('ocrReviewBody');
 if(!tbody) return;
 const rows = tbody.querySelectorAll('tr');
 let totalQty = 0;
 let totalAmt = 0;
 rows.forEach((tr, idx) => {
  const qEl = document.getElementById('ocr_qty_' + idx);
  const rEl = document.getElementById('ocr_rate_' + idx);
  const dEl = document.getElementById('ocr_discount_' + idx);
  const gEl = document.getElementById('ocr_gst_' + idx);
  const aEl = document.getElementById('ocr_amount_' + idx);
  if(qEl && rEl && aEl){
   const q = Math.max(0, Number(qEl.value || 0));
   const rt = Math.max(0, Number(rEl.value || 0));
   const d = Math.max(0, Number(dEl ? dEl.value : 0));
   const g = Math.max(0, Number(gEl ? gEl.value : 0));
   const sub = q * rt;
   const net = (sub - (sub * d) / 100) * (1 + g / 100);
   const rounded = Math.round(net * 100) / 100;
   if(idx === i || !aEl.value || aEl.value == '0'){
    aEl.value = rounded;
   }
   totalQty += q;
   totalAmt += Number(aEl.value || 0);
  }
 });
 const foot = document.getElementById('ocrVerifyFoot');
 if(foot){
  foot.innerHTML = 'Quantity: ' + totalQty + ' · Grand Total: ' + money(totalAmt);
 }
}

function addOcrReviewRow(){
 const tbody = document.getElementById('ocrReviewBody');
 if(!tbody) return;
 const i = tbody.querySelectorAll('tr').length;
 const tr = document.createElement('tr');
 tr.id = 'ocr_row_' + i;
 tr.innerHTML = \`
  <td><input class="field" id="ocr_desc_\${i}" value="Saree" placeholder="Description" style="width:100%;min-width:140px"></td>
  <td><input class="field" id="ocr_hsn_\${i}" value="540752" placeholder="HSN" style="width:75px"></td>
  <td><input class="field" type="number" id="ocr_qty_\${i}" value="1" oninput="recalcOcrReview(\${i})" style="width:60px"></td>
  <td><input class="field" type="number" step=".01" id="ocr_rate_\${i}" value="0" oninput="recalcOcrReview(\${i})" style="width:80px"></td>
  <td><input class="field" type="number" step=".01" id="ocr_discount_\${i}" value="0" oninput="recalcOcrReview(\${i})" style="width:65px"></td>
  <td><input class="field" type="number" step=".01" id="ocr_gst_\${i}" value="0" oninput="recalcOcrReview(\${i})" style="width:65px"></td>
  <td><input class="field" type="number" step=".01" id="ocr_amount_\${i}" value="0" style="width:95px;font-weight:700;color:#560110"></td>
  <td style="text-align:center"><button type="button" class="btn light danger" onclick="deleteOcrReviewRow(\${i})" title="Delete row" style="padding:3px 7px;font-size:11px">✕</button></td>
 \`;
 tbody.appendChild(tr);
 recalcOcrReview(i);
}

function deleteOcrReviewRow(i){
 const row = document.getElementById('ocr_row_' + i);
 if(row){
  row.remove();
  recalcOcrReview(-1);
 }
}

function saveOcrInvoice(){
 const p = pendingOcrInvoice;
 const vendor = (document.getElementById('ocr_vendor')?.value || '').trim();
 const invoiceNo = (document.getElementById('ocr_invoiceNo')?.value || '').trim();
 const invoiceDate = (document.getElementById('ocr_invoiceDate')?.value || '').trim() || new Date().toISOString().slice(0, 10);
 const gstin = (document.getElementById('ocr_gstin')?.value || '').trim();

 if(!vendor){
  alert('Please enter or confirm the vendor name.');
  return;
 }

 const tbody = document.getElementById('ocrReviewBody');
 const trs = tbody ? [...tbody.querySelectorAll('tr')] : [];
 if(!trs.length){
  alert('Please have at least one product line item.');
  return;
 }

 const docId = 'INV-DOC-' + Date.now();
 const records = [];

 for(let i = 0; i < trs.length; i++){
  const tr = trs[i];
  const descEl = tr.querySelector('input[id^="ocr_desc_"]');
  const hsnEl = tr.querySelector('input[id^="ocr_hsn_"]');
  const qtyEl = tr.querySelector('input[id^="ocr_qty_"]');
  const rateEl = tr.querySelector('input[id^="ocr_rate_"]');
  const discEl = tr.querySelector('input[id^="ocr_discount_"]');
  const gstEl = tr.querySelector('input[id^="ocr_gst_"]');
  const amtEl = tr.querySelector('input[id^="ocr_amount_"]');

  const desc = (descEl?.value || '').trim();
  const qty = Number(qtyEl?.value || 0);
  const rate = Number(rateEl?.value || 0);
  const disc = Number(discEl?.value || 0);
  const gst = Number(gstEl?.value || 0);
  const amt = Number(amtEl?.value || 0);

  if(!desc){
   alert('Please enter a description for product line #' + (i + 1));
   return;
  }

  records.push({
   vendor,
   invoiceNo,
   invoiceDate,
   gstin,
   productDescription: desc,
   hsn: (hsnEl?.value || '').trim() || '540752',
   productType: 'Saree',
   buyingQuantity: qty || 1,
   perQtyCost: rate,
   discountPct: disc,
   gstPct: gst,
   deliveryCharges: 0,
   totalBuyingCost: amt || Math.round((qty * rate) * 100) / 100,
   paidByAccount: '',
   sourceFile: p?.fileName || 'Invoice Scan',
   sourceType: 'OCR Image/PDF',
   documentId: docId,
   importedAt: new Date().toISOString()
  });
 }

 if(p && p.documentUrl){
  try{
   const docs = JSON.parse(localStorage.getItem('trivenaInvoiceDocuments') || '{}');
   docs[docId] = {
    fileName: p.fileName,
    mime: p.mime,
    dataUrl: p.documentUrl,
    vendor,
    invoiceNo,
    invoiceDate,
    createdAt: new Date().toISOString()
   };
   localStorage.setItem('trivenaInvoiceDocuments', JSON.stringify(docs));
  }catch(e){
   console.warn('Could not store full invoice document in localStorage:', e);
  }
 }

 invoiceRecords.push(...records);
 persistInvoices();
 persistCoreData();
 pendingOcrInvoice = null;
 closeModal();
 render();
 toast(records.length + ' invoice record(s) saved successfully');
}
`;

// Insert the OCR functions right before `function cancelOcrInvoice()`
if (!html.includes('function saveOcrInvoice()')) {
  const cancelIdx = html.indexOf('function cancelOcrInvoice()');
  if (cancelIdx !== -1) {
    html = html.slice(0, cancelIdx) + ocrFunctionsCode + '\n\n' + html.slice(cancelIdx);
    console.log('Inserted missing OCR functions before cancelOcrInvoice');
  } else {
    console.warn('Could not find function cancelOcrInvoice()');
  }
}

// 8. Add drag and drop to invoice-scan-zone and invoice-dropzone
// In startInvoiceOCR: reset input.value after reading file so re-selecting same file triggers onchange
const oldStartOcr = "async function startInvoiceOCR(input){\n const file=input.files?.[0]; if(!file) return;";
const newStartOcr = `async function startInvoiceOCR(input){
 const file=input.files?.[0]; if(!file) return;
 try { input.value = ''; } catch(e){}`;
if (html.includes(oldStartOcr)) {
  html = html.replace(oldStartOcr, newStartOcr);
  console.log('Added input.value reset to startInvoiceOCR');
}

// 9. Ensure viewInvoiceRecord and editInvoiceRecord also safely handle modfoot
html = html.replace(
  "document.getElementById('modfoot').innerHTML = '<button class=\"btn light\" onclick=\"closeModal()\">Close</button>';\n openModal();",
  "const _mf = document.getElementById('modfoot'); if(_mf) _mf.innerHTML = '<button class=\"btn light\" onclick=\"closeModal()\">Close</button>';\n openModal();"
);

html = html.replace(
  "document.getElementById('modfoot').innerHTML = `\n  <button class=\"btn light\" onclick=\"closeModal()\">Cancel</button>\n  <button class=\"btn gold\" onclick=\"saveInvoiceEdit(${i})\">Save Changes</button>`;\n openModal();",
  "const _mf2 = document.getElementById('modfoot'); if(_mf2) _mf2.innerHTML = `\n  <button class=\"btn light\" onclick=\"closeModal()\">Cancel</button>\n  <button class=\"btn gold\" onclick=\"saveInvoiceEdit(${i})\">Save Changes</button>`;\n openModal();"
);

// Save to all 3 target files
files.forEach(f => {
  fs.writeFileSync(f, html, 'utf8');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').substring(0, 16);
  console.log('Wrote', f, 'length:', html.length, 'sha256:', hash);
});
