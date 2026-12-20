/**
 * Format currency amount in Indian Rupees
 * @param amount - The amount to format
 * @param includeSymbol - Whether to include ₹ symbol (default: true)
 */
export const formatINR = (amount: number, includeSymbol = true): string => {
  const formatted = amount.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  });
  return includeSymbol ? `₹${formatted}` : formatted;
};

/**
 * Extract numeric amount from price range string
 * @param priceRange - String like "₹500-1000" or "Quote on request"
 */
export const extractPriceRange = (priceRange: string): { min: number | null; max: number | null } => {
  const matches = priceRange.match(/₹?(\d+(?:,\d+)*)-?(\d+(?:,\d+)*)?/);
  const first = matches?.[1];
  if (!matches || !first) return { min: null, max: null };
  
  const min = parseInt(first.replace(/,/g, ''));
  const max = matches[2] ? parseInt(matches[2].replace(/,/g, '')) : null;
  
  return { min, max };
};

/**
 * Check if price range is a quote request
 */
export const isQuoteOnRequest = (priceRange: string): boolean => {
  return priceRange.toLowerCase().includes('quote');
};
