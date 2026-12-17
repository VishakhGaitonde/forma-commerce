import {useEffect,useState,useMemo} from 'react';
import {Link,useSearchParams,useParams,useNavigate,useLocation} from 'react-router-dom';
import {ArrowRight, ArrowLeft, ChevronRight, ShoppingBag, Truck, ShieldCheck, PackageCheck, Search, SlidersHorizontal, X, Check} from 'lucide-react';
import {api,money} from '../api.js';
import {useStore} from '../store.jsx';
import {ActionLink,Button,ErrorMessage,Loading,Empty,Picture,Quantity} from '../components/UI.jsx';
import {ProductCard} from '../components/ProductCard.jsx';
const categories=['All','Tech','Home','Everyday'];
function useProducts(){
  const [products,setProducts]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('');
    api('/products',{signal:controller.signal}).then(data=>setProducts(data.products)).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[retry]);
  return {products,loading,error,reload:()=>setRetry(v=>v+1)};
}
export function Home(){
  const {products,loading,error,reload}=useProducts();
  const featured=products.filter(p=>p.featured);
  const visible=(featured.length?featured:products).slice(0,4);
  return <div className="container home">
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow hero-kicker"><span className="green-dot"/> THE EVERYDAY COLLECTION</span><h1>Make every<br/>day <em>matter.</em></h1><p>Thoughtfully designed essentials for a life of less, but better.</p><ActionLink to="/shop" variant="light">Explore the collection <ArrowRight size={19}/></ActionLink></div>
      <div className="hero-visual"><img src="/images/hero.webp" alt="Thoughtfully arranged lifestyle essentials including a lamp, mug, flask and backpack" fetchPriority="high"/></div>
    </section>
    <div className="benefits"><span><Truck size={21}/> <strong>Free shipping</strong><small>on orders from ₹1,500</small></span><span><PackageCheck size={21}/> <strong>Thoughtfully curated</strong><small>essentials for every day</small></span><span><ShieldCheck size={21}/> <strong>Secure checkout</strong><small>simple order placement</small></span></div>
    <section className="collection-section">
      <div className="section-heading"><div><span className="eyebrow">THE EDIT</span><h2>Everyday favourites.</h2><p>Small upgrades that make a lasting difference.</p></div><Link className="text-link" to="/shop">View all products <ArrowRight size={18}/></Link></div>
      {loading?<Loading label="Loading the collection…"/>:error?<ErrorMessage message={error} onRetry={reload}/>:visible.length?<div className="product-grid">{visible.map(p=><ProductCard product={p} key={p._id}/>)}</div>:<Empty title="The collection is coming soon." description="Check back for new arrivals." to={null}/>}
    </section>
    <section className="category-banner"><div><span className="eyebrow">A MORE INTENTIONAL EVERYDAY</span><h2>Find your kind<br className="desktop-only"/> of everyday.</h2><p>From a better workspace to a calmer home, explore the pieces that fit your routine.</p><ActionLink to="/shop" variant="dark">Shop all essentials <ArrowRight size={17}/></ActionLink></div><div className="category-tiles">{['Tech','Home','Everyday'].map((c,i)=><Link key={c} to={'/shop?category='+c}><Picture src={['/images/headphones.webp','/images/lamp.webp','/images/backpack.webp'][i]} alt={c+' collection'}/><span>{c} <ArrowRight size={17}/></span></Link>)}</div></section>
  </div>;
}
export function Shop(){
  const {products,loading,error,reload}=useProducts(),[params,setParams]=useSearchParams();
  const category=categories.includes(params.get('category'))?params.get('category'):'All',query=params.get('q')||'',sort=params.get('sort')||'featured';
  const set=(key,value)=>{const next=new URLSearchParams(params);value&&value!=='All'&&value!=='featured'?next.set(key,value):next.delete(key);setParams(next,{replace:true});};
  const filtered=useMemo(()=>{
    const q=query.trim().toLowerCase();
    const list=products.filter(p=>(category==='All'||p.category===category)&&(!q||[p.name,p.description,p.category].join(' ').toLowerCase().includes(q)));
    if(sort==='low')list.sort((a,b)=>a.price-b.price);
    if(sort==='high')list.sort((a,b)=>b.price-a.price);
    if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));
    return list;
  },[products,category,query,sort]);
  return <div className="container page">
    <div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/> <span>The collection</span></div>
    <section className="shop-heading"><div><span className="eyebrow">THE FORMA COLLECTION</span><h1>{category==='All'?'Objects for everyday.':category==='Tech'?'Tools for modern living.':category==='Home'?'Make room for calm.':'Made for every day.'}</h1><p>Discover a considered selection of useful, beautiful essentials.</p></div><div className="shop-count">{loading?'…':filtered.length}<small>Products</small></div></section>
    <div className="shop-toolbar">
      <div className="category-tabs" role="group" aria-label="Product category">{categories.map(c=><button key={c} className={c===category?'active':''} onClick={()=>set('category',c)}>{c}</button>)}</div>
      <div className="shop-filters"><div className="filter-search"><Search size={17}/><input aria-label="Filter products" value={query} placeholder="Search products" onChange={e=>set('q',e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>set('q','')}><X size={17}/></button>}</div><label className="sort"><SlidersHorizontal size={17}/><select aria-label="Sort products" value={sort} onChange={e=>set('sort',e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name A–Z</option></select></label></div>
    </div>
    {loading?<Loading label="Loading products…"/>:error?<ErrorMessage message={error} onRetry={reload}/>:filtered.length?<div className="product-grid shop-grid">{filtered.map(p=><ProductCard product={p} key={p._id}/>)}</div>:<Empty icon={Search} title="No products found." description="Try another search or choose a different category." to={null}/>}
    {!loading&&!error&&!filtered.length&&<div className="center"><Button variant="secondary" onClick={()=>setParams({})}>Clear filters</Button></div>}
  </div>
}
export function ProductDetails(){
  const {id}=useParams(),{user,authLoading,add,notify}=useStore(),navigate=useNavigate(),location=useLocation();
  const [product,setProduct]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[qty,setQty]=useState(1),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError('');setQty(1);
    api('/products/'+id,{signal:controller.signal}).then(d=>setProduct(d.product)).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[id,retry]);
  const addItem=async()=>{
    if(!user){navigate('/signin',{state:{from:location.pathname,message:'Sign in to add this item to your bag.'}});return;}
    setBusy(true);setError('');
    try{await add(id,qty);notify('Added to your bag.');}catch(e){setError(e.message);}finally{setBusy(false);}
  };
  return <div className="container page">
    <div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14}/><Link to="/shop">Collection</Link><ChevronRight size={14}/><span>{product?.name||'Product'}</span></div>
    {loading?<Loading/>:!product?<><ErrorMessage message={error} onRetry={()=>setRetry(v=>v+1)}/><ActionLink to="/shop" variant="secondary"><ArrowLeft size={17}/> Back to collection</ActionLink></>:<section className="detail-grid">
      <div className="detail-image"><Picture key={product.image} src={product.image} alt={product.name} loading="eager"/></div>
      <div className="detail-info"><span className="eyebrow">{product.category}</span><h1>{product.name}</h1><div className="detail-price">{money(product.price)}</div><div className={product.stock?'stock-info':'stock-info sold'}>{product.stock?<Check size={17}/>:null}{product.stock?product.stock+' in stock':'Currently sold out'}</div><p className="detail-description">{product.description}</p><hr/><div className="detail-actions"><label>Quantity</label><Quantity value={qty} max={Math.min(20,product.stock)} onChange={setQty} disabled={!product.stock||busy}/><ErrorMessage message={error}/><Button onClick={addItem} disabled={!product.stock||busy||authLoading} className="wide"><ShoppingBag size={20}/>{busy?'Adding…':'Add to bag'}<ArrowRight size={18}/></Button></div><Link className="text-link" to="/cart">View your bag <ArrowRight size={16}/></Link><div className="detail-note"><Truck size={21}/><div><strong>Delivered to your door</strong><p>Free shipping on orders of ₹1,500 or more.</p></div></div></div>
    </section>}
  </div>
}
