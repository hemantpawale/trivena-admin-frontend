const fs = require('fs');
const content = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');
const fnStart = content.indexOf('function ocrMoney(v){');
const fnEnd = content.indexOf('async function startInvoiceOCR', fnStart);
const fnCode = content.slice(fnStart, fnEnd).replace('function parseInvoiceOCR', 'global.parseInvoiceOCR = function');
eval(fnCode);

const rawText = `Kamal Textile
STHFLOOR, 198 CITY Hug PETH, PUNE 411002
CONTACT : gg55040130
Ws PRERANA MARATHE (PUNAWALE) voce No. 1284
1011012026.
HANV8352 (FAV) [sore so aas0 600 00001 oy | 286000
2 Kiva $8) 54078450 1 gou00 690) 000] 469000
3] RUMI (KRISHNA) |sorioso mmm 700 670001 00 i000
| SARGAM LILAN (KAN) Sao754 50 maool 600 800.00 0 Copp
S AARNICHECKS (SAWPU) [540784 80 rssco soo 72000) 0901 F500)
5 STARPLUS (NM) i015, 50 © ewzs aco 58500 099) TEN
ACE I — Ll soo 200 560.00] 000
Grand Total 23000.00`;

const res = global.parseInvoiceOCR(rawText);
console.log('Vendor:', res.vendor);
console.log('BillNo:', res.invoiceNo);
console.log('Date:', res.invoiceDate);
console.log('Total:', res.totalBuyingCost);
console.log('Items parsed (' + res.rows.length + '):');
console.log(JSON.stringify(res.rows, null, 2));
