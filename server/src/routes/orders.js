import {Router} from 'express';
import mongoose from 'mongoose';
import {randomUUID} from 'node:crypto';
import {Cart,Order,Product} from '../models/index.js';
import {requireUser} from '../lib/auth.js';
import {route,parse,fail} from '../lib/errors.js';
import {checkoutSchema,id} from '../lib/validation.js';
import {checkQuantity,calculateTotals} from '../lib/commerce.js';
const router=Router();
router.use(requireUser);
router.get('/',route(async(req,res)=>res.json({orders:await Order.find({user:req.user._id}).sort({createdAt:-1}).limit(100).lean()})));
router.get('/:id',route(async(req,res)=>{
  const order=await Order.findOne({_id:parse(id,req.params.id),user:req.user._id}).lean();
  if(!order) fail(404,'Order not found.');
  res.json({order});
}));
router.post('/',route(async(req,res)=>{
  const {shipping,idempotencyKey}=parse(checkoutSchema,req.body);
  const user=req.user._id;
  const existing=await Order.findOne({user,idempotencyKey});
  if(existing) return res.status(200).json({order:existing});
  let order;
  const session=await mongoose.startSession();
  try {
    await session.withTransaction(async()=>{
      const replay=await Order.findOne({user,idempotencyKey}).session(session);
      if(replay) {order=replay;return;}
      const cart=await Cart.findOne({user}).session(session);
      if(!cart?.items.length) fail(400,'Your cart is empty.');
      const lines=[];
      for(const item of cart.items){
        const product=await Product.findById(item.product).session(session);
        checkQuantity(product,item.quantity);
        const inventory=await Product.updateOne({_id:item.product,active:true,stock:{$gte:item.quantity}},{$inc:{stock:-item.quantity}},{session});
        if(!inventory.modifiedCount) fail(409,'Stock has changed. Please review your cart.');
        lines.push({product:product._id,name:product.name,image:product.image,unitPrice:product.price,quantity:item.quantity});
      }
      const [created]=await Order.create([{user,number:'FM-'+randomUUID().replaceAll('-','').slice(0,12).toUpperCase(),idempotencyKey,items:lines,shippingAddress:shipping,...calculateTotals(lines)}],{session});
      cart.items=[];
      await cart.save({session});
      order=created;
    });
  } catch(error) {
    if(error.code===11000) {
      order=await Order.findOne({user,idempotencyKey});
      if(!order) throw error;
    } else throw error;
  } finally {await session.endSession();}
  res.status(201).json({order});
}));
export default router;
