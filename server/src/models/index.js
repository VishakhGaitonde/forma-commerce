import mongoose from 'mongoose';
import { CATEGORIES, MAX_QUANTITY, STATUSES } from '../lib/commerce.js';
const {Schema} = mongoose;
const userSchema = new Schema({
  name:{type:String,required:true,trim:true,maxlength:80},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  passwordHash:{type:String,required:true,select:false},
  role:{type:String,enum:['customer','admin'],default:'customer'}
},{timestamps:true});
const productSchema = new Schema({
  sku:{type:String,unique:true,required:true},
  name:{type:String,required:true,trim:true},
  description:{type:String,required:true},
  category:{type:String,enum:CATEGORIES,required:true,index:true},
  price:{type:Number,required:true,min:100,validate:Number.isInteger},
  stock:{type:Number,required:true,min:0,validate:Number.isInteger},
  image:{type:String,required:true},
  active:{type:Boolean,default:true,index:true},
  featured:{type:Boolean,default:false}
},{timestamps:true});
const itemSchema = new Schema({
  product:{type:Schema.Types.ObjectId,ref:'Product',required:true},
  quantity:{type:Number,required:true,min:1,max:MAX_QUANTITY,validate:Number.isInteger}
},{_id:false});
const cartSchema = new Schema({
  user:{type:Schema.Types.ObjectId,ref:'User',required:true,unique:true},
  items:[itemSchema]
},{timestamps:true,optimisticConcurrency:true});
const shippingSchema=new Schema({name:String,email:String,phone:String,address:String,city:String,state:String,postalCode:String},{_id:false});
const lineSchema=new Schema({
  product:{type:Schema.Types.ObjectId,ref:'Product',required:true},
  name:String,image:String,unitPrice:Number,quantity:Number
},{_id:false});
const orderSchema=new Schema({
  user:{type:Schema.Types.ObjectId,ref:'User',required:true,index:true},
  number:{type:String,required:true,unique:true},
  idempotencyKey:{type:String,required:true},
  items:[lineSchema],
  shippingAddress:{type:shippingSchema,required:true},
  subtotal:{type:Number,required:true},
  shipping:{type:Number,required:true},
  total:{type:Number,required:true},
  status:{type:String,enum:STATUSES,default:'Placed'}
},{timestamps:true});
orderSchema.index({user:1,idempotencyKey:1},{unique:true});
orderSchema.index({createdAt:-1});
export const User=mongoose.model('User',userSchema);
export const Product=mongoose.model('Product',productSchema);
export const Cart=mongoose.model('Cart',cartSchema);
export const Order=mongoose.model('Order',orderSchema);
