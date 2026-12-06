/**
 * Runs on hypelist.com while signed in. Reads the Firebase session the web app keeps in
 * IndexedDB and copies a connection code (see connection-code.ts). Nothing is sent anywhere.
 */
const SOURCE = `(async()=>{const T='hypelist-sync: ';try{
if(!/(^|\\.)hypelist\\.com$/.test(location.hostname)){alert(T+'open hypelist.com, sign in, then click this bookmark again.');return}
const db=await new Promise((ok,ko)=>{const r=indexedDB.open('firebaseLocalStorageDb');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const store=db.objectStoreNames[0];
const rows=store?await new Promise((ok,ko)=>{const q=db.transaction(store).objectStore(store).getAll();q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)}):[];
const row=rows.find(x=>String(x.fbase_key||'').startsWith('firebase:authUser:'));
const r=row&&row.value&&row.value.stsTokenManager&&row.value.stsTokenManager.refreshToken;
if(!r){alert(T+'you are not signed in. Sign in to hypelist.com and try again.');return}
const k=row.fbase_key.split(':')[2];
const code='hls1.'+btoa(JSON.stringify({k,r})).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');
try{await navigator.clipboard.writeText(code);alert(T+'connection code copied. Paste it into hypelist-sync login. Treat it like a password.')}
catch{prompt(T+'copy this connection code and paste it into hypelist-sync login. Treat it like a password.',code)}
}catch(e){alert(T+e)}})();`;

export const BOOKMARKLET_SOURCE = SOURCE;

export function bookmarkletHref(): string {
  return `javascript:${encodeURIComponent(SOURCE.replace(/\n/g, ""))}`;
}
