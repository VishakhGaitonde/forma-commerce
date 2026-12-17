import {createContext,useContext,useEffect,useState,useCallback} from 'react';
import {api} from './api.js';
const Context=createContext(null);
const emptyCart={items:[],subtotal:0,shipping:0,total:0,count:0};
export function StoreProvider({children}){
  const [user,setUser]=useState(null),[authLoading,setAuthLoading]=useState(true),[authError,setAuthError]=useState('');
  const [cart,setCart]=useState(emptyCart),[cartLoading,setCartLoading]=useState(false),[cartError,setCartError]=useState('');
  const [notice,setNotice]=useState('');
  const notify=useCallback(message=>setNotice(message),[]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(timer);
  },[notice]);
  const loadSession=useCallback(async(signal)=>{
    setAuthLoading(true);setAuthError('');
    try{const {user}=await api('/auth/me',{signal});setUser(user);}
    catch(e){if(e.name==='AbortError')return;if(e.status!==401)setAuthError(e.message);setUser(null);}
    finally{if(!signal?.aborted)setAuthLoading(false);}
  },[]);
  useEffect(()=>{const controller=new AbortController();loadSession(controller.signal);return()=>controller.abort();},[loadSession]);
  const refreshCart=useCallback(async()=>{
    setCartLoading(true);setCartError('');
    try{const result=await api('/cart');setCart(result);return result;}
    catch(e){setCartError(e.message);throw e;}
    finally{setCartLoading(false);}
  },[]);
  useEffect(()=>{
    const controller=new AbortController();
    setCart(emptyCart);setCartError('');
    if(!user){setCartLoading(false);return;}
    setCartLoading(true);
    api('/cart',{signal:controller.signal}).then(setCart).catch(e=>{if(e.name!=='AbortError')setCartError(e.message);}).finally(()=>{if(!controller.signal.aborted)setCartLoading(false);});
    return()=>controller.abort();
  },[user]);
  const authenticate=async(mode,data)=>{
    const result=await api('/auth/'+mode,{method:'POST',body:data});
    setUser(result.user);setAuthError('');return result.user;
  };
  const signout=async()=>{await api('/auth/signout',{method:'POST',body:{}});setUser(null);notify('You have been signed out.');};
  const mutateCart=async(path,method,body)=>{
    try {const result=await api('/cart'+path,{method,body});setCart(result);setCartError('');return result;}
    catch(e){if(e.status===409)await refreshCart().catch(()=>{});throw e;}
  };
  return <Context.Provider value={{user,authLoading,authError,loadSession,authenticate,signout,cart,cartLoading,cartError,refreshCart,
    add:(productId,quantity=1)=>mutateCart('/items','POST',{productId,quantity}),
    update:(id,quantity)=>mutateCart('/items/'+id,'PATCH',{quantity}),
    remove:id=>mutateCart('/items/'+id,'DELETE'),clearCart:()=>{setCart(emptyCart);setCartError('');setCartLoading(false);},
    notice,notify,clearNotice:()=>setNotice('')}}>{children}</Context.Provider>;
}
export const useStore=()=>useContext(Context);
