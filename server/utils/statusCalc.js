/**
 * Dynamically calculates the status of a brand based on token expiry dates
 * and manual override.
 * 
 * Rules:
 * 1. If manual status is 'Inactive', status remains 'Inactive'.
 * 2. If both expiry dates are missing, status is 'Expired' (no active tokens).
 * 3. If either token is expired, status is 'Expired'.
 * 4. If either token is expiring within 7 days, status is 'Expiring Soon'.
 * 5. Otherwise, status is 'Healthy'.
 * 
 * @param {Object} brand - The brand object containing expiry dates and status
 * @returns {String} Calculated status ('Healthy' | 'Expiring Soon' | 'Expired' | 'Inactive')
 */
const calculateStatus = (brand) => {
  if (brand.status === 'Inactive') {
    return 'Inactive';
  }

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return null;
    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const diffTime = expiry.getTime() - now.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Expired';
    if (diffDays <= 7) return 'Expiring Soon';
    return 'Healthy';
  };

  const primaryStatus = getExpiryStatus(brand.primaryExpiry);
  const secondaryStatus = getExpiryStatus(brand.secondaryExpiry);

  // If no expiries are set
  if (!primaryStatus && !secondaryStatus) {
    return 'Expired';
  }

  // Determine overall worst status
  const statuses = [primaryStatus, secondaryStatus].filter(Boolean);

  if (statuses.includes('Expired')) {
    return 'Expired';
  }

  if (statuses.includes('Expiring Soon')) {
    return 'Expiring Soon';
  }

  return 'Healthy';
};

module.exports = { calculateStatus };
