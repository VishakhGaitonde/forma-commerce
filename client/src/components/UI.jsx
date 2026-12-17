import {ArrowRight, Check, AlertCircle, LoaderCircle, Minus, Plus, PackageOpen, ImageOff, X, ShoppingBag} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useState} from 'react';
export function Button({children,variant='primary',className='',...props}){
  return <button className={'btn btn-'+variant+' '+className} {...props}>{children}</button>;
}
export function ActionLink({to,children,variant='primary',className='',...props}){
  return <Link className={'btn btn-'+variant+' '+className} to={to} {...props}>{children}</Link>;
}
export function Loading({label='Loading…'}){return <div className="loading" role="status"><LoaderCircle className="spin" size={25}/><span>{label}</span></div>}
export function ErrorMessage({message,onRetry}){return message?<div className="error" role="alert"><AlertCircle size={18}/><span>{message}</span>{onRetry&&<button type="button" onClick={onRetry}>Try again</button>}</div>:null}
export function Empty({title,description,action='Explore the collection',to='/shop',icon:Icon=PackageOpen}){
  return <div className="empty"><div className="empty-icon"><Icon size={31} strokeWidth={1.6}/></div><h2>{title}</h2><p>{description}</p>{to&&<ActionLink to={to}>{action}<ArrowRight size={17}/></ActionLink>}</div>
}
export function Picture({src,alt,className='',loading='lazy'}){
  const [failed,setFailed]=useState(false);
  return failed||!src?<div className={'image-fallback '+className} role="img" aria-label={alt}><ImageOff size={28}/></div>:<img className={className} src={src} alt={alt} loading={loading} decoding="async" onError={()=>setFailed(true)}/>;
}
export function Quantity({value,min=1,max=20,onChange,disabled=false,label='Quantity'}){
  return <div className="quantity" aria-label={label}>
    <button aria-label={'Decrease '+label.toLowerCase()} disabled={disabled||value<=min} onClick={()=>onChange(value-1)} type="button"><Minus size={16}/></button>
    <span aria-live="polite">{value}</span>
    <button aria-label={'Increase '+label.toLowerCase()} disabled={disabled||value>=max} onClick={()=>onChange(value+1)} type="button"><Plus size={16}/></button>
  </div>;
}
export function Toast({message,onDismiss}){return message&&<div className="toast" role="status"><span className="toast-check"><Check size={17}/></span>{message}<button type="button" onClick={onDismiss} aria-label="Dismiss notification"><X size={17}/></button></div>}
export function Logo(){return <Link to="/" className="logo" aria-label="Forma home"><span className="logo-mark"><ShoppingBag size={20} strokeWidth={2}/></span>forma<span className="logo-dot">.</span></Link>}
export function Status({status}){return <span className={'status status-'+status.toLowerCase()}><i/>{status}</span>}
export function Field({label,children,hint}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>}
