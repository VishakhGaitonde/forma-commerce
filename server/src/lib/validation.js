import { z } from 'zod';
import { CATEGORIES, MAX_QUANTITY, STATUSES } from './commerce.js';
export const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product or order identifier.');
const email = z.string().trim().email('Enter a valid email address.').max(254).transform(v => v.toLowerCase());
export const password = z.string().min(8,'Use at least 8 characters.').max(72).refine(v=>Buffer.byteLength(v,'utf8')<=72,'Password is too long.');
export const signupSchema = z.object({name:z.string().trim().min(2,'Enter your name.').max(80),email,password}).strict();
export const signinSchema = z.object({email,password:z.string().min(1).max(72).refine(v=>Buffer.byteLength(v,'utf8')<=72)}).strict();
export const quantitySchema = z.object({quantity:z.number().int().min(0).max(MAX_QUANTITY)}).strict();
export const addSchema = z.object({productId:id,quantity:z.number().int().min(1).max(MAX_QUANTITY)}).strict();
export const shippingSchema = z.object({
  name:z.string().trim().min(2,'Enter your full name.').max(80),
  email,
  phone:z.string().trim().regex(/^\+?[0-9 ()-]{10,18}$/,'Enter a valid phone number.'),
  address:z.string().trim().min(5,'Enter your street address.').max(200),
  city:z.string().trim().min(2,'Enter your city.').max(80),
  state:z.string().trim().min(2,'Enter your state.').max(80),
  postalCode:z.string().trim().regex(/^[1-9][0-9]{5}$/,'Enter a valid 6-digit Indian PIN code.'),
}).strict();
export const checkoutSchema = z.object({shipping:shippingSchema,idempotencyKey:z.string().uuid()}).strict();
export const productSchema = z.object({
  name:z.string().trim().min(2).max(100),
  description:z.string().trim().min(10).max(2000),
  category:z.enum(CATEGORIES),
  price:z.number().int().min(100).max(100000000),
  stock:z.number().int().min(0).max(100000),
  image:z.string().max(500).refine(v=>/^\/images\/[a-z0-9_-]+\.(webp|jpg|jpeg|png)$/i.test(v)||/^https:\/\/[^\s]+$/i.test(v),'Use an existing /images/ path or HTTPS image URL.'),
  active:z.boolean().default(true),
  featured:z.boolean().default(false)
}).strict();
export const statusSchema = z.object({status:z.enum(STATUSES)}).strict();
