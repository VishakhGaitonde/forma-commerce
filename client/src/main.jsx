import React,{useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route,useLocation} from 'react-router-dom';
import {StoreProvider} from './store.jsx';
import {Layout} from './components/Layout.jsx';
import {Empty} from './components/UI.jsx';
import {Home,Shop,ProductDetails} from './pages/Shop.jsx';
import {RequireAccess,AuthPage} from './pages/Auth.jsx';
import {CartPage,Checkout,Orders,OrderDetails} from './pages/Checkout.jsx';
import {AdminLayout,AdminOverview,AdminProducts,AdminOrders} from './pages/Admin.jsx';
import './styles.css';
function ScrollTop(){const {pathname}=useLocation();useEffect(()=>{window.scrollTo(0,0);},[pathname]);return null;}
function App(){return <BrowserRouter><StoreProvider><ScrollTop/><Routes><Route element={<Layout/>}>
  <Route index element={<Home/>}/><Route path="shop" element={<Shop/>}/><Route path="products/:id" element={<ProductDetails/>}/>
  <Route path="signin" element={<AuthPage key="signin"/>}/><Route path="signup" element={<AuthPage key="signup" signup/>}/><Route path="admin/signin" element={<AuthPage key="admin" admin/>}/>
  <Route element={<RequireAccess/>}><Route path="cart" element={<CartPage/>}/><Route path="checkout" element={<Checkout/>}/><Route path="orders" element={<Orders/>}/><Route path="orders/:id" element={<OrderDetails/>}/></Route>
  <Route element={<RequireAccess admin/>}><Route path="admin" element={<AdminLayout/>}><Route index element={<AdminOverview/>}/><Route path="products" element={<AdminProducts/>}/><Route path="orders" element={<AdminOrders/>}/></Route></Route>
  <Route path="*" element={<div className="container page"><Empty title="Page not found." description="The page you’re looking for may have moved." action="Return to store" to="/"/></div>}/>
  </Route></Routes></StoreProvider></BrowserRouter>}
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
