// Affiliate cookie/storage management
const AFFILIATE_STORAGE_KEY = 'affiliate_ref';
const AFFILIATE_EXPIRY_DAYS = 30;

export function setAffiliateCode(code) {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + AFFILIATE_EXPIRY_DAYS);
  
  const data = {
    code,
    expiry: expiry.toISOString()
  };
  
  localStorage.setItem(AFFILIATE_STORAGE_KEY, JSON.stringify(data));
}

export function getAffiliateCode() {
  try {
    const stored = localStorage.getItem(AFFILIATE_STORAGE_KEY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    const expiry = new Date(data.expiry);
    
    // Check if expired
    if (new Date() > expiry) {
      localStorage.removeItem(AFFILIATE_STORAGE_KEY);
      return null;
    }
    
    return data.code;
  } catch (error) {
    console.error('Failed to get affiliate code:', error);
    return null;
  }
}

export function clearAffiliateCode() {
  localStorage.removeItem(AFFILIATE_STORAGE_KEY);
}

export function trackAffiliateClick(code, apiUrl) {
  // Get visitor IP (simplified - in production use a proper service)
  const visitorIp = 'client-' + Math.random().toString(36).substring(7);
  
  return fetch(`${apiUrl}/api/affiliate/track-click`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      affiliate_code: code,
      visitor_ip: visitorIp
    })
  });
}
