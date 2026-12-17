import 'dotenv/config';
import mongoose from 'mongoose';
import {createApp} from './app.js';
import {User,Product,Cart,Order} from './models/index.js';
if(!process.env.MONGODB_URI || (process.env.JWT_SECRET||'').length<32 || process.env.JWT_SECRET==='replace_with_a_random_64_character_secret') {
  console.error('Set MONGODB_URI and a strong JWT_SECRET (at least 32 characters) in server/.env or hosting variables.');
  process.exit(1);
}
try {
  await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000});
  await Promise.all([User.init(),Product.init(),Cart.init(),Order.init()]);
  const port=Number(process.env.PORT||5000);
  const server=createApp().listen(port,'0.0.0.0',()=>console.log(`Forma listening on port ${port}`));
  async function stop(){server.close(async()=>{await mongoose.disconnect();process.exit(0);});}
  process.on('SIGTERM',stop);process.on('SIGINT',stop);
} catch(error){console.error('Startup failed:',error.message);process.exit(1);}
