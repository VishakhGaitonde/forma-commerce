import {useState} from 'react';
import {Link,NavLink,Outlet,useLocation,useNavigate} from 'react-router-dom';
import {ArrowRight, ChevronDown, Menu, Search, ShoppingBag, UserRound, X, LogOut, LayoutDashboard, Package, ShieldCheck, Truck} from 'lucide-react';
import {useStore} from '../store.jsx';
import {Logo,Toast} from './UI.jsx';
export function Layout(){
  const {user,authLoading,cart,notice,clearNotice,signout,notify}=useStore();
  const location=useLocation(),navigate=useNavigate();
  const [search,setSearch]=useState(''),[menu,setMenu]=useState(false),[account,setAccount]=useState(false);
  const categories=['Tech','Home','Everyday'];
  const close=()=>{setMenu(false);setAccount(false);};
  const doSearch=e=>{e.preventDefault();navigate('/shop?q='+encodeURIComponent(search.trim()));close();};
  const logout=async()=>{try{await signout();close();navigate('/');}catch(e){notify(e.message);}};
  const admin=location.pathname.startsWith('/admin')&&!location.pathname.includes('signin');
  return <>
    <a href="#main" className="skip-link">Skip to content</a>
    <header className="site-header">
      <div className="header-inner">
        <button className="icon-button mobile-menu" aria-label={menu?'Close navigation':'Open navigation'} aria-expanded={menu} onClick={()=>setMenu(v=>!v)}>{menu?<X/>:<Menu/>}</button>
        <Logo/>
        <nav className="desktop-nav" aria-label="Main navigation">
          <NavLink to="/shop" end>Shop all</NavLink>
          {categories.map(c=><Link key={c} to={'/shop?category='+c}>{c}</Link>)}
        </nav>
        <div className="header-actions">
          <form className="header-search" onSubmit={doSearch}><Search size={18}/><input aria-label="Search products" placeholder="Find something" value={search} onChange={e=>setSearch(e.target.value)}/></form>
          <div className="account-wrap">
            <button className="icon-button account-button" aria-label="Account" aria-expanded={account} onClick={()=>setAccount(v=>!v)}><UserRound size={22}/><ChevronDown size={13}/></button>
            {account&&<div className="account-menu">
              {authLoading?<p>Checking session…</p>:user?<><div className="account-info"><strong>{user.name}</strong><small>{user.email}</small></div>{user.role==='admin'&&<Link to="/admin" onClick={close}><LayoutDashboard size={17}/> Admin dashboard</Link>}<Link to="/orders" onClick={close}><Package size={17}/> My orders</Link><button onClick={logout}><LogOut size={17}/> Sign out</button></>:<><Link to="/signin" onClick={close}>Sign in <ArrowRight size={15}/></Link><Link to="/signup" onClick={close}>Create account</Link></>}
            </div>}
          </div>
          <Link className="icon-button cart-link" to="/cart" aria-label={`Shopping bag, ${cart.count} items`} onClick={close}><ShoppingBag size={23}/>{cart.count>0&&<span>{cart.count}</span>}</Link>
        </div>
      </div>
      {menu&&<div className="mobile-nav">
        <form className="header-search mobile-search" onSubmit={doSearch}><Search size={18}/><input placeholder="Search the collection" aria-label="Search products" value={search} onChange={e=>setSearch(e.target.value)}/></form>
        <Link to="/shop" onClick={close}>Shop all <ArrowRight size={16}/></Link>
        {categories.map(c=><Link key={c} to={'/shop?category='+c} onClick={close}>{c}<ArrowRight size={16}/></Link>)}
      </div>}
    </header>
    <main id="main" className={admin?'admin-main':'main'}><Outlet/></main>
    {!admin&&<footer className="footer">
      <div className="footer-inner"><div><Logo/><p>Considered objects for everyday living.</p></div><div className="footer-links"><Link to="/shop">The collection</Link><Link to="/orders">My orders</Link><Link to="/admin/signin">Store admin</Link></div><div className="footer-meta"><span><Truck size={17}/> Free delivery from ₹1,500</span><span><ShieldCheck size={17}/> Secure account & checkout</span></div></div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Forma.</span><span>Demo store · No online payments</span></div>
    </footer>}
    <Toast message={notice} onDismiss={clearNotice}/>
  </>
}
