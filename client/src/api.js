export class ApiError extends Error {
  constructor(message,status){super(message);this.status=status;}
}
export async function api(path,{method='GET',body,signal}={}) {
  let response;
  try{
    response=await fetch('/api'+path,{method,credentials:'same-origin',signal,headers:body!==undefined?{'Content-Type':'application/json'}:undefined,body:body!==undefined?JSON.stringify(body):undefined});
  }catch(err){if(err.name==='AbortError')throw err;throw new ApiError('Could not connect. Please check your connection and try again.',0);}
  const data=await response.json().catch(()=>null);
  if(!response.ok || data===null)throw new ApiError(data?.message||'The server is temporarily unavailable.',response.status);
  return data;
}
export const money=p=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:p%100?2:0}).format(p/100);
export const date=v=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v));
export const statuses=['Placed','Processing','Shipped','Delivered'];
