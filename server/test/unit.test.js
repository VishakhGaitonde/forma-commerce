import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import {calculateTotals,checkQuantity,canTransition} from '../src/lib/commerce.js';
import {checkoutSchema,signupSchema,addSchema,productSchema} from '../src/lib/validation.js';
import {createApp} from '../src/app.js';
import {randomUUID} from 'node:crypto';
test('totals use integer paise and charge shipping only below threshold',()=>{
  assert.deepEqual(calculateTotals([]),{subtotal:0,shipping:0,total:0});
  assert.deepEqual(calculateTotals([{unitPrice:79900,quantity:1}]),{subtotal:79900,shipping:9900,total:89800});
  assert.deepEqual(calculateTotals([{unitPrice:75000,quantity:2}]),{subtotal:150000,shipping:0,total:150000});
  assert.equal(calculateTotals([{unitPrice:12345,quantity:3},{unitPrice:100,quantity:1}]).subtotal,37135);
});
test('stock and quantity validation rejects invalid, unavailable and excessive quantities',()=>{
  const product={name:'Mug',active:true,stock:3};
  assert.doesNotThrow(()=>checkQuantity(product,3));
  assert.throws(()=>checkQuantity(product,4),{status:409});
  assert.throws(()=>checkQuantity(product,-1),{status:400});
  assert.throws(()=>checkQuantity(product,21),{status:400});
  assert.throws(()=>checkQuantity({...product,active:false},1),{status:409});
  assert.throws(()=>checkQuantity(null,1),{status:409});
});
test('only forward, one-step order transitions allowed',()=>{
  assert.equal(canTransition('Placed','Processing'),true);
  assert.equal(canTransition('Processing','Shipped'),true);
  assert.equal(canTransition('Shipped','Delivered'),true);
  assert.equal(canTransition('Placed','Delivered'),false);
  assert.equal(canTransition('Shipped','Placed'),false);
  assert.equal(canTransition('fake','Placed'),false);
});
test('registration schema normalizes email and prevents role injection',()=>{
  assert.equal(signupSchema.parse({name:' Test User ',email:'Test@Example.com',password:'valid-password'}).email,'test@example.com');
  assert.equal(signupSchema.safeParse({name:'Test User',email:'test@example.com',password:'valid-password',role:'admin'}).success,false);
  assert.equal(signupSchema.safeParse({name:'Test User',email:'bad',password:'123'}).success,false);
});
test('checkout only accepts shipping data and idempotency key, not client-controlled prices',()=>{
  const body={shipping:{name:'Test User',email:'test@example.com',phone:'9876543210',address:'10 Example Street',city:'Bengaluru',state:'Karnataka',postalCode:'560001'},idempotencyKey:randomUUID()};
  assert.equal(checkoutSchema.safeParse(body).success,true);
  assert.equal(checkoutSchema.safeParse({...body,total:1}).success,false);
  assert.equal(checkoutSchema.safeParse({...body,shipping:{...body.shipping,postalCode:'abc'}}).success,false);
  assert.equal(addSchema.safeParse({productId:'not-id',quantity:1}).success,false);
});
test('product schema prevents decimal paise, negative stock and unsafe image schemes',()=>{
  const p={name:'Mug',description:'A ceramic coffee mug.',category:'Home',price:79900,stock:3,image:'/images/mug.webp'};
  assert.equal(productSchema.safeParse(p).success,true);
  assert.equal(productSchema.safeParse({...p,price:799.99}).success,false);
  assert.equal(productSchema.safeParse({...p,stock:-1}).success,false);
  assert.equal(productSchema.safeParse({...p,image:'javascript:alert(1)'}).success,false);
});
test('unauthenticated users cannot access protected cart, orders or admin APIs',async()=>{
  const app=createApp({serveClient:false});
  for(const path of ['/api/cart','/api/orders','/api/admin/overview','/api/admin/products','/api/admin/orders'])
    assert.equal((await request(app).get(path)).status,401,path);
  assert.equal((await request(app).post('/api/admin/products').send({})).status,401);
});
test('foreign origin writes and invalid login payloads rejected',async()=>{
  const app=createApp({serveClient:false});
  assert.equal((await request(app).post('/api/auth/signup').set('Origin','https://attacker.example').send({})).status,403);
  assert.equal((await request(app).post('/api/auth/signup').send({name:'A',email:'bad',password:'bad'})).status,400);
  assert.equal((await request(app).get('/api/unknown')).status,404);
});
