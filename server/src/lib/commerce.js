import { fail } from './errors.js';
export const FREE_SHIPPING_THRESHOLD = 150000;
export const SHIPPING_FEE = 9900;
export const MAX_QUANTITY = 20;
export const CATEGORIES = ['Tech','Home','Everyday'];
export const STATUSES = ['Placed','Processing','Shipped','Delivered'];

export function calculateTotals(lines) {
  const subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const shipping = subtotal && subtotal < FREE_SHIPPING_THRESHOLD ? SHIPPING_FEE : 0;
  return {subtotal, shipping, total:subtotal + shipping};
}
export function checkQuantity(product, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY)
    fail(400, 'Quantity must be between 1 and 20.');
  if (!product || !product.active) fail(409, 'This product is no longer available.');
  if (quantity > product.stock) fail(409, `Only ${product.stock} available for ${product.name}.`);
}
export function canTransition(from, to) {
  return STATUSES.indexOf(from) >= 0 && STATUSES.indexOf(to) === STATUSES.indexOf(from) + 1;
}
