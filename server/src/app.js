import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import {rateLimit} from 'express-rate-limit';
import mongoose from 'mongoose';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import auth from './routes/auth.js';
import products from './routes/products.js';
import cart from './routes/cart.js';
import orders from './routes/orders.js';
import admin from './routes/admin.js';
import {errorHandler} from './lib/errors.js';

export function createApp({serveClient=true}={}) {
  const app=express();
  if(process.env.NODE_ENV==='production') app.set('trust proxy',1);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy:{directives:{
      defaultSrc:["'self'"],imgSrc:["'self'",'https:','data:'],scriptSrc:["'self'"],
      styleSrc:["'self'","'unsafe-inline'"],fontSrc:["'self'",'data:'],connectSrc:["'self'"],
      upgradeInsecureRequests:process.env.NODE_ENV==='production'?[]:null
    }},crossOriginResourcePolicy:{policy:'same-origin'}
  }));
  app.use('/api',rateLimit({windowMs:60*1000,limit:240,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many requests. Try again shortly.'}}));
  app.use('/api',(req,res,next)=>{
    res.set('Cache-Control','no-store');
    const allowed=[...(process.env.APP_ORIGIN||'http://localhost:5173,http://localhost:5000').split(','),process.env.RENDER_EXTERNAL_URL].filter(Boolean).map(v=>v.trim().replace(/\/$/,''));
    if(!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin') && !allowed.includes(req.get('origin')))
      return res.status(403).json({message:'Request origin is not allowed.'});
    next();
  });
  app.use(express.json({limit:'50kb'}));
  app.use(cookieParser());
  app.get('/api/health',(req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({status:mongoose.connection.readyState===1?'ok':'unavailable'}));
  app.use('/api/auth',auth);
  app.use('/api/products',products);
  app.use('/api/cart',cart);
  app.use('/api/orders',orders);
  app.use('/api/admin',admin);
  app.use('/api',(req,res)=>res.status(404).json({message:'API endpoint not found.'}));
  const dist=fileURLToPath(new URL('../../client/dist/',import.meta.url));
  if(serveClient && existsSync(join(dist,'index.html'))) {
    app.use(express.static(dist,{index:false,maxAge:0}));
    app.get('*',(req,res)=>res.sendFile(join(dist,'index.html')));
  }
  app.use(errorHandler);
  return app;
}
