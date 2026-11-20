const fs = require('fs');
const vm = require('vm');

let code = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/dashboard-impl.js', 'utf8');

// Replace <b class="db-snap-val"> with <span class="db-snap-val">
code = code.replace(/<b class="db-snap-val">/g, '<span class="db-snap-val">');
code = code.replace(/<\/b><\/div>/g, '</span></div>');

// Re-write table rows cleanly with <span class="db-tbl-val">
const oldTbodyStart = code.indexOf('<tbody>');
const oldTbodyEnd = code.indexOf('</tbody>', oldTbodyStart);

const newTbody = `<tbody>' +
       '<tr>' +
        '<td><strong>Total Sarees</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + total + '</span></td>' +
        '<td class="db-tbl-details">Catalog inventory records</td>' +
        '<td><span class="db-status-chip neutral">Active</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>In Stock</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + inStock + '</span></td>' +
        '<td class="db-tbl-details">' + inStockPct + '% available in store</td>' +
        '<td><span class="db-status-chip stock">In Stock</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>Sold</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + sold + '</span></td>' +
        '<td class="db-tbl-details">' + soldPct + '% inventory turnover</td>' +
        '<td><span class="db-status-chip gold">Delivered</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>Sales Revenue</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + money(revenue) + '</span></td>' +
        '<td class="db-tbl-details">Realized sales income</td>' +
        '<td><span class="db-status-chip burg">Realized</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>Purchase Investment</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + money(purchase) + '</span></td>' +
        '<td class="db-tbl-details">Direct procurement cost</td>' +
        '<td><span class="db-status-chip neutral">Invested</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>Landing Value</strong></td>' +
        '<td class="money" style="text-align:right;"><span class="db-tbl-val">' + money(landing) + '</span></td>' +
        '<td class="db-tbl-details">Landed inventory asset base</td>' +
        '<td><span class="db-status-chip neutral">Asset Base</span></td>' +
       '</tr>' +
       '<tr>' +
        '<td><strong>Net Profit</strong></td>' +
        '<td class="money positive" style="text-align:right;"><span class="db-tbl-val profit">' + money(profit) + '</span></td>' +
        '<td class="db-tbl-details">' + margin + '% overall profit margin</td>' +
        '<td><span class="db-status-chip profit">Profitable</span></td>' +
       '</tr>' +
      '`;

if (oldTbodyStart !== -1 && oldTbodyEnd !== -1) {
  code = code.substring(0, oldTbodyStart) + newTbody + code.substring(oldTbodyEnd);
}

fs.writeFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/dashboard-impl.js', code);
new vm.Script(code);
console.log('dashboard-impl.js successfully patched and validated!');
