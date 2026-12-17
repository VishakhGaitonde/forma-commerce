import {Router} from 'express';
import bcrypt from 'bcryptjs';
import {rateLimit} from 'express-rate-limit';
import {User} from '../models/index.js';
import {signupSchema,signinSchema} from '../lib/validation.js';
import {fail,parse,route} from '../lib/errors.js';
import {setSession,clearSession,publicUser,requireUser} from '../lib/auth.js';
const router=Router();
const limiter=rateLimit({windowMs:15*60*1000,limit:20,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Too many sign-in attempts. Please try again later.'}});
router.post('/signup',limiter,route(async(req,res)=>{
  const {name,email,password}=parse(signupSchema,req.body);
  if(await User.exists({email})) fail(409,'An account with this email already exists.');
  const user=await User.create({name,email,passwordHash:await bcrypt.hash(password,12)});
  setSession(res,user);
  res.status(201).json({user:publicUser(user)});
}));
router.post('/signin',limiter,route(async(req,res)=>{
  const {email,password}=parse(signinSchema,req.body);
  const user=await User.findOne({email}).select('+passwordHash');
  if(!user || !await bcrypt.compare(password,user.passwordHash)) fail(401,'Incorrect email or password.');
  setSession(res,user);
  res.json({user:publicUser(user)});
}));
router.get('/me',requireUser,(req,res)=>res.json({user:publicUser(req.user)}));
router.post('/signout',(req,res)=>{clearSession(res);res.json({ok:true});});
export default router;
