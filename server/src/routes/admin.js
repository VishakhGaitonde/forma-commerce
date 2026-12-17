import {Router} from 'express';
import {randomUUID} from 'node:crypto';
import {Product,Order,User} from '../models/index.js';
import {requireUser,requireAdmin} from '../lib/auth.js';
import {route,parse,fail} from '../lib/errors.js';
import {productSchema,statusSchema,id} from '../lib/validation.js';
import {canTransition} from '../lib/commerce.js';
const router=Router();
router.use(requireUser,requireAdmin);
router.get('/overview',route(async(req,res)=>{
  const [products,orders,customers,lowStock,summary]=await Promise.all([
    Product.countDocuments({active:true}),Order.countDocuments(),User.countDocuments({role:'customer'}),
    Product.countDocuments({active:true,stock:{$lte:5}}),
    Order.aggregate([{$group:{_id:null,total:{$sum:'$total'}}}])
  ]);
  res.json({products,orders,customers,lowStock,orderValue:summary[0]?.total||0});
}));
router.get('/products',route(async(req,res)=>res.json({products:await Product.find().sort({createdAt:-1}).limit(500).lean()})));
router.post('/products',route(async(req,res)=>{
  const product=await Product.create({sku:randomUUID(),...parse(productSchema,req.body)});
  res.status(201).json({product});
}));
router.put('/products/:id',route(async(req,res)=>{
  const product=await Product.findByIdAndUpdate(parse(id,req.params.id),{$set:parse(productSchema,req.body)},{returnDocument:'after',runValidators:true});
  if(!product) fail(404,'Product not found.');
  res.json({product});
}));
router.delete('/products/:id',route(async(req,res)=>{
  const product=await Product.findByIdAndUpdate(parse(id,req.params.id),{$set:{active:false}},{returnDocument:'after'});
  if(!product) fail(404,'Product not found.');
  res.json({product});
}));
router.get('/orders',route(async(req,res)=>res.json({orders:await Order.find().sort({createdAt:-1}).limit(200).lean()})));
router.patch('/orders/:id',route(async(req,res)=>{
  const {status}=parse(statusSchema,req.body);
  const order=await Order.findById(parse(id,req.params.id));
  if(!order) fail(404,'Order not found.');
  if(!canTransition(order.status,status)) fail(400,'Use the next order status in sequence.');
  const updated=await Order.findOneAndUpdate({_id:order._id,status:order.status},{$set:{status}},{returnDocument:'after'});
  if(!updated) fail(409,'Order status changed. Refresh and try again.');
  res.json({order:updated});
}));
export default router;
