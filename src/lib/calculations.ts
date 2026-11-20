// TRIVENA Centralized Business Calculation Engine
// Mirrors and standardizes V10's exact calculation logic

export interface CalculationInput {
  purchase_price: number;
  expense_snapshot?: number;
  margin_percent?: number;
  extra_expenses?: number;
  tag_price?: number;
  discount_percent?: number;
  selling_price?: number;
}

export interface CalculationResult {
  expense: number;
  landing_cost: number;
  margin_amount: number;
  calculated_price: number;
  tag_price: number;
  actual_selling_price: number;
  discount_amount: number;
  discount_percent: number;
  profit: number;
}

/**
 * Calculates complete pricing breakdown for a saree product.
 * Respects business rule: User's manual Tag Price takes precedence over calculated price.
 */
export function calculatePricing(
  input: CalculationInput,
  defaultMargin = 95,
  defaultExpenses = 260
): CalculationResult {
  const purchase = Math.max(0, Number(input.purchase_price) || 0);
  const expense = Number(input.expense_snapshot ?? defaultExpenses);
  const landingCost = purchase + expense;
  
  const marginPct = Number(input.margin_percent ?? defaultMargin) / 100;
  const marginAmount = landingCost * (1 + marginPct);
  
  const extraExpenses = Number(input.extra_expenses ?? 160);
  const calculatedPrice = Math.round(marginAmount + extraExpenses);
  
  // Tag price: If user explicitly provided tag_price, use that; otherwise default to calculatedPrice
  const tagPrice = input.tag_price !== undefined && input.tag_price !== null && !isNaN(input.tag_price) && input.tag_price > 0
    ? Number(input.tag_price)
    : calculatedPrice;
    
  let actualSellingPrice = tagPrice;
  let discountAmount = 0;
  let discountPercent = Number(input.discount_percent || 0);

  if (input.selling_price !== undefined && input.selling_price !== null && !isNaN(input.selling_price) && input.selling_price > 0) {
    actualSellingPrice = Number(input.selling_price);
    discountAmount = Math.max(0, tagPrice - actualSellingPrice);
    discountPercent = tagPrice > 0 ? (discountAmount / tagPrice) * 100 : 0;
  } else if (discountPercent > 0) {
    discountAmount = (tagPrice * discountPercent) / 100;
    actualSellingPrice = Math.max(0, tagPrice - discountAmount);
  }

  // Profit = Selling Price - Purchase Price - Expenses
  const profit = actualSellingPrice - purchase - expense;

  return {
    expense,
    landing_cost: landingCost,
    margin_amount: marginAmount,
    calculated_price: calculatedPrice,
    tag_price: tagPrice,
    actual_selling_price: actualSellingPrice,
    discount_amount: discountAmount,
    discount_percent: discountPercent,
    profit,
  };
}

/**
 * Calculates expense item totals (used in Expense Modal and Invoice calculations)
 */
export function calculateExpenseTotals(
  quantity: number,
  perQtyCost: number,
  discountPercent = 0,
  gstPercent = 0
) {
  const qty = Math.max(0, Number(quantity) || 0);
  const cost = Math.max(0, Number(perQtyCost) || 0);
  const subtotal = qty * cost;
  
  const discountPct = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const discountAmount = (subtotal * discountPct) / 100;
  
  const taxableAmount = subtotal - discountAmount;
  const gstPct = Math.min(100, Math.max(0, Number(gstPercent) || 0));
  const gstAmount = (taxableAmount * gstPct) / 100;
  
  const totalExpense = taxableAmount + gstAmount;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    gstAmount,
    totalExpense,
  };
}
