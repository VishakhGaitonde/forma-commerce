import {Router} from 'express';
import {Product} from '../models/index.js';
import {route,parse,fail} from '../lib/errors.js';
import {id} from '../lib/validation.js';
const router=Router();
router.get('/',route(async(req,res)=>{
  const products=await Product.find({active:true}).sort({featured:-1,createdAt:-1,_id:1}).limit(250).lean();
  res.json({products});
}));
router.get('/:id',route(async(req,res)=>{
  const product=await Product.findOne({_id:parse(id,req.params.id),active:true}).lean();
  if(!product) fail(404,'Product not found.');
  res.json({product});
}));
export default router;
