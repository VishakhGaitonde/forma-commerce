import {useState,useRef,useEffect} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,ShoppingBag,Trash2,LockKeyhole,Truck,Check,CheckCircle2,ChevronRight,Package,AlertCircle} from 'lucide-react';
import {useStore} from '../store.jsx';
import {api,money,date,statuses} from '../api.js';
import {ActionLink,Button,Field,Picture,Quantity,ErrorMessage,Loading,Empty,Status} from '../components/UI.jsx';
function Summary({cart,children}){
  return <aside className="order-panel"><h2>Order summary</h2><div className="summary-line"><span>Subtotal ({cart.count} {cart.count===1?'item':'items'})</span><strong>{money(cart.subtotal)}</strong></div><div className="summary-line"><span>Delivery</span><strong>{cart.shipping?money(cart.shipping):cart.count?'Free':'—'}</strong></div><div className="summary-total"><span>Total</span><strong>{money(cart.total)}</strong></div>{children}<div className="summary-note"><LockKeyhole size={16}/> Secure checkout · No payment required</div></aside>
}
export function CartPage(){
  const {cart,cartLoading,cartError,refreshCart,update,remove,notify}=useStore();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function change(fn){setBusy(true);setError('');try{await fn();}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <div className="container page">
    <Link to="/shop" className="back-link"><ArrowLeft size={17}/> Continue shopping</Link>
    <div className="page-title"><h1>Your bag<span className="accent-dot">.</span></h1><p>{cart.count} {cart.count===1?'item':'items'} in your shopping bag.</p></div>
    {cartLoading?<Loading label="Loading your bag…"/>:cartError?<ErrorMessage message={cartError} onRetry={()=>refreshCart().catch(()=>{})}/>:cart.items.length===0?<Empty title="Your bag is empty." description="Find something you love in the collection." icon={ShoppingBag}/>:<div className="cart-layout"><section className="cart-list"><ErrorMessage message={error}/>
      {cart.items.map(item=>{const p=item.product;return <article className="cart-item" key={p?._id||'missing'}>
        <Picture src={p?.image} alt={p?.name||'Unavailable product'} className="cart-image"/>
        <div className="cart-item-info"><span className="eyebrow">{p?.category||'Unavailable'}</span><Link to={p?.active?'/products/'+p._id:'#'}>{p?.name||'Unavailable product'}</Link><span>{money(p?.price||0)} each</span>{!item.available&&<small className="danger-text"><AlertCircle size={15}/> {p?.active?(p.stock===0?'Out of stock. Remove to proceed.':`Only ${p.stock} available.`):'Unavailable. Remove to proceed.'}</small>}<div className="mobile-line-total">{money(item.lineTotal)}</div></div>
        <Quantity label={p?.name+' quantity'} value={item.quantity} max={Math.min(20,p?.stock||0)} disabled={busy||!p?.active} onChange={q=>change(()=>update(p._id,q))}/>
        <strong className="line-total">{money(item.lineTotal)}</strong>
        <button className="icon-button danger-hover" aria-label={'Remove '+(p?.name||'item')} title="Remove item" disabled={busy||!p} onClick={()=>change(async()=>{await remove(p._id);notify('Item removed.');})}><Trash2 size={19}/></button>
      </article>})}
      <div className="delivery-info"><Truck size={20}/>{cart.subtotal>=150000?'Your order qualifies for free delivery.':`Add ${money(150000-cart.subtotal)} more to unlock free delivery.`}</div>
    </section><Summary cart={cart}>{cart.items.every(i=>i.available)?<ActionLink to="/checkout" className="wide">Proceed to checkout <ArrowRight size={18}/></ActionLink>:<Button className="wide" disabled>Resolve unavailable items</Button>}</Summary></div>}
  </div>
}
export function Checkout(){
  const {user,cart,cartLoading,cartError,refreshCart,clearCart}=useStore(),navigate=useNavigate();
  const [shipping,setShipping]=useState({name:user.name,email:user.email,phone:'',address:'',city:'',state:'',postalCode:''}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const submitting=useRef(false);
  // Keep the same key for an uncertain network response, including a reload in this tab.
  const keyName='forma-checkout-key-'+user.id;
  const signature=cart.items.map(i=>[i.product?._id,i.quantity].join(':')).sort().join(',');
  const savedKey=useRef(null);
  const getKey=()=>{
    if(savedKey.current?.signature===signature)return savedKey.current.key;
    let previous;try{previous=JSON.parse(sessionStorage.getItem(keyName)||'null');}catch{previous=null;}
    const key=previous?.signature===signature?previous.key:crypto.randomUUID();
    savedKey.current={signature,key};sessionStorage.setItem(keyName,JSON.stringify(savedKey.current));return key;
  };
  useEffect(()=>{if(!cartLoading&&!cart.count)sessionStorage.removeItem(keyName);},[cartLoading,cart.count,keyName]);
  async function place(e){
    e.preventDefault();if(submitting.current)return;
    submitting.current=true;setBusy(true);setError('');
    try{const {order}=await api('/orders',{method:'POST',body:{shipping,idempotencyKey:getKey()}});sessionStorage.removeItem(keyName);clearCart();navigate('/orders/'+order._id,{replace:true,state:{placed:true}});}
    catch(e){setError(e.message);if(e.status===409)await refreshCart().catch(()=>{});}
    finally{submitting.current=false;setBusy(false);}
  }
  const field=(key,label,placeholder,attrs={})=><Field label={label}><input required value={shipping[key]} placeholder={placeholder} onChange={e=>setShipping(v=>({...v,[key]:e.target.value}))} {...attrs}/></Field>;
  return <div className="container page">
    <Link to="/cart" className="back-link"><ArrowLeft size={17}/> Back to bag</Link>
    <div className="page-title"><h1>Checkout<span className="accent-dot">.</span></h1><p>One last step before your order is on its way.</p></div>
    <div className="checkout-steps"><span><Check size={16}/> Bag</span><ChevronRight size={15}/><span className="current"><span>2</span> Shipping</span><ChevronRight size={15}/><span><span>3</span> Confirmation</span></div>
    {cartLoading?<Loading/>:cartError?<ErrorMessage message={cartError} onRetry={()=>refreshCart().catch(()=>{})}/>:!cart.items.length?<Empty title="Your bag is empty." description="Add something to your bag before checking out."/>:<form onSubmit={place} className="cart-layout checkout-layout">
      <section className="checkout-form"><h2>Delivery details</h2><p>Enter the details for your delivery in India.</p><div className="form-grid">
        {field('name','Full name','Your full name',{autoComplete:'name',minLength:2,maxLength:80})}
        {field('email','Email address','you@example.com',{autoComplete:'email',type:'email',maxLength:254})}
        {field('phone','Phone number','9876543210',{autoComplete:'tel',type:'tel',minLength:10,maxLength:18})}
        {field('postalCode','PIN code','560001',{autoComplete:'postal-code',inputMode:'numeric',pattern:'[1-9][0-9]{5}',maxLength:6})}
        <div className="full">{field('address','Street address','House, street and locality',{autoComplete:'street-address',minLength:5,maxLength:200})}</div>
        {field('city','City','Bengaluru',{autoComplete:'address-level2',minLength:2,maxLength:80})}
        {field('state','State','Karnataka',{autoComplete:'address-level1',minLength:2,maxLength:80})}
      </div><div className="hint-box"><Truck size={20}/><div><strong>India delivery</strong><p>Payment is not collected. This demo places and records your order only.</p></div></div><ErrorMessage message={error}/></section>
      <Summary cart={cart}><div className="checkout-items">{cart.items.map(i=><div key={i.product?._id}><Picture src={i.product?.image} alt={i.product?.name||'Product'}/><span>{i.product?.name}<small>Qty {i.quantity}</small></span><strong>{money(i.lineTotal)}</strong></div>)}</div><Button type="submit" className="wide" disabled={busy||cart.items.some(i=>!i.available)}>{busy?'Placing order…':'Place order'}<ArrowRight size={18}/></Button>{cart.items.some(i=>!i.available)&&<p className="danger-text">Return to your bag to resolve unavailable products.</p>}</Summary>
    </form>}
  </div>
}
export function Orders(){
  const [orders,setOrders]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');api('/orders',{signal:controller.signal}).then(d=>setOrders(d.orders)).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[retry]);
  return <div className="container page"><div className="page-title"><span className="eyebrow">YOUR ACCOUNT</span><h1>My orders<span className="accent-dot">.</span></h1><p>Track and revisit your purchases.</p></div>
    {loading?<Loading/>:error?<ErrorMessage message={error} onRetry={()=>setRetry(v=>v+1)}/>:orders.length?<div className="orders-list">{orders.map(o=><Link key={o._id} to={'/orders/'+o._id} className="order-list-item"><Picture src={o.items[0]?.image} alt={o.items[0]?.name||'Order'}/><div><strong>{o.number}</strong><span>{date(o.createdAt)}</span><small>{o.items.reduce((sum,i)=>sum+i.quantity,0)} items</small></div><Status status={o.status}/><strong>{money(o.total)}</strong><ArrowRight size={19}/></Link>)}</div>:<Empty title="No orders yet." description="Your completed orders will appear here." icon={Package}/>}
  </div>
}
export function OrderDetails(){
  const {id}=useParams(),[order,setOrder]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');api('/orders/'+id,{signal:controller.signal}).then(d=>setOrder(d.order)).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[id,retry]);
  if(loading)return <Loading label="Loading order…"/>;
  if(error||!order)return <div className="container page"><ErrorMessage message={error||'Order not found.'} onRetry={()=>setRetry(v=>v+1)}/><ActionLink to="/orders" variant="secondary">My orders</ActionLink></div>;
  const s=order.shippingAddress,statusIndex=statuses.indexOf(order.status);
  return <div className="container page order-page"><Link to="/orders" className="back-link"><ArrowLeft size={17}/> My orders</Link><div className="confirmation"><div className="confirmation-icon"><CheckCircle2 size={38} strokeWidth={1.7}/></div><h1>{order.status==='Placed'?'Order placed.':'Order details.'}</h1><p>Order {order.number} · {date(order.createdAt)}</p><Status status={order.status}/></div>
    <div className="tracking">{statuses.map((s,i)=><div key={s} className={i<=statusIndex?'done':''}><span>{i<=statusIndex?<Check size={16}/>:i+1}</span><strong>{s}</strong></div>)}</div>
    <div className="cart-layout"><section className="order-panel"><h2>Items ordered</h2>{order.items.map(i=><div className="order-product" key={i.product}><Picture src={i.image} alt={i.name}/><div><strong>{i.name}</strong><span>Qty {i.quantity} · {money(i.unitPrice)} each</span></div><strong>{money(i.quantity*i.unitPrice)}</strong></div>)}<h2 className="shipping-title">Delivery address</h2><address>{s.name}<br/>{s.address}<br/>{s.city}, {s.state} {s.postalCode}<br/>{s.phone}<br/>{s.email}</address></section><Summary cart={{...order,count:order.items.reduce((sum,i)=>sum+i.quantity,0)}}><ActionLink to="/shop" className="wide">Continue shopping <ArrowRight size={17}/></ActionLink></Summary></div>
  </div>
}
