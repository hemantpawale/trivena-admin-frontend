function dashboard(){
 const d = getDashboardData();
 const soldCodes = new Set(selling.map(x => String(x.code || '').trim().toUpperCase()));
 const total = products.length;
 const inStock = products.filter(p => !soldCodes.has(String(p.code || '').trim().toUpperCase())).length;
 const sold = total - inStock;
 const inStockPct = total ? Math.round(inStock / total * 100) : 0;
 const soldPct = total ? Math.round(sold / total * 100) : 0;
 const revenue = d.revenue;
 const purchase = d.purchaseValue;
 const landing = d.landingValue;
 const profit = d.profit;
 const margin = revenue > 0 ? Math.round(profit / revenue * 100) : 0;

 // ── FINANCIAL COMPARISON SVG CHART (Sales Revenue, Purchase, Landing, Net Profit) ──
 const chartMax = Math.max(1, revenue, purchase, landing, profit, 5500);
 const yMaxCeil = Math.ceil(chartMax / 1000) * 1000;
 const svgW = 640;
 const svgH = 240;
 const padL = 65;
 const padR = 25;
 const padT = 25;
 const padB = 40;
 const plotW = svgW - padL - padR;
 const plotH = svgH - padT - padB;

 const yTicks = [0, yMaxCeil * 0.25, yMaxCeil * 0.5, yMaxCeil * 0.75, yMaxCeil];
 const gridLines = yTicks.map(t => {
  const y = padT + plotH - (t / yMaxCeil * plotH);
  return '<line x1="' + padL + '" y1="' + y + '" x2="' + (svgW - padR) + '" y2="' + y + '" stroke="#e9e2d8" stroke-dasharray="3,3" stroke-width="1"/>' +
         '<text x="' + (padL - 10) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10.5" fill="#817970" font-family="system-ui, sans-serif">' +
         (t === 0 ? '₹0' : '₹' + (t >= 1000 ? (t / 1000).toFixed(1) + 'k' : t)) + '</text>';
 }).join('');

 const metrics = [
  { key: 'rev', label: 'Sales Revenue', val: revenue, color1: '#650018', color2: '#800020', tag: 'Realized' },
  { key: 'pur', label: 'Purchase (Invest.)', val: purchase, color1: '#c5a15a', color2: '#d8b56f', tag: 'Cost' },
  { key: 'lan', label: 'Landing Value', val: landing, color1: '#9b712b', color2: '#b88a3e', tag: 'Total Cost' },
  { key: 'prf', label: 'Net Profit', val: profit, color1: '#198754', color2: '#28a745', tag: margin + '% Margin' }
 ];

 const barGroupCount = metrics.length;
 const barW = 54;
 const step = plotW / barGroupCount;

 const barsSvg = metrics.map((m, i) => {
  const barH = Math.max(4, Math.round((m.val / yMaxCeil) * plotH));
  const x = padL + i * step + (step - barW) / 2;
  const y = padT + plotH - barH;
  const valFormatted = money(m.val);
  return '<g class="dash-bar-group" data-label="' + m.label + '" data-val="' + valFormatted + '">' +
         '<defs>' +
         '<linearGradient id="barGrad_' + m.key + '" x1="0" y1="0" x2="0" y2="1">' +
         '<stop offset="0%" stop-color="' + m.color2 + '"/>' +
         '<stop offset="100%" stop-color="' + m.color1 + '"/>' +
         '</linearGradient>' +
         '</defs>' +
         '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + barH + '" rx="6" fill="url(#barGrad_' + m.key + ')" class="dash-svg-bar"/>' +
         '<text x="' + (x + barW / 2) + '" y="' + (y - 7) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#292522" font-family="system-ui, sans-serif">' + valFormatted + '</text>' +
         '<text x="' + (x + barW / 2) + '" y="' + (svgH - 18) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#817970" font-family="system-ui, sans-serif">' + m.label + '</text>' +
         '<text x="' + (x + barW / 2) + '" y="' + (svgH - 4) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + m.color1 + '" font-family="system-ui, sans-serif">' + m.tag + '</text>' +
         '</g>';
 }).join('');

 const mainChartSvg = '<svg viewBox="0 0 ' + svgW + ' ' + svgH + '" class="dash-main-svg" role="img" aria-label="Sales and Profit Financial Comparison">' +
  gridLines +
  '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (svgW - padR) + '" y2="' + (padT + plotH) + '" stroke="#cfc5b8" stroke-width="1.5"/>' +
  barsSvg +
  '</svg>';

 // ── INVENTORY OVERVIEW DONUT RING SVG ──
 const r = 50;
 const cx = 75;
 const cy = 75;
 const strokeW = 16;
 const circumference = 2 * Math.PI * r;
 const soldDash = circumference * (sold / Math.max(1, total));
 const stockDash = circumference * (inStock / Math.max(1, total));

 const donutSvg = '<svg viewBox="0 0 150 150" class="dash-donut-svg" role="img" aria-label="Inventory Distribution Donut">' +
  '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#f0ebe1" stroke-width="' + strokeW + '"/>' +
  '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#c5a15a" stroke-width="' + strokeW + '" stroke-dasharray="' + stockDash + ' ' + circumference + '" stroke-dashoffset="0" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
  '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#650018" stroke-width="' + strokeW + '" stroke-dasharray="' + soldDash + ' ' + circumference + '" stroke-dashoffset="' + (-stockDash) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
  '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" font-size="24" font-weight="800" fill="#292522" font-family="Georgia, serif">' + total + '</text>' +
  '<text x="' + cx + '" y="' + (cy + 12) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#817970" text-transform="uppercase" letter-spacing="0.5">Total Sarees</text>' +
  '</svg>';

 return '' +
  '<!-- ── DASHBOARD INTRODUCTION ── -->' +
  '<div class="db-hero-header">' +
   '<div class="db-hero-titles">' +
    '<div class="db-eyebrow">TRIVENA · BUSINESS INTELLIGENCE</div>' +
    '<h1 class="db-main-title">Dashboard</h1>' +
    '<div class="db-subtitle">Track inventory, purchases, sales and daily operations.</div>' +
   '</div>' +
   '<div class="db-hero-actions">' +
    '<span class="db-live-pill">' +
     '<span class="db-live-dot"></span>' +
     'Live Store Analytics' +
    '</span>' +
    '<button type="button" class="db-hero-btn" onclick="render()" title="Refresh Dashboard Data">' +
     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;"><path d="M21 2v6h-6M3 12a9 9 0 0 1 15-6.7L21 8M3 22v-6h6M21 12a9 9 0 0 1-15 6.7L3 16"/></svg>' +
     'Refresh' +
    '</button>' +
   '</div>' +
  '</div>' +

  '<!-- ── ROW 2: FOUR COMPACT KPI CARDS IN ONE ROW ── -->' +
  '<div class="db-kpi-grid">' +
   '<!-- CARD 1: TOTAL SAREES -->' +
   '<div class="db-ref-kpi">' +
    '<div class="db-ref-kpi-top">' +
     '<span class="db-ref-kpi-lbl">TOTAL SAREES</span>' +
     '<div class="db-ref-kpi-icon burg">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>' +
     '</div>' +
    '</div>' +
    '<div class="db-ref-kpi-val">' + total + '</div>' +
    '<div class="db-ref-kpi-foot">Inventory records</div>' +
   '</div>' +

   '<!-- CARD 2: IN STOCK -->' +
   '<div class="db-ref-kpi">' +
    '<div class="db-ref-kpi-top">' +
     '<span class="db-ref-kpi-lbl">IN STOCK</span>' +
     '<div class="db-ref-kpi-icon green">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h12v12H3zM15 11h4l3 4v4h-7z"/><circle cx="7" cy="20" r="2"/><circle cx="18" cy="20" r="2"/></svg>' +
     '</div>' +
    '</div>' +
    '<div class="db-ref-kpi-val">' + inStock + '</div>' +
    '<div class="db-ref-kpi-foot">' + inStockPct + '% still unsold</div>' +
   '</div>' +

   '<!-- CARD 3: SOLD -->' +
   '<div class="db-ref-kpi">' +
    '<div class="db-ref-kpi-top">' +
     '<span class="db-ref-kpi-lbl">SOLD</span>' +
     '<div class="db-ref-kpi-icon gold">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 5V3h10v2M8 11h8"/></svg>' +
     '</div>' +
    '</div>' +
    '<div class="db-ref-kpi-val">' + sold + '</div>' +
    '<div class="db-ref-kpi-foot">' + soldPct + '% of inventory</div>' +
   '</div>' +

   '<!-- CARD 4: SALES REVENUE -->' +
   '<div class="db-ref-kpi highlight">' +
    '<div class="db-ref-kpi-top">' +
     '<span class="db-ref-kpi-lbl">SALES REVENUE</span>' +
     '<div class="db-ref-kpi-icon burg-solid">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h9l5 5v13H6zM15 3v5h5M9 13h8M9 17h8"/></svg>' +
     '</div>' +
    '</div>' +
    '<div class="db-ref-kpi-val highlight">' + money(revenue) + '</div>' +
    '<div class="db-ref-kpi-foot">Actual selling value</div>' +
   '</div>' +
  '</div>' +

  '<!-- ── ROW 3: MAIN ANALYTICS SECTION (TWO-COLUMN) ── -->' +
  '<div class="db-analytics-grid">' +
   '<!-- LEFT SIDE: SALES & PROFIT TREND -->' +
   '<div class="db-ref-card db-chart-main-card">' +
    '<div class="db-ref-card-head">' +
     '<div>' +
      '<h3 class="db-ref-card-title">Sales &amp; Profit Trend</h3>' +
      '<p class="db-ref-card-sub">Business financial performance</p>' +
     '</div>' +
     '<div class="db-chart-legend">' +
      '<span class="db-leg-item"><span class="db-leg-color burg"></span> Revenue</span>' +
      '<span class="db-leg-item"><span class="db-leg-color gold"></span> Investment</span>' +
      '<span class="db-leg-item"><span class="db-leg-color bronze"></span> Landing</span>' +
      '<span class="db-leg-item"><span class="db-leg-color green"></span> Profit</span>' +
     '</div>' +
    '</div>' +

    '<div class="db-main-chart-wrapper">' +
     mainChartSvg +
    '</div>' +

    '<!-- METRIC SUMMARY STRIP -->' +
    '<div class="db-chart-summary-strip">' +
     '<div class="db-sum-cell">' +
      '<span class="db-sum-lbl">Sales Revenue</span>' +
      '<strong class="db-sum-val">' + money(revenue) + '</strong>' +
     '</div>' +
     '<div class="db-sum-cell">' +
      '<span class="db-sum-lbl">Purchase (Invest.)</span>' +
      '<strong class="db-sum-val">' + money(purchase) + '</strong>' +
     '</div>' +
     '<div class="db-sum-cell">' +
      '<span class="db-sum-lbl">Landing Value</span>' +
      '<strong class="db-sum-val">' + money(landing) + '</strong>' +
     '</div>' +
     '<div class="db-sum-cell accent">' +
      '<span class="db-sum-lbl">Net Profit</span>' +
      '<strong class="db-sum-val profit">' + money(profit) + ' (' + margin + '%)</strong>' +
     '</div>' +
    '</div>' +
   '</div>' +

   '<!-- RIGHT SIDE: INVENTORY OVERVIEW -->' +
   '<div class="db-ref-card db-inventory-card">' +
    '<div class="db-ref-card-head">' +
     '<div>' +
      '<h3 class="db-ref-card-title">Inventory Overview</h3>' +
      '<p class="db-ref-card-sub">Stock distribution &amp; sell-through</p>' +
     '</div>' +
    '</div>' +

    '<div class="db-donut-center-wrap">' +
     donutSvg +
    '</div>' +

    '<div class="db-inv-details-list">' +
     '<div class="db-inv-item">' +
      '<div class="db-inv-left">' +
       '<span class="db-inv-bullet green"></span>' +
       '<div>' +
        '<div class="db-inv-name">In Stock Sarees</div>' +
        '<div class="db-inv-hint">' + inStockPct + '% available in store</div>' +
       '</div>' +
      '</div>' +
      '<div class="db-inv-right">' +
       '<strong>' + inStock + '</strong>' +
       '<span class="db-status-chip stock">Available</span>' +
      '</div>' +
     '</div>' +

     '<div class="db-inv-item">' +
      '<div class="db-inv-left">' +
       '<span class="db-inv-bullet burg"></span>' +
       '<div>' +
        '<div class="db-inv-name">Sold Sarees</div>' +
        '<div class="db-inv-hint">' + soldPct + '% inventory turnover</div>' +
       '</div>' +
      '</div>' +
      '<div class="db-inv-right">' +
       '<strong>' + sold + '</strong>' +
       '<span class="db-status-chip sold">Completed</span>' +
      '</div>' +
     '</div>' +

     '<div class="db-inv-item">' +
      '<div class="db-inv-left">' +
       '<span class="db-inv-bullet gold"></span>' +
       '<div>' +
        '<div class="db-inv-name">Landing Asset Value</div>' +
        '<div class="db-inv-hint">Includes landed per-piece expenses</div>' +
       '</div>' +
      '</div>' +
      '<div class="db-inv-right">' +
       '<strong>' + money(landing) + '</strong>' +
      '</div>' +
     '</div>' +
    '</div>' +

    '<div class="db-inv-progress-foot">' +
     '<div class="db-inv-prog-head">' +
      '<span>Sell-Through Rate</span>' +
      '<strong>' + soldPct + '%</strong>' +
     '</div>' +
     '<div class="db-inv-prog-track">' +
      '<div class="db-inv-prog-bar" style="width:' + soldPct + '%;"></div>' +
     '</div>' +
    '</div>' +
   '</div>' +
  '</div>' +

  '<!-- ── ROW 4: LOWER SECTION — BUSINESS SUMMARY & FINANCIAL SNAPSHOT ── -->' +
  '<div class="db-lower-grid">' +
   '<!-- LEFT SIDE: BUSINESS SUMMARY TABLE -->' +
   '<div class="db-ref-card db-summary-table-card">' +
    '<div class="db-ref-card-head">' +
     '<div>' +
      '<h3 class="db-ref-card-title">Business Summary</h3>' +
      '<p class="db-ref-card-sub">Core operational metrics &amp; status</p>' +
     '</div>' +
     '<button type="button" class="btn light db-sml-btn" onclick="go(\'Purchase Details\')">' +
      'View Inventory &rarr;' +
     '</button>' +
    '</div>' +

    '<div class="db-table-scroll-container">' +
     '<table class="db-ref-table">' +
      '<thead>' +
       '<tr>' +
        '<th>BUSINESS METRIC</th>' +
        '<th style="text-align:right;">VALUE</th>' +
        '<th>DETAILS</th>' +
        '<th>STATUS</th>' +
       '</tr>' +
      '</thead>' +
      '<tbody>' +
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
      '</tbody>' +
     '</table>' +
    '</div>' +
   '</div>' +

   '<!-- RIGHT SIDE: FINANCIAL SNAPSHOT -->' +
   '<div class="db-ref-card db-snapshot-card">' +
    '<div class="db-ref-card-head">' +
     '<div>' +
      '<h3 class="db-ref-card-title">Financial Snapshot</h3>' +
      '<p class="db-ref-card-sub">Capital &amp; profitability breakdown</p>' +
     '</div>' +
    '</div>' +

    '<div class="db-snap-rows">' +
     '<div class="db-snap-row">' +
      '<span class="db-snap-label">Sales Revenue</span>' +
      '<span class="db-snap-val">' + money(revenue) + '</b>' +
     '</div>' +
     '<div class="db-snap-row">' +
      '<span class="db-snap-label">Purchase Investment</span>' +
      '<span class="db-snap-val">' + money(purchase) + '</b>' +
     '</div>' +
     '<div class="db-snap-row">' +
      '<span class="db-snap-label">Landing Value</span>' +
      '<span class="db-snap-val">' + money(landing) + '</b>' +
     '</div>' +

     '<!-- NET PROFIT HIGHLIGHT BOX -->' +
     '<div class="db-snap-profit-highlight">' +
      '<div class="db-snap-pro-top">' +
       '<span class="db-snap-pro-lbl">NET PROFIT</span>' +
       '<span class="db-status-chip profit">' + margin + '% Margin</span>' +
      '</div>' +
      '<div class="db-snap-pro-val">' + money(profit) + '</div>' +
      '<div class="db-snap-pro-sub">' + margin + '% net return on realized sales</div>' +
     '</div>' +

     '<div class="db-snap-margin-section">' +
      '<div class="db-snap-mar-head">' +
       '<span>Profit Margin Performance</span>' +
       '<strong>' + margin + '%</strong>' +
       '</div>' +
      '<div class="db-snap-mar-track">' +
       '<div class="db-snap-mar-bar" style="width:' + Math.min(100, margin) + '%;"></div>' +
      '</div>' +
     '</div>' +

     '<div class="db-snap-badge-box">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:16px;height:16px;color:#198754;flex-shrink:0;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>' +
      '<span>Healthy retail profit margin of <strong>' + margin + '%</strong> achieved on current sales register.</span>' +
     '</div>' +
    '</div>' +
   '</div>' +
  '</div>';
}
