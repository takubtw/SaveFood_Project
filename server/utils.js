const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function validateProduct(body) {
  const { name, category, quantity, unit, expiryDate } = body || {};
  if (!name || typeof name !== "string" || !name.trim()) return "Product name is required.";
  if (name.trim().length > 100) return "Product name must be 100 characters or fewer.";
  if (quantity === undefined || !Number.isFinite(Number(quantity)) || Number(quantity) <= 0) return "Quantity must be a positive number.";
  if (!expiryDate || Number.isNaN(Date.parse(expiryDate))) return "A valid expiry date is required.";
  if (Date.parse(expiryDate) < new Date("2000-01-01").getTime()) return "Expiry date is invalid.";
  if (category && String(category).length > 40) return "Category is too long.";
  if (unit && String(unit).length > 20) return "Unit is too long.";
  return null;
}
function expiryStatus(date) {
  const days = Math.ceil((new Date(date).setHours(23,59,59) - new Date().setHours(0,0,0)) / 86400000);
  return days < 0 ? "Expired" : days <= 3 ? "Expiring Soon" : "Fresh";
}
module.exports = { emailPattern, validateProduct, expiryStatus };
