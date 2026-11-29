import { AIInterpretationResult } from './intentSchema.js';

// Dictionary mapping common Kirana terms and Hindi/Hinglish keywords to canonical products & categories
const PRODUCT_SYNONYMS: Array<{ keywords: string[]; canonicalName: string; defaultUnit: string }> = [
  { keywords: ['rice', 'chawal', 'sona masoori', 'sonamsoori'], canonicalName: 'Rice (Sona Masoori)', defaultUnit: 'kg' },
  { keywords: ['milk', 'doodh', 'dudh', 'amul doodh', 'amul taaza', 'taaza', 'amul milk'], canonicalName: 'Milk (Amul Taaza 500ml)', defaultUnit: 'pkts' },
  { keywords: ['sugar', 'chini', 'cheeni', 'shakkar', 'madhur'], canonicalName: 'Sugar (Madhur Pure)', defaultUnit: 'kg' },
  { keywords: ['oil', 'tel', 'fortune tel', 'cooking oil', 'mustard oil', 'sarson'], canonicalName: 'Cooking Oil (Fortune)', defaultUnit: 'L' },
  { keywords: ['salt', 'namak', 'tata salt'], canonicalName: 'Tata Salt (1kg)', defaultUnit: 'pkts' },
  { keywords: ['dal', 'daal', 'toor dal', 'arhar dal', 'tuvar dal'], canonicalName: 'Toor Dal (Premium)', defaultUnit: 'kg' },
  { keywords: ['atta', 'aata', 'gehu', 'gehun', 'flour', 'aashirvaad'], canonicalName: 'Aashirvaad Atta (5kg)', defaultUnit: 'bags' },
  { keywords: ['tea', 'chai', 'chai patti', 'patti', 'red label'], canonicalName: 'Red Label Tea (1kg)', defaultUnit: 'pkts' },
  { keywords: ['masala', 'garam masala', 'mdh', 'mirchi', 'haldi', 'dhaniya'], canonicalName: 'MDH Garam Masala (100g)', defaultUnit: 'boxes' },
  { keywords: ['biscuit', 'biscuits', 'parle-g', 'parle g', 'parleg', 'gold biscuit'], canonicalName: 'Parle-G Gold Biscuit', defaultUnit: 'pkts' },
  { keywords: ['soap', 'sabun', 'lux', 'lux soap', 'lifebuoy', 'dettol soap'], canonicalName: 'Lux Soap (Pack of 3)', defaultUnit: 'pkts' },
  { keywords: ['maggi', 'maggie', 'noodles', 'maggi noodles'], canonicalName: 'Maggi 2-Min Noodles (70g)', defaultUnit: 'pkts' },
  { keywords: ['butter', 'makhan', 'amul butter'], canonicalName: 'Amul Butter (100g)', defaultUnit: 'pkts' },
  { keywords: ['surf', 'surf excel', 'detergent', 'surf powder', 'washing powder'], canonicalName: 'Surf Excel Easy Wash (1kg)', defaultUnit: 'pkts' },
  { keywords: ['colgate', 'toothpaste', 'paste', 'dant kanti'], canonicalName: 'Colgate Strong Teeth (200g)', defaultUnit: 'tubes' },
  { keywords: ['besan', 'gram flour', 'chana flour'], canonicalName: 'Fortune Besan (500g)', defaultUnit: 'pkts' },
];

export function parseWithLocalRules(
  transcript: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
  customers: Array<{ customerId: string; name: string }>
): AIInterpretationResult {
  const text = transcript.toLowerCase().trim();

  // 1. Detect Intent
  // Repayment / Jama
  const isRepayment =
    text.includes('jama') ||
    text.includes('wapas diye') ||
    text.includes('wapas diya') ||
    text.includes('chukaye') ||
    text.includes('chukaya') ||
    text.includes('paid back') ||
    text.includes('settled') ||
    text.includes('repayment') ||
    (text.includes('udhaar') && (text.includes('diye') || text.includes('diya')) && (text.includes('jama') || text.includes('wapas')));

  if (isRepayment) {
    const customer = extractCustomer(text, customers) || 'Customer';
    const amount = extractAmount(text);
    const paymentMethod: 'CASH' | 'UPI' | 'CREDIT' = text.includes('upi') || text.includes('gpay') || text.includes('phonepe')
      ? 'UPI'
      : 'CASH';

    return {
      intent: 'RECORD_PAYMENT',
      confidence: 0.95,
      requiresConfirmation: true,
      entities: {
        customer,
        amount: amount || 0,
        paymentMethod,
        notes: transcript,
      },
      missingFields: amount ? [] : ['amount'],
      message: `Recorded payment of ₹${amount || 0} from ${customer} via ${paymentMethod.toLowerCase()}.`,
      provider: 'fallback',
    };
  }

  // Expense
  const isExpense =
    text.includes('kharch') ||
    text.includes('kharcha') ||
    text.includes('chai') ||
    text.includes('bijli') ||
    text.includes('kiraya') ||
    text.includes('auto') ||
    text.includes('bhada') ||
    text.includes('expense') ||
    text.includes('breakfast') ||
    text.includes('safai') ||
    text.includes('cleaning') ||
    text.includes('repair') ||
    text.includes('diesel') ||
    text.includes('petrol');

  if (isExpense) {
    const amount = extractAmount(text);
    let category = 'Store Expense';
    if (text.includes('chai') || text.includes('tea') || text.includes('breakfast')) {
      category = 'Refreshments';
    } else if (text.includes('bijli') || text.includes('electricity') || text.includes('bill')) {
      category = 'Utilities';
    } else if (text.includes('kiraya') || text.includes('rent')) {
      category = 'Rent';
    } else if (text.includes('auto') || text.includes('transport') || text.includes('bhada')) {
      category = 'Logistics';
    } else if (text.includes('safai') || text.includes('cleaning') || text.includes('repair')) {
      category = 'Maintenance';
    }

    const paymentMethod: 'CASH' | 'UPI' | 'CREDIT' = text.includes('upi') || text.includes('gpay') || text.includes('phonepe')
      ? 'UPI'
      : 'CASH';

    return {
      intent: 'RECORD_EXPENSE',
      confidence: 0.92,
      requiresConfirmation: true,
      entities: {
        amount: amount || 0,
        expenseCategory: category,
        paymentMethod,
        notes: transcript,
      },
      missingFields: amount ? [] : ['amount'],
      message: `Shop expense: ₹${amount || 0} for ${category}.`,
      provider: 'fallback',
    };
  }

  // Inventory / Stock
  const isRestock =
    text.includes('restock') ||
    text.includes('stock') ||
    text.includes('inward') ||
    (text.includes('aaya') && !text.includes('ko aaya'));

  if (isRestock) {
    const matched = resolveProduct(text, catalogProducts);
    const qty = extractQuantity(text);
    const supplier = extractSupplier(text);
    const amount = extractAmount(text);
    const productName = matched?.product?.name || matched?.extractedName || 'Item';

    return {
      intent: 'ADD_INVENTORY',
      confidence: 0.92,
      requiresConfirmation: true,
      entities: {
        product: productName,
        productId: matched?.product?.productId,
        quantity: qty.quantity || 1,
        unit: qty.unit || matched?.product?.unit || 'units',
        amount,
        supplier,
        notes: transcript,
      },
      missingFields: matched ? [] : ['product'],
      message: `Add inventory: ${qty.quantity || 1} ${qty.unit || matched?.product?.unit || 'units'} of ${productName}${supplier ? ' from ' + supplier : ''}.`,
      provider: 'fallback',
    };
  }

  // 4. Default Kirana Transaction: RECORD_SALE (Credit, Cash, or UPI)
  const isCredit =
    text.includes('udhaar') ||
    text.includes('credit') ||
    text.includes('baaki') ||
    text.includes('likh do') ||
    text.includes('likho') ||
    text.includes('khata');

  const paymentMethod: 'CREDIT' | 'UPI' | 'CASH' = isCredit
    ? 'CREDIT'
    : text.includes('upi') || text.includes('phonepe') || text.includes('gpay') || text.includes('paytm') || text.includes('online')
    ? 'UPI'
    : 'CASH';

  // Extract customer dynamically: prioritize matching existing customers, then extract natural speech name
  const extractedCust = extractCustomer(text, customers);
  const customerName = extractedCust || (isCredit ? 'Customer (Credit)' : 'Walk-in Customer');

  // Extract product dynamically: check catalog, synonym dictionary, or phrase
  const resolved = resolveProduct(text, catalogProducts);
  const productName = resolved?.product?.name || resolved?.extractedName || 'Kirana items';
  const productId = resolved?.product?.productId || (resolved?.product ? undefined : 'sku-custom');

  // Extract quantity & unit
  const qty = extractQuantity(text);
  const finalQty = qty.quantity || 1;
  const finalUnit = qty.unit || resolved?.product?.unit || 'units';

  // Extract amount
  let amount = extractAmount(text);
  if (!amount && resolved?.product && finalQty) {
    amount = resolved.product.sellingPrice * finalQty;
  }
  const finalAmount = amount || (resolved?.product ? resolved.product.sellingPrice * finalQty : 0);
  const unitPrice = finalQty > 0 ? Math.round(finalAmount / finalQty) : finalAmount;

  return {
    intent: 'RECORD_SALE',
    confidence: 0.95,
    requiresConfirmation: true,
    entities: {
      customer: customerName,
      product: productName,
      productId,
      quantity: finalQty,
      unit: finalUnit,
      amount: finalAmount,
      unitPrice,
      paymentMethod,
      notes: transcript,
    },
    missingFields: finalAmount > 0 ? [] : ['amount'],
    message: `I understood that you sold ${finalQty}${finalUnit} ${productName} to ${customerName} for ₹${finalAmount} on ${paymentMethod.toLowerCase()}.`,
    provider: 'fallback',
  };
}

/**
 * Dynamically extract customer name from text
 */
function extractCustomer(text: string, customers: Array<{ customerId: string; name: string }>): string | null {
  // 1. Check known customers first
  for (const c of customers) {
    const cLower = c.name.toLowerCase();
    const parts = cLower.split(' ');
    // Match full name
    if (text.includes(cLower)) {
      return c.name;
    }
    // Match first name if length > 2
    for (const part of parts) {
      if (part.length > 2 && new RegExp(`\\b${part}\\b`, 'i').test(text)) {
        return c.name;
      }
    }
  }

  // 2. Hindi/Hinglish speech patterns: "<Name> ko ...", "<Name> ne ...", "<Name> se ..."
  const vernacularMatch = text.match(/\b([a-zA-Z\u0900-\u097F]+)\s+(?:ko|ne|se)\b/i);
  if (vernacularMatch) {
    const candidate = vernacularMatch[1].trim();
    if (!isStopWord(candidate)) {
      return capitalize(candidate);
    }
  }

  // 3. English speech patterns: "to <Name>", "from <Name>"
  const englishMatch = text.match(/\b(?:to|from|for|by)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)\b/i);
  if (englishMatch) {
    const candidate = englishMatch[1].trim();
    if (!isStopWord(candidate)) {
      return capitalize(candidate);
    }
  }

  return null;
}

/**
 * Dynamically resolve product: checks catalog, synonyms, and phrase extraction
 */
function resolveProduct(
  text: string,
  catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>
): { product?: typeof catalogProducts[0]; extractedName?: string } | null {
  // 1. Direct catalog token match
  for (const p of catalogProducts) {
    const cleanName = p.name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
    const tokens = cleanName.split(/\s+/).filter(t => t.length > 2 && !['pack', 'pure', 'easy', 'wash', 'pure', 'strong', 'teeth'].includes(t));
    for (const token of tokens) {
      if (new RegExp(`\\b${token}\\b`, 'i').test(text)) {
        return { product: p };
      }
    }
  }

  // 2. Known Kirana Synonyms & Vernacular dictionary
  for (const syn of PRODUCT_SYNONYMS) {
    for (const kw of syn.keywords) {
      if (new RegExp(`\\b${kw}\\b`, 'i').test(text)) {
        // Find matching product in catalog if available
        const matchedCatalog = catalogProducts.find(p => p.name.toLowerCase().includes(syn.canonicalName.toLowerCase().split(' ')[0]));
        if (matchedCatalog) {
          return { product: matchedCatalog };
        }
        return { extractedName: syn.canonicalName };
      }
    }
  }

  // 3. Dynamic phrase extraction for custom/new items
  const cleanTokens = text
    .replace(/\b(?:udhaar|credit|baaki|likh do|likho|khata|cash|upi|gpay|phonepe|paytm|online|diya|diye|liya|becha|sale|rupaye|rupees|rs|rupya|\/-)\b/gi, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:kilo|kg|g|gm|packet|pkts|pkt|bag|bags|litre|liter|l|boxes|box|bottle|bottles|pcs|piece|tube)?\b/gi, ' ')
    .replace(/\b[a-zA-Z\u0900-\u097F]+\s+(?:ko|ne|se)\b/gi, ' ')
    .trim()
    .split(/\s+/)
    .filter(t => !isStopWord(t) && t.length > 1);

  if (cleanTokens.length > 0) {
    return { extractedName: capitalize(cleanTokens.join(' ')) };
  }

  return null;
}

/**
 * Dynamically extract quantity and unit
 */
function extractQuantity(text: string): { quantity: number; unit: string } {
  // Check special words: half / adha / derh / dhai
  if (text.includes('adha kilo') || text.includes('adha kg') || text.includes('half kg')) {
    return { quantity: 0.5, unit: 'kg' };
  }
  if (text.includes('adha liter') || text.includes('adha litre') || text.includes('half liter')) {
    return { quantity: 0.5, unit: 'L' };
  }

  // Number with unit: e.g. "2 kilo", "5 packet", "10 kg", "2.5 L", "1 tube", "3 boxes"
  const regex = /(\d+(?:\.\d+)?)\s*(kilo|kg|kgs|g|gm|gms|gram|grams|packet|packets|pkt|pkts|pouch|pouches|bag|bags|bori|litre|liter|litres|liters|l|can|cans|tin|tins|box|boxes|bottle|bottles|piece|pieces|pcs|pc|tube|tubes|unit|units)?/i;
  const match = text.match(regex);
  if (match) {
    const quantity = parseFloat(match[1]);
    const rawUnit = (match[2] || '').toLowerCase();
    let unit = 'units';

    if (['kilo', 'kg', 'kgs'].includes(rawUnit)) unit = 'kg';
    else if (['g', 'gm', 'gms', 'gram', 'grams'].includes(rawUnit)) unit = 'g';
    else if (['packet', 'packets', 'pkt', 'pkts', 'pouch', 'pouches'].includes(rawUnit)) unit = 'pkts';
    else if (['bag', 'bags', 'bori'].includes(rawUnit)) unit = 'bags';
    else if (['litre', 'liter', 'litres', 'liters', 'l'].includes(rawUnit)) unit = 'L';
    else if (['box', 'boxes', 'tin', 'tins', 'can', 'cans'].includes(rawUnit)) unit = 'boxes';
    else if (['piece', 'pieces', 'pcs', 'pc'].includes(rawUnit)) unit = 'pcs';
    else if (['tube', 'tubes'].includes(rawUnit)) unit = 'tubes';
    else if (rawUnit) unit = rawUnit;

    return { quantity, unit };
  }

  return { quantity: 1, unit: 'units' };
}

/**
 * Dynamically extract amount
 */
function extractAmount(text: string): number | undefined {
  // 1. Matches "₹120", "rs 120", "rs. 120", "inr 120"
  const prefixMatch = text.match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)/i);
  if (prefixMatch) {
    return parseFloat(prefixMatch[1]);
  }

  // 2. Matches "120 rupaye", "120 rupees", "120 rs", "120/-", "120 rupya"
  const suffixMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:rupaye|rupees|rupya|rs|\/-)/i);
  if (suffixMatch) {
    return parseFloat(suffixMatch[1]);
  }

  // 3. Amount near payment terms: "120 cash", "120 credit", "120 udhaar", "120 jama"
  const contextMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:ka|ke)?\s*(?:cash|udhaar|credit|jama|upi)/i);
  if (contextMatch) {
    return parseFloat(contextMatch[1]);
  }

  // 4. Standalone numbers: exclude numbers that are quantities
  const qtyMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kilo|kg|g|gm|packet|pkts|pkt|bag|bags|litre|liter|l|box|boxes|bottle|bottles|pcs|piece|tube)/i);
  const qtyNumber = qtyMatch ? parseFloat(qtyMatch[1]) : null;

  const allNumbers = text.match(/\b\d+(?:\.\d+)?\b/g);
  if (allNumbers && allNumbers.length > 0) {
    const candidates = allNumbers.map(n => parseFloat(n)).filter(n => n !== qtyNumber);
    if (candidates.length > 0) {
      // Amount is typically the last or largest candidate number
      return candidates[candidates.length - 1];
    }
  }

  return undefined;
}

/**
 * Extract supplier (for inventory restock)
 */
function extractSupplier(text: string): string | undefined {
  const match = text.match(/\b(?:from|se)\s+([A-Za-z0-9\s&]+?)(?:\s+(?:purchase|aaya|liya|bill|restock)|$)/i);
  if (match) {
    const s = match[1].trim();
    if (!isStopWord(s)) {
      return capitalize(s);
    }
  }
  return undefined;
}

function isStopWord(word: string): boolean {
  const lower = word.toLowerCase();
  const stopWords = [
    'dukan', 'shop', 'cash', 'udhaar', 'credit', 'subah', 'shaam', 'aaj', 'kal',
    'ek', 'do', 'teen', 'char', 'paanch', 'kisi', 'unko', 'inko', 'customer',
    'restock', 'inward', 'stock', 'jama', 'rupaye', 'rupees', 'rs', 'diya', 'diye',
    'le', 'gaya', 'liya', 'becha', 'sale', 'online', 'store', 'bhai'
  ];
  return stopWords.includes(lower) || lower.length < 2;
}

function capitalize(str: string): string {
  return str
    .split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
