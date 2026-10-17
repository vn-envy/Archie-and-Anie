import {CS_ID,ShapeError,type CsId} from './types.ts';
/** The one serialisation a shape id is computed from (D5): keys sorted at every level, no whitespace, numbers as JS
 *  String(n), arrays in order. Anything JSON would silently change or drop throws instead: a non-finite number,
 *  undefined (as a value or an array item), a function, symbol or bigint, a cycle, and any object that is not a
 *  plain one (a Date, a Map, a class instance, an object with symbol keys). */
export function canonicalJson(v:unknown):string{
 const seen=new Set<object>();
 const write=(x:unknown,at:string):string=>{
  if(x===null)return 'null';
  switch(typeof x){
   case 'boolean':return x?'true':'false';
   case 'string':return JSON.stringify(x);
   case 'number':if(!Number.isFinite(x))throw new TypeError(`canonicalJson: ${at} is not a finite number.`);return String(x);
   case 'object':break;
   default:throw new TypeError(`canonicalJson: ${at} is ${typeof x}, which JSON cannot hold.`);
  }
  const o=x as object;
  if(seen.has(o))throw new TypeError(`canonicalJson: ${at} refers back to itself.`);
  seen.add(o);
  let out:string;
  if(Array.isArray(o)){
   const items:string[]=[];for(let i=0;i<o.length;i++)items.push(write(o[i],`${at}[${i}]`));
   out=`[${items.join(',')}]`;
  }else{
   const proto=Object.getPrototypeOf(o);
   if(proto!==Object.prototype&&proto!==null||Object.getOwnPropertySymbols(o).length)throw new TypeError(`canonicalJson: ${at} is not a plain object.`);
   const rec=o as Record<string,unknown>;
   out=`{${Object.keys(rec).sort().map(k=>`${JSON.stringify(k)}:${write(rec[k],`${at}.${k}`)}`).join(',')}}`;
  }
  seen.delete(o);
  return out;
 };
 return write(v,'value');
}
/** `cs_` + the first 12 hex digits of the canonical text's sha256. The hash is passed in: ids are made at build and
 *  test time in Node (scripts/lib/shape-hash.ts), and no request path hashes anything. */
export function csIdOf(canonical:string,sha256Hex:(s:string)=>string):CsId{
 const id=`cs_${sha256Hex(canonical).slice(0,12)}`;
 if(!CS_ID.test(id))throw new ShapeError('csIdOf: the hash must be lower-case hex.');
 return id as CsId;
}
