/**
 * Simple placeholder replacement engine.
 * Replaces {{placeholder}} tags with actual values.
 * 
 * @param {String} text - Template content containing placeholders
 * @param {Object} variables - Key-value map of replacement values
 * @returns {String} Compiled text
 */
const compileTemplate = (text, variables) => {
  if (!text) return '';
  let result = text;
  
  // Replace each key in variables
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, 'g');
    result = result.replace(regex, value === null || value === undefined ? '' : String(value));
  }
  
  return result;
};

/**
 * Builds the variables context for a given brand and request context
 * 
 * @param {Object} brand - Brand database document
 * @param {Object} config - Active configuration database document
 * @param {String} username - Performing user's username
 * @returns {Object} Context variables map
 */
const getTemplateContext = (brand, config, username) => {
  const now = new Date();
  const currentDate = now.toISOString().split('T')[0];
  
  // Format expiry dates
  const formatExpiry = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toISOString().split('T')[0];
  };

  const pExp = formatExpiry(brand.primaryExpiry);
  const sExp = formatExpiry(brand.secondaryExpiry);
  let currentExpiry = `Primary: ${pExp} | Secondary: ${sExp}`;
  
  // If one of the tokens is expiring/expired, highlight it
  if (brand.primaryExpiry && !brand.secondaryExpiry) {
    currentExpiry = pExp;
  } else if (!brand.primaryExpiry && brand.secondaryExpiry) {
    currentExpiry = sExp;
  }

  return {
    brandName: brand.name,
    rmlUsername: brand.rmlUsername,
    currentDate: currentDate,
    currentExpiry: currentExpiry,
    requestedBy: username || 'System Operations',
    company: config.companyName || 'BusinessOnBot',
    supportEmail: config.checkingEmail || 'paavendan@businessonbot.com',
    defaultSignature: config.defaultSignature || '',
    subjectPrefix: config.subjectPrefix || '[TOKEN-RENEWAL]',
    requestPrefix: config.requestPrefix || 'RML-REQ-'
  };
};

module.exports = {
  compileTemplate,
  getTemplateContext
};
