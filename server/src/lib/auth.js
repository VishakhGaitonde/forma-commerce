import jwt from 'jsonwebtoken';
import {User} from '../models/index.js';
import {fail,route} from './errors.js';
const COOKIE='forma_session';
export function cookieOptions() {
  return {httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/'};
}
export function publicUser(user) {
  return {id:String(user._id),name:user.name,email:user.email,role:user.role};
}
export function setSession(res,user) {
  const token=jwt.sign({sub:String(user._id)},process.env.JWT_SECRET,{expiresIn:'7d',algorithm:'HS256',issuer:'forma',audience:'forma-web'});
  res.cookie(COOKIE,token,{...cookieOptions(),maxAge:7*24*60*60*1000});
}
export function clearSession(res) {res.clearCookie(COOKIE,cookieOptions());}
export const requireUser=route(async(req,res,next)=>{
  let payload;
  try {payload=jwt.verify(req.cookies[COOKIE],process.env.JWT_SECRET,{algorithms:['HS256'],issuer:'forma',audience:'forma-web'});}
  catch {fail(401,'Please sign in to continue.');}
  const user=await User.findById(payload.sub);
  if (!user) fail(401,'Please sign in to continue.');
  req.user=user;
  next();
});
export function requireAdmin(req,res,next) {
  if (req.user?.role!=='admin') return res.status(403).json({message:'Administrator access is required.'});
  next();
}
