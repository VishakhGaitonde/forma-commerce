import {Router} from 'express';
import {Cart,Product} from '../models/index.js';
import {requireUser} from '../lib/auth.js';
import {parse,route,fail} from '../lib/errors.js';
import {addSchema,quantitySchema,id} from '../lib/validation.js';
import {calculateTotals,checkQuantity} from '../lib/commerce.js';
const router=Router();
router.use(requireUser);
export async function readCart(userId) {
  const cart=await Cart.findOne({user:userId}).populate('items.product').lean();
  const items=(cart?.items || []).map(item=>{
    const p=item.product;
    return {product:p,quantity:item.quantity,available:Boolean(p?.active && p.stock>=item.quantity),lineTotal:(p?.price||0)*item.quantity};
  });
  return {items,...calculateTotals(items.map(item=>({unitPrice:item.product?.price||0,quantity:item.quantity}))),
    count:items.reduce((sum,i)=>sum+i.quantity,0)};
}
async function getCart(user) {
  try {return await Cart.findOneAndUpdate({user},{$setOnInsert:{items:[]}},{upsert:true,returnDocument:'after',setDefaultsOnInsert:true});}
  catch(e) {if(e.code===11000) return Cart.findOne({user});throw e;}
}
router.get('/',route(async(req,res)=>res.json(await readCart(req.user._id))));
router.post('/items',route(async(req,res)=>{
  const {productId,quantity}=parse(addSchema,req.body);
  const cart=await getCart(req.user._id);
  const existing=cart.items.find(i=>String(i.product)===productId);
  const next=(existing?.quantity||0)+quantity;
  checkQuantity(await Product.findById(productId),next);
  if(existing) existing.quantity=next;
  else {if(cart.items.length>=50) fail(400,'Your cart can contain up to 50 different products.');cart.items.push({product:productId,quantity});}
  await cart.save();
  res.status(201).json(await readCart(req.user._id));
}));
router.patch('/items/:id',route(async(req,res)=>{
  const productId=parse(id,req.params.id);
  const {quantity}=parse(quantitySchema,req.body);
  const cart=await getCart(req.user._id);
  const item=cart.items.find(i=>String(i.product)===productId);
  if(!item) fail(404,'Item not found in your cart.');
  if(quantity===0) cart.items=cart.items.filter(i=>String(i.product)!==productId);
  else {checkQuantity(await Product.findById(productId),quantity);item.quantity=quantity;}
  await cart.save();
  res.json(await readCart(req.user._id));
}));
router.delete('/items/:id',route(async(req,res)=>{
  const productId=parse(id,req.params.id);
  const cart=await getCart(req.user._id);
  cart.items=cart.items.filter(i=>String(i.product)!==productId);
  await cart.save();
  res.json(await readCart(req.user._id));
}));
export default router;
