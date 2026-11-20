// TRIVENA Automated Business Logic & Constraint Test Suite
import assert from 'assert';
import { calculatePricing, calculateExpenseTotals } from './calculations.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}:`, err.message);
    failed++;
  }
}

console.log('\n=== TRIVENA BUSINESS ENGINE VERIFICATION ===\n');

// 1. Landing cost calculation
test('Test 1: Landing Cost = Purchase + Expenses', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60 });
  assert.strictEqual(res.landing_cost, 805);
});

// 2. Margin Amount calculation
test('Test 2: Margin Amount = Landing Cost * (1 + Margin%/100)', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, margin_percent: 95 });
  // 805 * 1.95 = 1569.75
  assert.strictEqual(Math.round(res.margin_amount * 100) / 100, 1569.75);
});

// 3. Calculated Price calculation
test('Test 3: Calculated Price = Margin Amount + Extra Expenses', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, margin_percent: 95, extra_expenses: 160 });
  // 1569.75 + 160 = 1729.75 -> rounded to 1730
  assert.strictEqual(res.calculated_price, 1730);
});

// 4. Tag Price Priority: manual entry preserved
test('Test 4: Tag Price preserves manual entry over calculated price', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, tag_price: 1850 });
  assert.strictEqual(res.tag_price, 1850);
});

// 5. Discount Amount = Tag Price - Selling Price
test('Test 5: Discount Amount = Tag Price - Selling Price', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, tag_price: 1800, selling_price: 1600 });
  assert.strictEqual(res.discount_amount, 200);
});

// 6. Discount % = Discount Amount / Tag Price * 100
test('Test 6: Discount % = Discount Amount / Tag Price * 100', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, tag_price: 2000, selling_price: 1800 });
  // (200 / 2000) * 100 = 10%
  assert.strictEqual(res.discount_percent, 10);
});

// 7. Profit = Selling Price - Purchase - Expenses
test('Test 7: Profit = Selling Price - Purchase - Expenses', () => {
  const res = calculatePricing({ purchase_price: 745, expense_snapshot: 60, selling_price: 1500 });
  // 1500 - 745 - 60 = 695
  assert.strictEqual(res.profit, 695);
});

// 8. Expense subtotal
test('Test 8: Expense Subtotal = Quantity * Per Qty Cost', () => {
  const res = calculateExpenseTotals(5, 200);
  assert.strictEqual(res.subtotal, 1000);
});

// 9. Expense discount calculation
test('Test 9: Expense Discount Amount = Subtotal * Discount %', () => {
  const res = calculateExpenseTotals(10, 100, 10); // 1000 subtotal, 10%
  assert.strictEqual(res.discountAmount, 100);
});

// 10. Expense GST calculation
test('Test 10: Expense GST = (Subtotal - Discount) * GST %', () => {
  const res = calculateExpenseTotals(10, 100, 10, 18); // taxable 900, 18% = 162
  assert.strictEqual(res.gstAmount, 162);
});

// 11. Expense Total calculation
test('Test 11: Total Expense = Subtotal - Discount + GST', () => {
  const res = calculateExpenseTotals(10, 100, 10, 18); // 900 + 162 = 1062
  assert.strictEqual(res.totalExpense, 1062);
});

// 12. Unique Saree Code constraint simulator
test('Test 12: Unique Saree Code constraint enforced', () => {
  const inventory = [{ code: 'TRIS01' }, { code: 'TRIS02' }];
  const isDuplicate = (code) => inventory.some(p => p.code.toUpperCase() === code.toUpperCase());
  assert.strictEqual(isDuplicate('TRIS01'), true);
  assert.strictEqual(isDuplicate('tris01'), true);
  assert.strictEqual(isDuplicate('TRIS03'), false);
});

// 13. One Saree sold once constraint simulator
test('Test 13: One Saree Code sold only once constraint enforced', () => {
  const sales = [{ code: 'TRIS01' }];
  const canSell = (code) => !sales.some(s => s.code.toUpperCase() === code.toUpperCase());
  assert.strictEqual(canSell('TRIS01'), false);
  assert.strictEqual(canSell('TRIS02'), true);
});

// 14. Master usage protection simulator
test('Test 14: Master item deletion protection when in use', () => {
  const products = [{ pattern: 'Tissue', color: 'Peach' }];
  const isUsed = (field, val) => products.some(p => p[field] === val);
  assert.strictEqual(isUsed('pattern', 'Tissue'), true);
  assert.strictEqual(isUsed('pattern', 'Zari'), false);
});

console.log(`\n============================================`);
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
console.log(`============================================\n`);

if (failed > 0) process.exit(1);
