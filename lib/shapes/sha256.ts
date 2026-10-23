/** SHA-256 of a string's UTF-8 bytes, as 64 lower-case hex digits (FIPS 180-4). Pure and synchronous, so the share
 *  and SSR paths can check a posted kit spec against its id and registry-ids.json's `h` (assertShapes, D8) with no
 *  node:crypto and no await on crypto.subtle. scripts/build-kit-art.ts compares it with node:crypto on every registry
 *  spec and a fixed set of vectors, and refuses to write when they differ. */
/** The round constants K and the initial hash H0: the first 32 bits of the fractional parts of the cube roots of the
 *  first 64 primes and of the square roots of the first 8 (FIPS 180-4, 4.2.2 and 5.3.3). They are derived on the first
 *  call rather than written out, which keeps 72 random words out of every chunk that holds this module. Each word is
 *  exact: a float guess, then corrected with BigInt until g^k <= p * 2^(32k) < (g+1)^k, so no engine's rounding of
 *  Math.pow can change one. */
let K:Uint32Array|undefined,H0:number[]=[];
function constants():Uint32Array{
 const primes:number[]=[],one=BigInt(1);
 for(let n=2;primes.length<64;n++)if(primes.every(p=>n%p))primes.push(n);
 const root=(p:number,k:number)=>{const e=BigInt(k),x=BigInt(p)<<BigInt(32*k);let g=BigInt(Math.floor(p**(1/k)*2**32));while((g+one)**e<=x)g+=one;while(g**e>x)g-=one;return Number(g&BigInt(0xffffffff));};
 H0=primes.slice(0,8).map(p=>root(p,2));
 return new Uint32Array(primes.map(p=>root(p,3)));
}
const rotr=(x:number,n:number)=>x>>>n|x<<(32-n);
export function sha256Hex(s:string):string{
 K??=constants();
 const bytes=new TextEncoder().encode(s),n=bytes.length,words=(n+72>>6)<<4,m=new Uint32Array(words),w=new Uint32Array(64),h=new Uint32Array(H0);
 for(let i=0;i<n;i++)m[i>>2]|=bytes[i]<<(24-(i&3)*8);
 m[n>>2]|=0x80<<(24-(n&3)*8);
 // The message length in bits, big-endian in the last two words.
 m[words-2]=Math.floor(n/0x20000000);m[words-1]=n<<3;
 for(let o=0;o<words;o+=16){
  for(let t=0;t<64;t++){
   if(t<16)w[t]=m[o+t];
   else{const a=w[t-15],b=w[t-2];w[t]=(rotr(a,7)^rotr(a,18)^a>>>3)+w[t-7]+(rotr(b,17)^rotr(b,19)^b>>>10)+w[t-16];}
  }
  let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],k=h[7];
  for(let t=0;t<64;t++){
   const t1=k+(rotr(e,6)^rotr(e,11)^rotr(e,25))+(e&f^~e&g)+K![t]+w[t]|0,t2=(rotr(a,2)^rotr(a,13)^rotr(a,22))+(a&b^a&c^b&c)|0;
   k=g;g=f;f=e;e=d+t1|0;d=c;c=b;b=a;a=t1+t2|0;
  }
  h[0]+=a;h[1]+=b;h[2]+=c;h[3]+=d;h[4]+=e;h[5]+=f;h[6]+=g;h[7]+=k;
 }
 let out='';for(const x of h)out+=x.toString(16).padStart(8,'0');
 return out;
}
