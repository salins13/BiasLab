import {config} from './config.js';
export const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
export function localStore(){
 const prefix='biaslab.rehearsal.';
 const callbacks=new Set();
 window.addEventListener('storage',()=>callbacks.forEach(fn=>fn()));
 const get=(path='')=>{const [id,...parts]=path.split('/');if(!id)return null;return parts.reduce((x,k)=>x?.[k],JSON.parse(localStorage.getItem(prefix+id)||'null'))??null;};
 const patch=async(id,fields)=>{let root=get(id)||{};for(const [path,v] of Object.entries(fields)){if(!path){root=v;continue;}const ks=path.split('/'),last=ks.pop();let node=root;for(const k of ks)node=node[k]??={};if(v==null)delete node[last];else node[last]=v;}
 if(root===null)localStorage.removeItem(prefix+id);else localStorage.setItem(prefix+id,JSON.stringify(root));callbacks.forEach(fn=>fn());};
 return {user:'rehearsal-owner',get:async p=>get(p),patch,watch:(path,fn)=>{const cb=()=>fn(get(path));callbacks.add(cb);cb();return ()=>callbacks.delete(cb);}};
}
let sdk;
export function loadFirebase(){
 const base='https://www.gstatic.com/firebasejs/11.10.0/';
 return sdk??=Promise.all(['firebase-app.js','firebase-auth.js','firebase-database.js'].map(n=>import(base+n)));
}
export async function firebaseStore(role,credentials){
 if(!config.apiKey||!config.databaseURL)throw new Error('Live Firebase is not configured. Use local rehearsal or add your Firebase web configuration.');
 const [fa,authApi,dbApi]=await loadFirebase();
 const app=fa.initializeApp(config,role==='participant'?'participant':'presenter');
 const auth=authApi.getAuth(app);
 await auth.authStateReady();
 if(credentials)await authApi.signInWithEmailAndPassword(auth,credentials.email,credentials.password);
 if(role==='participant'&&!auth.currentUser)await authApi.signInAnonymously(auth);
 if(!auth.currentUser)throw new Error('Sign in as presenter first, then open the projector link in the same browser.');
 if(role!=='participant'&&!(await authApi.getIdTokenResult(auth.currentUser)).claims.firebase?.sign_in_provider?.includes('password'))throw new Error('A presenter account is required.');
 const db=dbApi.getDatabase(app),r=p=>dbApi.ref(db,p==='.info/connected'?p:'rooms'+(p?'/'+p:''));
 return {user:auth.currentUser.uid,get:async p=>(await dbApi.get(r(p))).val(),watch:(p,fn,err)=>dbApi.onValue(r(p),snap=>fn(snap.val()),err),
 patch:(id,fields)=>Object.keys(fields).length===1&&Object.hasOwn(fields,'')?dbApi.set(r(id),fields['']):dbApi.update(r(id),fields)};
}
