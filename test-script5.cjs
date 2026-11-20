const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');

const regex = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
let match;
let scripts = [];
while ((match = regex.exec(html)) !== null) {
  scripts.push(match[1]);
}
const mainScript = scripts[4]; // Script 5

const ctx = {
  console: console,
  setTimeout: () => 1,
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  localStorage: { getItem: () => null, setItem: () => null },
  window: { addEventListener: () => {} },
  document: { addEventListener: () => {}, getElementById: () => ({ innerHTML: '' }), querySelector: () => null, querySelectorAll: () => [] }
};
vm.createContext(ctx);

try {
  vm.runInContext(mainScript, ctx);
  console.log('Script 5 compiled and ran successfully!');
  const pLen = vm.runInContext('products.length', ctx);
  const sLen = vm.runInContext('selling.length', ctx);
  console.log('Products count:', pLen);
  console.log('Selling count:', sLen);
  const d = vm.runInContext('getDashboardData()', ctx);
  const money = vm.runInContext('money', ctx);
  const revenue = d.revenue;
  const purchase = d.purchaseValue;
  const landing = d.landingValue;
  const profit = d.profit;
  const margin = revenue > 0 ? Math.round(profit / revenue * 100) : 0;
  console.log('Live figures:', {
    total: pLen,
    inStock: pLen - d.sold,
    sold: d.sold,
    revenue: money(revenue),
    purchase: money(purchase),
    landing: money(landing),
    profit: money(profit),
    margin: margin + '%'
  });
} catch (e) {
  console.error('Error running script 5:', e);
}
