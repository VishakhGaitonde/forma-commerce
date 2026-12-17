import {ArrowUpRight, ShoppingBag} from 'lucide-react';
import {Link,useNavigate,useLocation} from 'react-router-dom';
import {useState} from 'react';
import {Picture} from './UI.jsx';
import {money} from '../api.js';
import {useStore} from '../store.jsx';
export function ProductCard({product}){
  const {user,authLoading,add,notify}=useStore();
  const navigate=useNavigate(),location=useLocation();
  const [busy,setBusy]=useState(false);
  const addItem=async()=>{
    if(!user){navigate('/signin',{state:{from:location.pathname+location.search,message:'Sign in to add items to your bag.'}});return;}
    setBusy(true);
    try{await add(product._id);notify('Added to your bag.');}catch(e){notify(e.message);}finally{setBusy(false);}
  };
  return <article className="product-card">
    <Link className="product-image-link" to={'/products/'+product._id} aria-label={'View '+product.name}>
      <Picture src={product.image} alt={product.name} className="product-image"/>
      {product.stock===0?<span className="product-tag">Sold out</span>:null}
      <span className="product-arrow" aria-hidden="true"><ArrowUpRight size={18}/></span>
    </Link>
    <div className="product-meta"><div><span className="eyebrow product-category">{product.category}</span><Link to={'/products/'+product._id} className="product-name">{product.name}</Link><strong className="product-price">{money(product.price)}</strong></div><button type="button" className="quick-add" onClick={addItem} disabled={!product.stock||busy||authLoading} aria-label={'Add '+product.name+' to bag'} title="Add to bag"><ShoppingBag size={19}/></button></div>
  </article>;
}
