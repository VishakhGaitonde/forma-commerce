import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {Product,User} from './models/index.js';
import {signupSchema} from './lib/validation.js';
const catalog=[
 {sku:'FM-001',name:'Studio Headphones',category:'Tech',price:499900,stock:24,image:'/images/headphones.webp',featured:true,description:'A considered listening experience. Soft-touch charcoal finish, cushioned ear cups and a clean, understated silhouette for work, travel and downtime.'},
 {sku:'FM-002',name:'Daily Flask',category:'Everyday',price:129900,stock:35,image:'/images/flask.webp',featured:true,description:'A durable stainless steel flask with a calm sage finish. The insulated double wall keeps your favourite drink at a comfortable temperature throughout the day.'},
 {sku:'FM-003',name:'Arc Ceramic Mug',category:'Home',price:79900,stock:42,image:'/images/mug.webp',featured:true,description:'An everyday ritual, elevated. A smooth matte glaze and sculptural handle make this generously sized ceramic mug a quiet statement.'},
 {sku:'FM-004',name:'Transit Backpack',category:'Everyday',price:299900,stock:18,image:'/images/backpack.webp',featured:true,description:'Thoughtful organisation meets a timeless forest-green canvas finish. A practical companion for office commutes and weekend trips.'},
 {sku:'FM-005',name:'Halo Table Lamp',category:'Home',price:349900,stock:12,image:'/images/lamp.webp',featured:false,description:'A softly curved silhouette with a warm, diffused glow. Bring a sense of calm to your desk, bedside or favourite reading corner.'},
 {sku:'FM-006',name:'Pocket Speaker',category:'Tech',price:249900,stock:20,image:'/images/speaker.webp',featured:false,description:'Compact sound, minimalist form. A tactile dark enclosure and portable design make listening easy, wherever the day takes you.'}
];
try {
 if(!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
 const credentials=signupSchema.parse({name:process.env.ADMIN_NAME||'Store Administrator',email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD});
 if(credentials.password.length<12 || credentials.password==='replace_with_a_strong_password') throw new Error('Use an admin password with at least 12 characters.');
 await mongoose.connect(process.env.MONGODB_URI);
 await Promise.all([Product.init(),User.init()]);
 const existing=await User.findOne({email:credentials.email});
 if(existing && existing.role!=='admin') throw new Error('Admin email is already registered as a customer; choose another email.');
 if(!existing) await User.create({name:credentials.name,email:credentials.email,passwordHash:await bcrypt.hash(credentials.password,12),role:'admin'});
 for(const p of catalog) await Product.updateOne({sku:p.sku},{$setOnInsert:{...p,active:true}},{upsert:true});
 console.log('Catalog and administrator are ready. Existing records were not overwritten.');
} catch(err){console.error('Seed failed:',err.message);process.exitCode=1;}
finally {await mongoose.disconnect();}
