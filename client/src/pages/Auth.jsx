import {useState} from 'react';
import {Link,useLocation,useNavigate,Navigate,Outlet} from 'react-router-dom';
import {ArrowRight,ArrowLeft,Eye,EyeOff,ShieldCheck,LockKeyhole} from 'lucide-react';
import {useStore} from '../store.jsx';
import {Button,Field,ErrorMessage,Loading,ActionLink,Picture} from '../components/UI.jsx';
export function RequireAccess({admin=false}){
  const {user,authLoading,authError,loadSession}=useStore(),location=useLocation();
  if(authLoading)return <Loading label="Checking your session…"/>;
  if(authError)return <div className="container page"><ErrorMessage message={authError} onRetry={()=>loadSession()}/></div>;
  if(!user)return <Navigate to={admin?'/admin/signin':'/signin'} replace state={{from:location.pathname+location.search,message:admin?'Administrator sign-in is required.':'Sign in to continue.'}}/>;
  if(admin&&user.role!=='admin')return <div className="container page"><div className="empty"><div className="empty-icon"><LockKeyhole size={32}/></div><h2>Access restricted.</h2><p>You need an administrator account to view this page.</p><ActionLink to="/">Return to store <ArrowRight size={17}/></ActionLink></div></div>;
  return <Outlet/>;
}
export function AuthPage({signup=false,admin=false}){
  const {user,authLoading,authenticate,signout}=useStore(),location=useLocation(),navigate=useNavigate();
  const [form,setForm]=useState({name:'',email:'',password:''}),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const from=location.state?.from;
  const safeFrom=typeof from==='string'&&from.startsWith('/')&&!from.startsWith('//')&&!from.startsWith('/signin')&&!from.startsWith('/signup')&&!from.startsWith('/admin/signin')?from:null;
  const update=(key,value)=>setForm(v=>({...v,[key]:value}));
  async function submit(e){
    e.preventDefault();setBusy(true);setError('');
    try{
      const result=await authenticate(signup?'signup':'signin',signup?form:{email:form.email,password:form.password});
      if(admin&&result.role!=='admin'){await signout();setError('This account does not have administrator access.');return;}
      navigate(result.role==='admin'?(safeFrom?.startsWith('/admin')?safeFrom:'/admin'):(safeFrom&&!safeFrom.startsWith('/admin')?safeFrom:'/shop'),{replace:true});
    }catch(e){setError(e.message);}finally{setBusy(false);}
  }
  if(authLoading)return <Loading label="Checking your session…"/>;
  if(user&&(!admin||user.role==='admin'))return <Navigate to={user.role==='admin'?'/admin':safeFrom&&!safeFrom.startsWith('/admin')?safeFrom:'/shop'} replace/>;
  return <div className="container auth-page"><section className="auth-shell"><div className="auth-visual"><Picture src="/images/hero.webp" alt="Forma lifestyle collection" loading="eager"/><div><span className="eyebrow">FORMA.</span><h2>Make every<br/>day matter.</h2><p>Less, but better.</p></div></div><div className="auth-content">
    <Link className="back-link" to="/"><ArrowLeft size={17}/> Back to store</Link>
    {admin&&<div className="auth-admin-label"><ShieldCheck size={17}/> Administrator access</div>}
    <h1>{admin?'Store sign in.':signup?'Make it yours.':'Welcome back.'}</h1><p>{admin?'Sign in with your administrator credentials.':signup?'Create your account and save your favourites in one place.':'Sign in to access your bag and orders.'}</p>
    {location.state?.message&&<div className="hint-box">{location.state.message}</div>}
    {user&&admin&&user.role!=='admin'?<><ErrorMessage message="You are signed in as a customer. Sign out before using an administrator account."/><Button onClick={async()=>{try{await signout();}catch(e){setError(e.message);}}}>Sign out</Button><ErrorMessage message={error}/></>:<form onSubmit={submit} className="auth-form">
      {signup&&<Field label="Full name"><input autoComplete="name" required minLength={2} maxLength={80} placeholder="Your name" value={form.name} onChange={e=>update('name',e.target.value)}/></Field>}
      <Field label="Email address"><input autoComplete="email" type="email" required maxLength={254} placeholder="you@example.com" value={form.email} onChange={e=>update('email',e.target.value)}/></Field>
      <Field label="Password" hint={signup?'At least 8 characters. Choose a strong, unique password.':undefined}><div className="password-input"><input autoComplete={signup?'new-password':'current-password'} type={show?'text':'password'} required minLength={signup?8:1} maxLength={72} placeholder={signup?'Create a password':'Enter your password'} value={form.password} onChange={e=>update('password',e.target.value)}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(v=>!v)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></Field>
      <ErrorMessage message={error}/>
      <Button type="submit" disabled={busy} className="wide">{busy?'Please wait…':signup?'Create account':'Sign in'}<ArrowRight size={18}/></Button>
    </form>}
    {!admin&&<div className="auth-switch">{signup?'Already have an account?':'New to Forma?'} <Link to={signup?'/signin':'/signup'} state={location.state}>{signup?'Sign in':'Create an account'}</Link></div>}
  </div></section></div>;
}
