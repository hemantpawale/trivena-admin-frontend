export function calculatePricing(input, defaultMargin = 95, defaultExpenses = 260) {
  const purchase = Math.max(0, Number(input.purchase_price) || 0);
  const expense = Number(input.expense_snapshot ?? defaultExpenses);
  const landingCost = purchase + expense;
  
  const marginPct = Number(input.margin_percent ?? defaultMargin) / 100;
  const marginAmount = landingCost * (1 + marginPct);
  
  const extraExpenses = Number(input.extra_expenses ?? 160);
  const calculatedPrice = Math.round(marginAmount + extraExpenses);
  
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

export function calculateExpenseTotals(quantity, perQtyCost, discountPercent = 0, gstPercent = 0) {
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
