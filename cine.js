/* Filmati che seguono lo scorrimento. I fotogrammi sono un video compresso (uno intero ogni 8) che il browser apre con la scheda video;
   restano pronti solo quelli vicini. Sui computer lenti passa da solo alla versione leggera. Senza WebCodecs la pagina usa le immagini singole. */
{const G=8,CODEC=[['h264','avc1.640028'],['vp9','vp09.00.40.08']],nav=navigator;
let scelto;const codec=()=>scelto||=(async()=>{if(!self.VideoDecoder||!self.createImageBitmap)return null;
 for(const acc of['prefer-hardware','no-preference'])for(const[n,c]of CODEC){const cfg={codec:c,codedWidth:1440,codedHeight:810,hardwareAcceleration:acc,optimizeForLatency:true};try{if((await VideoDecoder.isConfigSupported(cfg)).supported)return[n,cfg]}catch{}}return null})();
let lento=(nav.deviceMemory||8)<=2||(nav.hardwareConcurrency||4)<=2||!!nav.connection?.saveData;
/* cine(quanti fotogrammi, passo tra i fotogrammi in unita' della pagina, {pronto, anello, misura}) */
self.cine=(N,passo,{pronto,anello,misura})=>{const NG=Math.ceil(N/G);let url,dec,F=null,B,M=new Map,volo=new Map,gen=0,ora=0,dir=1,tempi=[],rotto=false,leggero=lento,cfg;
 const chiudi=()=>{for(const m of M.values())m.close();M.clear();volo.clear();try{dec&&dec.state!=='closed'&&dec.close()}catch{}dec=null};
 const dist=(i,j)=>{const d=Math.abs(i-j);return anello?Math.min(d,NG-d):d};
 const fallito=()=>{if(rotto)return;rotto=true;gen++;chiudi();url.senza()};
 const nuovo=g=>{dec=new VideoDecoder({output:f=>{if(g!==gen)return f.close();const i=f.timestamp;createImageBitmap(f).then(m=>{f.close();if(g!==gen||M.has(i))return m.close();M.set(i,m);pronto()},()=>{f.close();if(g===gen)fallito()})},error:()=>{if(g===gen)fallito()}});dec.configure(cfg)};
 const arrivato=k=>F&&F[Math.min(N,(k+1)*G)]<=B.n,gruppo=k=>{const a=k*G,z=Math.min(N,a+G);for(let i=a;i<z;i++)if(!M.has(i))return false;return true};
 const apri=k=>{const g=gen,t=performance.now(),solo=volo.size===0;volo.set(k,1);for(let i=k*G,z=Math.min(N,i+G);i<z;i++)dec.decode(new EncodedVideoChunk({type:i%G?'delta':'key',timestamp:i,data:B.d.subarray(F[i],F[i+1])}));
  dec.flush().then(()=>{if(g!==gen)return;setTimeout(()=>{if(g===gen){volo.delete(k);cura()}},0);if(solo){tempi.push(performance.now()-t);if(tempi.length>=3&&!leggero){const o=[...tempi].sort((a,b)=>a-b)[tempi.length>>1];if(o>85){leggero=lento=true;carica()}tempi=tempi.slice(-9)}}},()=>{})};
 const cura=()=>{if(!dec||dec.state!=='configured')return;const c=Math.floor(ora/G),v=[c,c+dir,c-dir,c+2*dir];
  for(const[i,m]of M)if(dist(Math.floor(i/G),c)>2){m.close();M.delete(i)}
  for(let k of v){if(volo.size>=2)break;if(anello)k=(k+NG)%NG;if(k>=0&&k<NG&&!volo.has(k)&&arrivato(k)&&!gruppo(k))apri(k)}};
 const carica=async()=>{const g=++gen;chiudi();F=null;tempi=[];const x=await codec();if(g!==gen)return;if(!x)return fallito();cfg=x[1];misura&&misura(leggero);
  try{const r=await fetch(`${url.video}${leggero?'-s':''}.${x[0]}.bin`);if(!r.ok)throw 0;if(g!==gen)return;const R=r.body.getReader();B={d:new Uint8Array(1<<20),n:0};nuovo(g);
   for(;;){const{done,value}=await R.read();if(g!==gen){R.cancel();return}if(done)break;if(B.n+value.length>B.d.length){const y=new Uint8Array(Math.max(B.d.length*2,B.n+value.length));y.set(B.d.subarray(0,B.n));B.d=y}B.d.set(value,B.n);B.n+=value.length;
    if(!F&&B.n>4*N+4){const h=new DataView(B.d.buffer);if(h.getUint32(0,true)!==N)throw 0;F=[4*N+4];for(let i=0;i<N;i++)F.push(F[i]+h.getUint32(4+4*i,true))}cura()}}catch{if(g===gen)fallito()}};
 return{get leggero(){return leggero},carica(u){url=u;rotto=false;carica()},libera(){gen++;chiudi()},pronta:()=>M.size>4,
  /* t in unita' della pagina; torna [fotogramma, immagine] del piu' vicino gia' aperto */
  vicino(t){const n=Math.round(t/passo),i=anello?(n%N+N)%N:Math.min(N-1,Math.max(0,n));if(i!==ora){const d=i-ora;dir=(anello&&Math.abs(d)>N/2?-d:d)>0?1:-1;ora=i}cura();
   for(let d=0;d<=N;d++)for(const j of[i-d,i+d]){const k=anello?(j+N)%N:j,m=M.get(k);if(m)return[k,m]}return[-1,null]}}}}
