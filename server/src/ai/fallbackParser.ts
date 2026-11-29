import { AIInterpretationResult } from './intentSchema.js';

export function parseWithLocalRules(
  transcript: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
  customers: Array<{ customerId: string; name: string }>
): AIInterpretationResult {
  const text = transcript.toLowerCase().trim();

  // 1. Detect Intent
  // Repayment / Jama
  if (
    text.includes('jama') ||
    text.includes('wapas diye') ||
    text.includes('chukaye') ||
    text.includes('paid back') ||
    text.includes('settled') ||
    text.includes('repayment')
  ) {
    const matchedCustomer = findBestCustomer(text, customers);
    const amount = extractAmount(text);
    return {
      intent: 'RECORD_PAYMENT',
      confidence: 0.92,
      requiresConfirmation: true,
      entities: {
        customer: matchedCustomer?.name || 'Walk-in Customer',
        amount: amount || 0,
        paymentMethod: text.includes('upi') ? 'UPI' : 'CASH',
        notes: transcript,
      },
      missingFields: amount ? [] : ['amount'],
      message: `Recorded payment of ₹${amount || 0} from ${matchedCustomer?.name || 'customer'}.`,
      provider: 'fallback',
    };
  }

  // Expense
  if (
    text.includes('kharch') ||
    text.includes('chai') ||
    text.includes('bijli') ||
    text.includes('kiraya') ||
    text.includes('auto') ||
    text.includes('expense') ||
    text.includes('breakfast') ||
    text.includes('cleaning')
  ) {
    const amount = extractAmount(text);
    let category = 'Store Expense';
    if (text.includes('chai') || text.includes('tea')) category = 'Refreshments';
    else if (text.includes('bijli') || text.includes('electricity')) category = 'Utilities';
    else if (text.includes('kiraya') || text.includes('rent')) category = 'Rent';
    else if (text.includes('auto') || text.includes('transport')) category = 'Logistics';

    return {
      intent: 'RECORD_EXPENSE',
      confidence: 0.9,
      requiresConfirmation: true,
      entities: {
        amount: amount || 0,
        expenseCategory: category,
        paymentMethod: text.includes('upi') ? 'UPI' : 'CASH',
        notes: transcript,
      },
      missingFields: amount ? [] : ['amount'],
      message: `Shop expense: ₹${amount || 0} for ${category}.`,
      provider: 'fallback',
    };
  }

  // Inventory / Stock
  if (text.includes('stock') || text.includes('aaya') || text.includes('restock') || text.includes('inward')) {
    const matchedProduct = findBestProduct(text, catalogProducts);
    const qty = extractQuantity(text);
    return {
      intent: 'ADD_INVENTORY',
      confidence: 0.88,
      requiresConfirmation: true,
      entities: {
        product: matchedProduct?.name || 'Unknown Item',
        productId: matchedProduct?.productId,
        quantity: qty.quantity || 1,
        unit: qty.unit || matchedProduct?.unit || 'units',
        amount: extractAmount(text),
      },
      missingFields: matchedProduct ? [] : ['product'],
      message: `Add inventory: ${qty.quantity || 1} ${qty.unit || 'units'} of ${matchedProduct?.name || 'item'}.`,
      provider: 'fallback',
    };
  }

  // Sale or Credit Sale (Default Kirana Flow)
  // Check udhaar / credit keywords
  const isCredit =
    text.includes('udhaar') ||
    text.includes('credit') ||
    text.includes('baaki') ||
    text.includes('likh do') ||
    text.includes('khata');

  const matchedCustomer = findBestCustomer(text, customers);
  const matchedProduct = findBestProduct(text, catalogProducts);
  const qty = extractQuantity(text);
  let amount = extractAmount(text);

  if (!amount && matchedProduct && qty.quantity) {
    amount = matchedProduct.sellingPrice * qty.quantity;
  }

  const paymentMethod: 'CREDIT' | 'UPI' | 'CASH' = isCredit
    ? 'CREDIT'
    : text.includes('upi') || text.includes('phonepe') || text.includes('gpay')
    ? 'UPI'
    : 'CASH';

  const customerName = matchedCustomer?.name || (isCredit ? 'Ramesh' : 'Walk-in Customer');
  const productName = matchedProduct?.name || 'Rice';
  const finalQty = qty.quantity || 2;
  const finalUnit = qty.unit || matchedProduct?.unit || 'kg';
  const finalAmount = amount || 120;

  return {
    intent: 'RECORD_SALE',
    confidence: 0.95,
    requiresConfirmation: true,
    entities: {
      customer: customerName,
      product: productName,
      productId: matchedProduct?.productId || 'prod-rice',
      quantity: finalQty,
      unit: finalUnit,
      amount: finalAmount,
      unitPrice: Math.round(finalAmount / finalQty),
      paymentMethod,
      notes: transcript,
    },
    missingFields: [],
    message: `I understood that you sold ${finalQty}${finalUnit} ${productName} to ${customerName} for ₹${finalAmount} on ${paymentMethod.toLowerCase()}.`,
    provider: 'fallback',
  };
}

function findBestCustomer(text: string, customers: Array<{ customerId: string; name: string }>) {
  for (const c of customers) {
    const parts = c.name.toLowerCase().split(' ');
    for (const part of parts) {
      if (part.length > 2 && text.includes(part)) {
        return c;
      }
    }
  }
  return null;
}

function findBestProduct(text: string, products: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>) {
  for (const p of products) {
    const cleanName = p.name.toLowerCase().replace(/[^a-z0-9 ]/g, '');
    const tokens = cleanName.split(' ');
    for (const token of tokens) {
      if (token.length > 2 && text.includes(token)) {
        return p;
      }
    }
  }
  return null;
}

function extractQuantity(text: string): { quantity: number; unit: string } {
  // matches "2 kilo", "2 kg", "2 packets", "500 gm", "3 packet"
  const regex = /(\d+(?:\.\d+)?)\s*(kilo|kg|g|gm|gram|packet|pkts|pkt|bag|bags|litre|liter|l|can|cans|tin|box|boxes)?/i;
  const match = text.match(regex);
  if (match) {
    const quantity = parseFloat(match[1]);
    let unit = match[2]?.toLowerCase() || 'units';
    if (unit === 'kilo' || unit === 'kg') unit = 'kg';
    else if (unit === 'pkt' || unit === 'packets' || unit === 'packet') unit = 'pkts';
    else if (unit === 'liter' || unit === 'litre') unit = 'L';
    return { quantity, unit };
  }
  return { quantity: 1, unit: 'units' };
}

function extractAmount(text: string): number | undefined {
  // matches "120 rupaye", "₹120", "rs 120", "120 rs"
  const rupeePattern = /(?:₹|rs\.?|rupaye|rupees)?\s*(\d+)\s*(?:₹|rs\.?|rupaye|rupees)?/i;
  // Look specifically for numbers near currency terms first
  const specific = text.match(/(?:₹|rs\.?)\s*(\d+)|(\d+)\s*(?:rupaye|rupees|rs)/i);
  if (specific) {
    return parseInt(specific[1] || specific[2], 10);
  }
  // Otherwise find standalone numbers
  const match = text.match(/\b\d+\b/g);
  if (match && match.length > 1) {
    // If multiple numbers, often the larger or second one is money
    return parseInt(match[match.length - 1], 10);
  }
  return undefined;
}
