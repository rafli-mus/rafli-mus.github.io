// HoWhy Hologram — dipindah dari skrip inline hologram.html agar CSP halaman ini tidak butuh 'unsafe-inline'.
const cv=document.getElementById('c'),ctx=cv.getContext('2d'),$=id=>document.getElementById(id);
// ===== HOLOGRAM PROSEDURAL — gambar asli HoWhy (public/hologram-howhy.webp) yang dihidupkan dengan kode =====
// Koordinat di IMG = piksel pada gambar sumber (480x470). Ganti gambar? Sesuaikan titik-titik ini.
const IMG={src:'hologram-howhy.webp',w:480,h:470,head:{x:248,y:190},face:{x:248,y:212},core:{x:246,y:440},neckY:312,
  faceBox:{x0:158,x1:340,y0:120,y1:292},wave:38};
let QS=1,ema=16,fc=0,W,H,DPR,bl=[],state='standby',amp=.25,env=0,envC=0,envB=0,prevEnv=0,lastRip=0,hist=[],rec,agent='',px=.5,py=.5,rip=[],micLevel=0,an,anBuf,sp={on:false,text:'',pos:0,t0:0,cps:13},T0=performance.now(),last=T0;
let FP=[],spawnAcc=0,lastT=0,FMC=null; // partikel api/aura yang keluar dari kepala
let CORE=null,img=null,srcC=null,tmpC=null,LYR=null,LYG=null,PS=1,IS=1,IX=0,IY=0,STARS=[],SPK=[],assembled=false,lastThinkRip=0,sway=0,nodS=0;
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mkC=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(8,w|0);c.height=Math.max(8,h|0);return c};
const R=Math.random,TOFF=+(new URLSearchParams(HW.search()).get('t')||0),TENV=new URLSearchParams(HW.search()).get('env'),TFZ=new URLSearchParams(HW.search()).has('freeze'); // ?t=detik untuk uji tampilan
// ===== INTRO: partikel terbang dari kiri bawah, meliuk, lalu menyusun sosok (seperti video) =====
const INTRO={dur:4.6,count:9000};let EDGE=[],SD=[],sdAcc=0,IP=null,IPN=0,MK=null,MKG=null,BLOB=null,introDone=false;
function buildIntro(){const c=mkC(IMG.w,IMG.h),g=c.getContext('2d');g.drawImage(img,0,0,IMG.w,IMG.h);const d=g.getImageData(0,0,IMG.w,IMG.h).data,cand=[];
  for(let y=0;y<IMG.h;y+=1)for(let x=0;x<IMG.w;x+=1){const i=(y*IMG.w+x)*4,l=Math.max(d[i],d[i+1],d[i+2]);if(l>38)cand.push(x,y,l)}
  // tepi luar siluet per baris (untuk debu yang melayang di kiri-kanan)
  EDGE=[];for(let y=150;y<IMG.h-12;y+=2){let L=-1,Rr=-1;for(let x=0;x<IMG.w;x++){const i=(y*IMG.w+x)*4;if(Math.max(d[i],d[i+1],d[i+2])>95){if(L<0)L=x;Rr=x}}
    if(L>=0){const cl0=(x)=>{const i=(y*IMG.w+x)*4;return d[i]<<16|d[i+1]<<8|d[i+2]};EDGE.push([L,y,-1,cl0(L)],[Rr,y,1,cl0(Rr)])}}
  // titik inti di dada: sama persis dengan inti biru yang berdenyut (IMG.core)
  CORE={x:IMG.core.x,y:IMG.core.y};
  const n=Math.min(INTRO.count,cand.length/3|0);IP=new Float32Array(n*12);IPN=n;const far=Math.hypot(IMG.w,IMG.h)*.8;
  for(let k=0;k<n;k++){const j=(R()*cand.length/3|0)*3,x=cand[j]+R()-.5,y=cand[j+1]+R()-.5,i=((cand[j+1]|0)*IMG.w+(cand[j]|0))*4,o=k*12;
    const xn=x/IMG.w,yn=y/IMG.h,face=Math.hypot((x-IMG.face.x)/70,(y-IMG.face.y)/80)<1;
    // urutan datang seperti versi awal: kiri & bawah dulu, wajah di tengah, sisi kanan terakhir
    void far;const ord=cl(.55*xn+.3*(1-yn)*(xn<.5?.4:1)+(face?.12:0)+(R()-.5)*.3,0,1);
    IP[o]=x;IP[o+1]=y;IP[o+2]=.15+ord*2.3;IP[o+3]=1.05+R()*.75;              // target, mulai, lama terbang
    IP[o+4]=CORE.x+(R()-.5)*8;IP[o+5]=CORE.y+(R()-.5)*8;                      // titik awal: inti biru di dada
    // lintasan hampir lurus: dari titik dada langsung ke posisinya (tanpa berayun)
    IP[o+6]=CORE.x+(x-CORE.x)*.33;IP[o+7]=CORE.y+(y-CORE.y)*.33;
    IP[o+8]=CORE.x+(x-CORE.x)*.7;IP[o+9]=CORE.y+(y-CORE.y)*.7;
    IP[o+10]=d[i]<<16|d[i+1]<<8|d[i+2];IP[o+11]=0}}                            // warna asli, sudah mendarat?
function drawIntro(t){if(!IP)return;
  // titik inti di dada digambar oleh render utama (menyala terus sejak awal), di sini cukup kepingannya
  const bz=(a,b,c,e,u)=>{const v=1-u;return v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*e};
  MKG.globalCompositeOperation='source-over';const ps=Math.max(1,IS*1.1);ctx.globalCompositeOperation='lighter';
  for(let k=0;k<IPN;k+=QS){const o=k*12,u0=(t-IP[o+2])/IP[o+3];if(u0<0)continue;
    if(u0>=1){if(!IP[o+11]){IP[o+11]=1;const[sx,sy]=toScr(IP[o],IP[o+1],t),r=IS*7;MKG.globalAlpha=.55;MKG.drawImage(BLOB,sx-r,sy-r,r*2,r*2)}
      const fa=1-(u0-1)*IP[o+3]/.5;if(fa<=0)continue;const[sx,sy]=toScr(IP[o],IP[o+1],t);const c=IP[o+10];ctx.globalAlpha=fa*.3;ctx.fillStyle='rgb('+(c>>16&255)+','+(c>>8&255)+','+(c&255)+')';ctx.fillRect(sx-ps/2,sy-ps/2,ps,ps);continue}
    const u=1-Math.pow(1-u0,2.2),x=bz(IP[o+4],IP[o+6],IP[o+8],IP[o],u)+0,y=bz(IP[o+5],IP[o+7],IP[o+9],IP[o+1],u)+0;
    const[sx,sy]=toScr(x,y,t),c=IP[o+10];
    // warna asli piksel hologram, sedikit diredam agar sama terangnya dengan garis gambar
    ctx.globalAlpha=.42+.2*u;ctx.fillStyle='rgb('+(c>>16&255)+','+(c>>8&255)+','+(c&255)+')';const s=ps*(1.15-.25*u);ctx.fillRect(sx-s/2,sy-s/2,s,s)}
  ctx.globalCompositeOperation='lighter'}
const HL=null; // tanpa layar loading: hologram langsung tersusun
let hlDone=false;const hlT0=performance.now();function hideGate(){if(hlDone||!HL)return;hlDone=true;setTimeout(()=>HL.done(),Math.max(0,700-(performance.now()-hlT0)))}setTimeout(hideGate,8000);
function load(){const i=new Image();i.onerror=hideGate;i.onload=()=>{img=i;prep();setTimeout(hideGate,350);try{buildIntro()}catch(e){console.warn('intro dilewati:',e.message);introDone=true}};i.src=IMG.src}
function prep(){if(!img)return;PS=Math.min(DPR,2);srcC=mkC(IMG.w*IS*PS,IMG.h*IS*PS);const g=srcC.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(img,0,0,srcC.width,srcC.height);tmpC=mkC(srcC.width,srcC.height)}
function layout(){
  DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);
  const BOT=W<760?150:78; // ruang untuk kolom prompt di bawah
  IS=Math.min((H-84-BOT)/IMG.h,W*.96/IMG.w);IX=W/2-IMG.head.x*IS;IY=Math.min(80,H-BOT-IMG.h*IS-4);
  bl=[2,4,8].map(d=>mkC(cv.width/d,cv.height/d));LYR=mkC(cv.width,cv.height);LYG=LYR.getContext('2d');LYG.setTransform(DPR,0,0,DPR,0,0);
  {const prev=MK;MK=mkC(cv.width,cv.height);MKG=MK.getContext('2d');MKG.setTransform(DPR,0,0,DPR,0,0);if(prev)MKG.drawImage(prev,0,0,W,H)}
  if(!BLOB){BLOB=mkC(64,64);const bg=BLOB.getContext('2d'),gr=bg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');bg.fillStyle=gr;bg.fillRect(0,0,64,64)}
  STARS=Array.from({length:Math.round(W*H/7000)},()=>[R()*W,R()*H,R()*1.3+.3,R()*6.283]);
  // percikan tambahan yang naik dari kepala & bahu (koordinat gambar)
  SPK=Array.from({length:120},(_,k)=>{const head=false,a=-Math.PI*(R()*1.1-.05),r=head?95+R()*40:0;
    return head?[IMG.head.x+Math.cos(a)*r*.95,IMG.head.y-10-Math.sin(a)*r*1.15,R(),.15+R()*.4,20+R()*70]:[IMG.head.x+(R()<.5?-1:1)*(70+R()*150),330+R()*40,R(),.1+R()*.3,10+R()*30]});
  const st=$('status').style;st.left=(IX+(IMG.head.x+150)*IS)+'px';st.top=(IY+110*IS)+'px';st.visibility=IX+(IMG.head.x+150)*IS+170>W?'hidden':'visible';
  prep()}
function ripple(t){if(t-lastRip>.12){rip.push(t);lastRip=t;if(rip.length>8)rip.shift()}}
// pergeseran per baris gambar: kepala menoleh/mengangguk, badan bernapas (semua dalam px layar)
function rowOff(yi,t){
  const wh=1-ss(IMG.neckY-40,IMG.neckY+15,yi),wt=1-wh,Wi=IMG.w*IS,Hi=IMG.h*IS,b=Math.sin(t*1.25)*(1+amp);
  return{dx:wh*sway*Wi*(1-.35*yi/IMG.neckY),dy:wh*nodS*Hi-wt*b*.0022*Hi*ss(IMG.neckY,IMG.h,yi),sc:1+wt*.004*b}}
function toScr(xi,yi,t){const o=rowOff(yi,t);return[IX+o.dx+IMG.w*IS*(1-o.sc)/2+xi*IS*o.sc,IY+yi*IS+o.dy]}
function glow(x,y,r,stops){const g=ctx.createRadialGradient(x,y,0,x,y,r);for(const [o,c] of stops)g.addColorStop(o,c);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function frame(now){
  const t=TFZ?TOFF:(now-T0)/1000+TOFF;ema+=((now-last)-ema)*.05;last=now;if(++fc%90===0&&ema>30&&QS<3)QS++;
  // --- penggerak cahaya: ucapan AI / suara mic / berpikir / diam ---
  let tg;
  if(sp.on){const pos=sp.pos+(now-sp.t0)/1000*sp.cps,i=cl(pos|0,0,sp.text.length-1);tg=charE(sp.text[i])*(.8+.2*Math.sin(pos*5.3))}
  else if(au.on&&anOut){anOut.getByteTimeDomainData(outBuf);let q=0;for(const v of outBuf){const d=(v-128)/128;q+=d*d}tg=Math.min(1,Math.sqrt(q/outBuf.length)*4.5)}
  else if(state==='listening'){micTick();tg=micLevel*1.5}
  else if(state==='thinking')tg=.25+.2*Math.sin(t*6);
  else tg=.08+.04*Math.sin(t*1.7);
  if(TENV!==null)tg=+TENV;tg=cl(tg,0,1);prevEnv=env;env+=(tg-env)*(tg>env?.55:.2);envC+=(env-envC)*.12;envB+=(envC-envB)*.1;
  if(env>.55&&prevEnv<=.55)ripple(t);
  if(state==='thinking'&&t-lastThinkRip>.7){rip.push(t);lastThinkRip=t;if(rip.length>8)rip.shift()}
  amp+=({standby:.25,listening:.45,thinking:.8,speaking:.55+.5*env}[state]-amp)*.06;
  const P=ss(.2,INTRO.dur,t);
  if(!assembled){$('status').textContent='ASSEMBLING... '+Math.round(P*100)+'%';if(P>=1){assembled=true;setState(state);if(window.onAssembled)onAssembled()}}
  // pose kepala (pecahan lebar/tinggi gambar)
  sway+=((Math.sin(t*.55)*.005+Math.sin(t*1.3)*.0015+(px-.5)*.012+env*Math.sin(t*9)*.0015)-sway)*.08;
  nodS+=((Math.sin(t*.9+1)*.0025+(py-.5)*.004+env*Math.sin(t*11)*.002)-nodS)*.08;
  const ph7=t%7/7,flick=t<INTRO.dur+2.5?1:(ph7>.61&&ph7<.616?.78:ph7>.624&&ph7<.63?.9:1);
  // --- latar ---
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  const [HX,HY]=toScr(IMG.head.x,IMG.head.y,t);
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='lighter';ctx.fillStyle='#5fb4ff';
  // lingkaran tipis mengalir keluar di belakang kepala
  if(srcC){
    const sw=srcC.width,sh=srcC.height,k=IS*PS,tc=tmpC.getContext('2d');
    // tahap 1: garis wajah bergelombang (kolom digeser naik-turun)
    tc.globalCompositeOperation='copy';tc.drawImage(srcC,0,0);tc.globalCompositeOperation='source-over';
    {const B=IMG.faceBox,x0=B.x0*k|0,x1=B.x1*k|0,y0=B.y0*k|0,y1=B.y1*k|0,cw=[2,3,5][QS-1]*PS,A=(.3+3*env+(state==="thinking"?.8:0))*IS*PS,wl=IMG.wave*k;
      tc.clearRect(x0,y0,x1-x0,y1-y0);
      const bh=Math.max(6,(y1-y0)/16|0),cw2=cw*1.5;
      for(let y=y0;y<y1;y+=bh){const hb=Math.min(bh,y1-y),wv=Math.sin(Math.PI*((y+hb/2-y0)/(y1-y0)))**1.2;
        for(let x=x0;x<x1;x+=cw2){const xn=(x-x0)/(x1-x0),w=Math.sin(Math.PI*xn)**1.5,dy=w*wv*A*(Math.sin(x/wl*6.283-t*3.2)+.4*Math.sin(x/wl*13-t*5.1));
          tc.drawImage(srcC,x,y,cw2,hb,x,y+dy,cw2+.5,hb+.8)}}}
    // tahap 1b: aura di atas kepala meliuk seperti nyala api (makin ke atas makin bergerak)
    {const y1=108*k|0,x0=105*k|0,x1=395*k|0,bh=Math.max(4,y1/14|0),cw=[6,8,12][QS-1]*PS,fa=(1.6+2.2*env)*k;
      tc.clearRect(x0,0,x1-x0,y1);
      for(let y=0;y<y1;y+=bh){const hb=Math.min(bh,y1-y),yn=(y+hb/2)/y1,wv=Math.pow(1-yn,1.2);
        for(let x=x0;x<x1;x+=cw){const xi=x/k,n=Math.sin(xi*.085+t*2.2)+.6*Math.sin(xi*.21-t*3.4+yn*4)+.35*Math.sin(xi*.47+t*5.6+yn*9);
          const dy=-wv*fa*(.55+.45*n),dx=wv*1.1*k*Math.sin(t*1.5+yn*6+xi*.045),st=1+wv*.07*n;
          tc.drawImage(srcC,x,y,cw,hb,x+dx,y+dy,cw+.6,hb*st+1)}}}
    // tahap 2: baris-baris ke layar dengan gerak kepala + napas; intro menyapu dari atas
    // (irisan digambar ke lapisan terpisah dulu agar tumpang-tindihnya tidak jadi dobel terang)
    const rh=[2,3,5][QS-1]*PS,rev=P*(sh+40*k);LYG.globalCompositeOperation='copy';LYG.globalAlpha=1;LYG.fillStyle='rgba(0,0,0,0)';LYG.fillRect(0,0,W,H);LYG.globalCompositeOperation='source-over';
    for(let y=0;y<sh;y+=rh){const yi=(y+rh/2)/k,o=rowOff(yi,t),dw=IMG.w*IS*o.sc;
      LYG.globalAlpha=1;LYG.drawImage(tmpC,0,y,sw,rh,IX+o.dx+(IMG.w*IS-dw)/2,IY+y/PS+o.dy,dw,rh/PS+.6)}
    if(!introDone){const end=ss(INTRO.dur-.6,INTRO.dur+.3,t);if(end>0){MKG.globalCompositeOperation='source-over';MKG.globalAlpha=end*.25;MKG.fillStyle='#000';MKG.fillRect(0,0,W,H)}
      if(t>INTRO.dur+.25){MKG.globalAlpha=1;MKG.fillStyle='#000';MKG.fillRect(0,0,W,H)}if(t>INTRO.dur+.35)introDone=true;else{LYG.save();LYG.setTransform(1,0,0,1,0,0);LYG.globalCompositeOperation='destination-in';LYG.globalAlpha=1;LYG.drawImage(MK,0,0);LYG.restore()}}
    ctx.globalAlpha=flick;ctx.drawImage(LYR,0,0,W,H);
    if(!introDone)drawIntro(t);
    // sapuan energi: pita terang turun pelan
    if(introDone){const bH=.22,bc=((t*.18)%1)*(1+2*bH)-bH,n=10;for(let j=0;j<n;j++){const yn=bc-bH/2+j/n*bH;if(yn<0||yn>1)continue;const y=yn*sh,yi=yn*IMG.h,o=rowOff(yi,t),dw=IMG.w*IS*o.sc;
      ctx.globalAlpha=Math.sin(j/n*Math.PI)*.1*P*flick*ss(INTRO.dur+.3,INTRO.dur+2.3,t);ctx.drawImage(tmpC,0,y,sw,sh*bH/n+1,IX+o.dx+(IMG.w*IS-dw)/2,IY+y/PS+o.dy,dw,IMG.h*IS*bH/n+.6)}}
    // wajah ikut menyala saat bicara
    if(introDone&&env>.12){const B=IMG.faceBox,o=rowOff(IMG.face.y,t),bw=(B.x1-B.x0)*k,bh=(B.y1-B.y0)*k;
      if(!FMC||FMC.width!==(bw|0)||FMC.height!==(bh|0)){FMC=mkC(bw,bh)}const fg=FMC.getContext('2d');
      fg.globalCompositeOperation='copy';fg.drawImage(tmpC,B.x0*k,B.y0*k,bw,bh,0,0,FMC.width,FMC.height);
      fg.globalCompositeOperation='destination-in';fg.save();fg.translate(FMC.width/2,FMC.height*.52);fg.scale(1,FMC.height/FMC.width*1.05);
      const mg=fg.createRadialGradient(0,0,0,0,0,FMC.width*.5);mg.addColorStop(0,'rgba(0,0,0,1)');mg.addColorStop(.55,'rgba(0,0,0,.85)');mg.addColorStop(1,'rgba(0,0,0,0)');fg.fillStyle=mg;fg.fillRect(-FMC.width,-FMC.width,FMC.width*2,FMC.width*2);fg.restore();
      ctx.globalAlpha=(env-.12)*.6*flick;ctx.drawImage(FMC,IX+o.dx+B.x0*IS,IY+B.y0*IS+o.dy,(B.x1-B.x0)*IS,(B.y1-B.y0)*IS)}
  }else{ctx.globalAlpha=1;ctx.fillStyle='#4a7a9a';ctx.font='13px ui-monospace,monospace';ctx.textAlign='center';ctx.fillText('MEMUAT HOLOGRAM…',W/2,H/2)}
  // cahaya oranye wajah berdenyut
  const [FX,FY]=toScr(IMG.face.x,IMG.face.y,t),fa=cl(.08+.06*Math.sin(t*2.6)+.65*env,0,1)*flick*P;
  ctx.globalAlpha=1;glow(FX,FY,IS*95*(1+.3*env),[[0,`rgba(255,150,45,${.35*fa})`],[.6,`rgba(255,100,20,${.1*fa})`],[1,'rgba(255,80,0,0)']]);
  if(env>.3)glow(FX,FY,IS*30*(1+env),[[0,`rgba(255,240,200,${(env-.3)*.6})`],[1,'rgba(255,200,120,0)']]);
  // riak cahaya dari wajah
  // percikan naik dari kepala & bahu
  ctx.fillStyle='#86d6ff';const s0=Math.max(1,IS*1.6);
  for(let n=0;n<SPK.length;n+=QS){const p=SPK[n],f=(t*p[3]+p[2])%1,a=Math.pow(Math.sin(f*Math.PI),.8)*(.4+.4*Math.sin(t*6+p[2]*50))*(.6+.6*env)*P;if(a<.05)continue;
    const [x,y]=toScr(p[0]+6*Math.sin(t*.8+p[2]*30)*f,p[1]-f*p[4],t);ctx.globalAlpha=a*flick;const s=s0*(.5+p[2]);ctx.fillRect(x-s/2,y-s/2,s,s)}
  // api/aura energi: percikan keluar dari pinggiran kepala, naik meliuk dengan ekor, lalu memudar
  {const dt=Math.min(.05,Math.max(0,t-lastT));lastT=t;spawnAcc+=(40+110*env+(state==='thinking'?30:0))*P*dt/QS;
    while(spawnAcc>=1&&FP.length<1500){spawnAcc--;const g=(R()+R()+R()-1.5)/1.5,a=-Math.PI/2+g*1.45,ex=Math.cos(a),ey=Math.sin(a),top=Math.max(0,-ey),sp=2+R()*6;
      FP.push({x:IMG.head.x+ex*(86+R()*6),y:IMG.head.y-2+ey*(118+R()*6),vx:ex*sp+(R()-.5)*6,vy:ey*sp*.5-(4+R()*13)*(.3+top),l:0,m:.7+R()*1.4*(.4+top),s:.5+R()*1,ph:R()*6.283,w:R()<.06})}
    if(spawnAcc>5)spawnAcc=5;ctx.lineCap='round';
    for(let i=FP.length-1;i>=0;i--){const p=FP[i];p.l+=dt;if(p.l>p.m){FP[i]=FP[FP.length-1];FP.pop();continue}
      p.vx+=Math.sin(p.y*.06+t*2.3+p.ph)*9*dt;p.vy-=3*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
      const f=p.l/p.m,a=(f<.12?f/.12:1-(f-.12)/.88)*(.6+.4*Math.sin(t*7+p.ph))*(.5+.4*env);if(a<.03)continue;
      const [x1,y1]=toScr(p.x,p.y,t),[x0,y0]=toScr(p.x-p.vx*.04,p.y-p.vy*.04,t);
      ctx.globalAlpha=a*flick;ctx.strokeStyle=p.w?'#e8f9ff':p.ph<3.1?'#5cc6ff':'#2f97ff';ctx.lineWidth=Math.max(.8,p.s*IS*.5*(1-.4*f));
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
    const [TX,TY]=toScr(IMG.head.x,62,t);ctx.globalAlpha=1;glow(TX,TY,IS*70,[[0,`rgba(60,160,255,${(.04+.03*Math.sin(t*2.1)+.06*env)*P})`],[1,'rgba(40,120,255,0)']])}
  // debu hidup di kiri & kanan kepala/bahu: melayang keluar pelan, berkelip, memudar
  if(EDGE.length){const dt=Math.min(.05,Math.max(0,t-(SD.t||t)));SD.t=t;sdAcc+=(80+60*env)*dt*P/QS;
    while(sdAcc>=1&&SD.length<350){sdAcc--;const e=EDGE[R()*EDGE.length|0],out=Math.pow(R(),1.6)*26;
      SD.push({x:e[0]+e[2]*(2+out),y:e[1]+(R()-.5)*3,vx:e[2]*(2+R()*7),vy:-(1+R()*5),l:0,m:1.2+R()*2.4,c:e[3],ph:R()*6.283,s:.5+R()*.9})}
    if(sdAcc>3)sdAcc=3;
    for(let i=SD.length-1;i>=0;i--){const p=SD[i];p.l+=dt;if(p.l>p.m){SD[i]=SD[SD.length-1];SD.pop();continue}
      p.x+=(p.vx+2.5*Math.sin(t*1.7+p.ph))*dt;p.y+=p.vy*dt;
      const f=p.l/p.m,a=Math.sin(f*Math.PI)*(.45+.4*Math.sin(t*6+p.ph*3));if(a<.04)continue;
      const[x,y]=toScr(p.x,p.y,t),c=p.c,sz=Math.max(1,IS*1.4*p.s);ctx.globalAlpha=a*.65*flick;
      ctx.fillStyle='rgb('+Math.max(60,c>>16&255)+','+Math.max(150,c>>8&255)+','+Math.max(220,c&255)+')';ctx.fillRect(x-sz/2,y-sz/2,sz,sz)}}
  // inti dada berdenyut
  const [KX,KY]=toScr(IMG.core.x,IMG.core.y,t),Rc=IS*16*(1+.15*Math.sin(t*3.9)+1.1*envC),ca=ss(0,.25,t);ctx.globalAlpha=1; // inti dada menyala terus sejak awal (tanpa jeda), juga selama intro
  glow(KX,KY,Rc*3,[[0,`rgba(60,170,255,${(.15+.2*envC)*ca})`],[1,'rgba(0,120,255,0)']]);
  glow(KX,KY,Rc,[[0,`rgba(255,255,255,${(.5+.4*envC)*ca})`],[.35,`rgba(120,225,255,${(.3+.4*envC)*ca})`],[1,'rgba(0,160,255,0)']]);
  bloom();requestAnimationFrame(frame)}
function bloom(){let src=cv;for(const c of bl){const g=c.getContext('2d');g.globalCompositeOperation='copy';g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);src=c}
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalAlpha=.035;ctx.drawImage(bl[1],0,0,cv.width,cv.height);ctx.globalAlpha=.07;ctx.drawImage(bl[2],0,0,cv.width,cv.height);ctx.restore()}
// ===== energi ucapan: tiap huruf punya "bukaan" (vokal terang, konsonan redup, jeda saat tanda baca) =====
const VOW={a:1,o:.9,e:.7,u:.65,i:.55};
function charE(c){c=(c||' ').toLowerCase();if(VOW[c])return VOW[c];if(/[.,!?;:…]/.test(c))return 0;if(c===' ')return .12;if(/[bpmfv]/.test(c))return .2;return .38}
// ===== mesin suara =====
let AC,anOut,outBuf,curSrc,ttsOn=false,au={on:false};
const getAC=()=>{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();anOut=AC.createAnalyser();anOut.fftSize=512;anOut.connect(AC.destination);outBuf=new Uint8Array(anOut.fftSize)}return AC};
fetch('/api/v1/auth/session',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{const p=j&&j.user&&j.user.permissions;if(Array.isArray(p)&&p.includes('dashboard.admin'))HW.hard('/admin')}).catch(()=>{});
fetch('/api/health').then(r=>r.json()).then(d=>{if(window.HoWhyI18n){if(d.user&&d.user.locale)HoWhyI18n.set(d.user.locale,{source:'account'});else if(!d.user)HoWhyI18n.signedOut({reload:true})}ttsOn=!!d.tts;sttOn=!!d.stt;userName=(d.user&&d.user.name)||'';mustVerify=!!(d.user&&d.user.mustVerify);userEmail=(d.user&&d.user.email)||'';userLocale=(d.user&&d.user.locale)||'';if(d.auth)loadConv();if(assembled)onAssembled();fillVoices();if(!d.auth){$('dash').textContent='Masuk';$('dash').href='/login?next=/hologram';addMsg('a','Masuk dulu untuk mengobrol dengan HoWhy. Tekan tombol Masuk di kanan atas.')}}).catch(()=>fillVoices());
const MALE=/andika|ardi|guy|christopher|eric|davis|ryan|brian|george|james|daniel|david|mark|thomas|arthur|rishi|male|pria|liam|connor|roger|steffan|alloy|onyx/i;
const FEMALE=/gadis|female|wanita|zira|jenny|aria|samantha|sara|emma|michelle|ana|susan|hazel|libby|sonia|natasha|karen|victoria|moira|google bahasa/i;
let selectedVoice=null;
function voicesFor(){
  return window.speechSynthesis?.getVoices()||[];
}
function pickVoice(){
  const voices=voicesFor();
  if(selectedVoice&&voices.some(voice=>voice.name===selectedVoice.name&&voice.lang===selectedVoice.lang))return selectedVoice;
  selectedVoice=voices.map(voice=>({voice,score:(MALE.test(voice.name)?16:0)+(/natural|online/i.test(voice.name)?2:0)-(FEMALE.test(voice.name)?20:0)+(voice.lang.toLowerCase().startsWith('id')?8:0)+(voice.localService?0:1)}))
    .sort((left,right)=>right.score-left.score)[0]?.voice||null;
  return selectedVoice;
}
function fillVoices(){
  selectedVoice=null;
  pickVoice();
  $('voice-mode').textContent=ttsOn?'PRIA · DEEP':'PRIA · DEEP / BROWSER';
}
if(window.speechSynthesis)window.speechSynthesis.onvoiceschanged=fillVoices;
// ===== AI / suara =====
const cap=t=>$('cap').textContent=t;
const msgs=$('msgs');function addMsg(r,t){const d=document.createElement('div');d.className='m '+(r==='u'?'u':'a');d.textContent=t;msgs.appendChild(d);
  const el=$(r==='u'?'you':'say');el.querySelector('.txt').textContent=t;el.classList.remove('show');void el.offsetWidth;el.classList.add('show');el.scrollTop=0;el.classList.toggle('ovf',el.scrollHeight>el.clientHeight+4);saveConv();if(r==='u')$('say').classList.remove('show')}
let uid;try{uid=localStorage.getItem('howhyUid')||(crypto.randomUUID?crypto.randomUUID():String(Math.random()).slice(2));localStorage.setItem('howhyUid',uid)}catch{uid=String(Math.random()).slice(2)}
function setState(s){state=s;$('hrs').textContent={standby:'READY',listening:'LISTENING',thinking:'THINKING',speaking:'SPEAKING'}[s];$('status').textContent='STATUS: '+s.toUpperCase()+(agent&&(s==='thinking'||s==='speaking')?' · '+agent:'');$('mic').classList.toggle('on',s==='listening')}
async function initMic(){if(an)return;try{const st=await navigator.mediaDevices.getUserMedia({audio:true}),ac=getAC();an=ac.createAnalyser();an.fftSize=512;ac.createMediaStreamSource(st).connect(an);anBuf=new Uint8Array(an.fftSize)}catch{}}
function micTick(){if(!an){micLevel=0;return}an.getByteTimeDomainData(anBuf);let s=0;for(const v of anBuf){const d=(v-128)/128;s+=d*d}micLevel=Math.min(1,Math.sqrt(s/anBuf.length)*4)}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
// ===== Suara "hengggg" saat hologram muncul =====
// len = lama suara (detik), at = mulai di detik ke berapa sejak halaman dibuka (0.2 = langsung saat hologram mulai muncul).
const HENG={len:2.6,volume:.5,at:0.2};
function playHeng(){
  const ac=getAC(),now=ac.currentTime,start=now+Math.max(0,HENG.at-(performance.now()-T0)/1000),end=start+HENG.len;
  const out=ac.createGain(),lp=ac.createBiquadFilter();out.gain.value=HENG.volume;lp.type='lowpass';
  lp.frequency.setValueAtTime(400,start);lp.frequency.exponentialRampToValueAtTime(2600,end);
  const g=ac.createGain();g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(.24,end-.12);g.gain.exponentialRampToValueAtTime(.0005,end);
  lp.connect(g);g.connect(out);out.connect(ac.destination);
  for(const det of[-8,8]){const o=ac.createOscillator();o.type='sawtooth';o.detune.value=det;o.frequency.setValueAtTime(70,start);o.frequency.exponentialRampToValueAtTime(140,end);o.connect(lp);o.start(start);o.stop(end+.05)}
}
// hanya bisa bunyi bila browser mengizinkan autoplay untuk situs ini
{const ac=getAC();ac.resume().then(()=>{if(ac.state==='running')playHeng()}).catch(()=>{})}
// ===== Percakapan tersimpan di browser (per akun): tetap ada setelah halaman dimuat ulang =====
let restored=false;
const convKey=()=>'howhyConv:'+(userName||'anon');
function saveConv(){try{localStorage.setItem(convKey(),JSON.stringify({hist:hist.slice(-30),you:$('you').querySelector('.txt').textContent,say:$('say').querySelector('.txt').textContent,at:Date.now()}))}catch{}}
function loadConv(){try{const c=JSON.parse(localStorage.getItem(convKey())||'null');if(!c)return;
  if(Array.isArray(c.hist))hist=c.hist.filter(m=>m&&typeof m.content==='string'&&(m.role==='user'||m.role==='assistant'));
  for(const[id,t]of[['you',c.you],['say',c.say]])if(t){const el=$(id);el.querySelector('.txt').textContent=t;el.classList.add('show');el.classList.toggle('ovf',el.scrollHeight>el.clientHeight+4)}
  restored=!!(c.you||c.say)}catch{}}
// ===== Sapaan saat masuk: nama akun + bahasa perangkat pengguna =====
let userName='',userLocale='',greeted=false,mustVerify=false,userEmail='';
// Email belum terverifikasi: tampilkan peringatan + tombol kirim ulang, dan tahan pertanyaan/mic
function verifyMsg(){const d=document.createElement('div');d.className='m a';
  d.append('⚠ Email '+(userEmail||'kamu')+' belum terverifikasi. Buka link verifikasi di inbox (cek juga folder spam), lalu kamu bisa mengobrol dengan HoWhy. ');
  const b=document.createElement('button');b.type='button';b.className='xbtn go';b.style.marginTop='8px';b.textContent='Kirim ulang email verifikasi';
  b.onclick=async()=>{b.disabled=true;try{const tok=(await (await fetch('/api/v1/auth/csrf')).json()).csrfToken,r=await fetch('/api/v1/auth/resend-verification',{method:'POST',headers:{'x-csrf-token':tok}}),j=await r.json().catch(()=>({}));
    b.textContent=r.ok?'Terkirim — cek inbox':(j.error||'Gagal, coba lagi');if(!r.ok)setTimeout(()=>{b.disabled=false;b.textContent='Kirim ulang email verifikasi'},4000)}catch{b.disabled=false}};
  d.append(document.createElement('br'),b);msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight}
const GREET={id:'Halo, {n}.',ms:'Hai, {n}.',jv:'Sugeng rawuh, {n}.',su:'Wilujeng sumping, {n}.',en:'Hello, {n}.',ja:'こんにちは、{n}さん。',ko:'안녕하세요, {n}님.',zh:'你好，{n}。',ar:'مرحبًا، {n}.',hi:'नमस्ते, {n}.',th:'สวัสดี {n}',vi:'Xin chào, {n}.',tl:'Kumusta, {n}.',fil:'Kumusta, {n}.',es:'Hola, {n}.',pt:'Olá, {n}.',fr:'Bonjour, {n}.',de:'Hallo, {n}.',it:'Ciao, {n}.',nl:'Hallo, {n}.',ru:'Привет, {n}.',uk:'Привіт, {n}.',pl:'Cześć, {n}.',tr:'Merhaba, {n}.',sv:'Hej, {n}.',no:'Hei, {n}.',nb:'Hei, {n}.',da:'Hej, {n}.',fi:'Hei, {n}.',el:'Γεια σου, {n}.',he:'שלום, {n}.',fa:'سلام، {n}.',ur:'سلام، {n}۔',bn:'নমস্কার, {n}.',ta:'வணக்கம், {n}.',cs:'Ahoj, {n}.',ro:'Salut, {n}.',hu:'Szia, {n}.',sw:'Habari, {n}.'};
function onAssembled(){
  if(greeted||!userName)return;greeted=true;
  const lang=(userLocale||navigator.languages&&navigator.languages[0]||navigator.language||'en').toLowerCase(),base=lang.split('-')[0];
  const text=(GREET[lang]||GREET[base]||GREET.en).replace('{n}',userName);if(!restored)addMsg('a',text);if(mustVerify)verifyMsg();
  const say=()=>{if(state==='standby')speak(text)};
  // browser hanya mengizinkan suara setelah interaksi pertama: coba langsung, kalau diblokir tunggu klik/tombol pertama
  const ac=getAC();ac.resume().catch(()=>{});
  setTimeout(()=>{if(ac.state==='running')return say();
    const once=e=>{removeEventListener('pointerdown',once,true);removeEventListener('keydown',once,true);e.stopImmediatePropagation();e.preventDefault();ac.resume().finally(say)};
    addEventListener('pointerdown',once,true);addEventListener('keydown',once,true)},400)}
// ===== Mic: rekam -> server (ElevenLabs Scribe, semua bahasa terdeteksi otomatis); cadangan: pengenal suara browser =====
let sttOn=false,attach=null;
function note(t){$('status').textContent=t;setTimeout(()=>{if($('status').textContent===t)setState(state)},3500)}
function listen(){if(mustVerify)return verifyMsg();if(sttOn&&window.MediaRecorder&&navigator.mediaDevices)return listenServer();listenBrowser()}
function listenServer(){
  stopVoice();setState('listening');cap('');
  navigator.mediaDevices.getUserMedia({audio:true}).then(st=>{initMic();
    const mime=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(m=>MediaRecorder.isTypeSupported(m))||'';
    const mr=new MediaRecorder(st,mime?{mimeType:mime}:{}),chunks=[],t0=performance.now();let quiet=0,spoke=false,manual=false,timer=0;
    mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    mr.onstop=async()=>{clearInterval(timer);st.getTracks().forEach(t=>t.stop());
      if(!(spoke||(manual&&performance.now()-t0>700))||!chunks.length){setState('standby');cap('');return}
      setState('thinking');
      try{const type=(mr.mimeType||'audio/webm').split(';')[0],blob=new Blob(chunks,{type});
        const r=await fetch('/api/stt',{method:'POST',headers:{'content-type':type},body:blob}),d=await r.json().catch(()=>({}));
        // Phase 5.6 (H4): batas sementara (429 kuota/laju) atau rekaman kepanjangan (413) ditampilkan, STT server tetap dipakai;
        // galat lain tetap jatuh ke pengenal suara browser seperti sebelumnya.
        if(!r.ok){console.warn('STT server:',d.error||r.status);if(r.status!==429&&r.status!==413)sttOn=false;setState('standby');note(r.status===429||r.status===413?String(d.error||'BATAS TERCAPAI').slice(0,90).toUpperCase():'MIC SIAP · BICARA LAGI');return}
        if(d.text)ask(d.text);else{setState('standby');note('TIDAK TERDENGAR · ULANGI')}
      }catch(e){console.warn('STT:',e.message);sttOn=false;setState('standby');note('MIC SIAP · BICARA LAGI')}};
    rec={stop:(auto)=>{if(!auto)manual=true;if(mr.state!=='inactive')mr.stop()}};
    mr.start(250);
    // berhenti otomatis: diam ~1,4 detik setelah bicara, atau maksimal 30 detik
    timer=setInterval(()=>{micTick();if(micLevel>.08){spoke=true;quiet=0}else if(spoke)quiet+=100;if((spoke&&quiet>1400)||performance.now()-t0>30000)rec.stop(true)},100);
  }).catch(()=>{setState('standby');note('MIC TIDAK DIIZINKAN')});
}
function listenBrowser(){
  if(!SR){cap('Browser tidak mendukung mic. Ketik pesan di bawah.');return}
  stopVoice();rec=new SR();rec.lang=$('lang').value;rec.interimResults=true;let fin='';
  rec.onresult=e=>{let s='';for(const r of e.results)s+=r[0].transcript;cap(s);if(e.results[e.results.length-1].isFinal)fin=s};
  rec.onend=()=>{if(fin)ask(fin);else if(state==='listening'){setState('standby');cap('')}};
  rec.onerror=()=>{setState('standby')};rec.start();setState('listening');cap('');initMic()}
// Rincian (tidak dibacakan) + tombol lanjut ke HoWhy Chat untuk tugas kompleks
function showExtra(detail,handoff,question){
  const say=$('say'),txt=say.querySelector('.txt');txt.hidden=false;say.querySelectorAll('.xtra').forEach(e=>e.remove());if(!detail&&!handoff)return;
  const box=document.createElement('div');box.className='xtra';
  if(detail){const b=document.createElement('button');b.type='button';b.className='xbtn';b.textContent='Lihat rincian';const pre=document.createElement('div');pre.className='xdet';pre.textContent=detail;pre.hidden=true;
    // Rincian menggantikan jawaban di tempat yang sama, jadi tidak ada kotak tambahan yang menutupi hologram.
    b.onclick=()=>{const open=pre.hidden;pre.hidden=!open;txt.hidden=open;b.textContent=open?'Kembali ke jawaban':'Lihat rincian';say.scrollTop=0;say.classList.toggle('ovf',say.scrollHeight>say.clientHeight+4)};box.append(b,pre);
    const m=document.createElement('div');m.className='m a xm';m.textContent=detail;msgs.appendChild(m)}
  if(handoff){const a=document.createElement('a');a.className='xbtn go';a.href='/app/chat?prompt='+encodeURIComponent(String(question||'').slice(0,1500));a.textContent='Lanjutkan di HoWhy Chat →';box.append(a)}
  say.appendChild(box)}
// Bahasa mikrofon & suara browser mengikuti bahasa pesan terakhir; pilihan #lang sengaja tidak ditampilkan.
const ID_WORDS=new Set('yang dan di ke dari ini itu aku saya kamu apa kenapa bagaimana tidak nggak gak bisa ada untuk dengan dong sih kok juga sudah udah mau tolong jelaskan'.split(' '));
const EN_WORDS=new Set('the and is are was what why how you your i my to of in for with can could do does please explain this that not have'.split(' '));
function detectLang(t){
  const s=String(t||'');
  for(const[re,code]of[[/[぀-ヿ]/,'ja-JP'],[/[가-힯]/,'ko-KR'],[/[一-鿿]/,'zh-CN'],[/[؀-ۿ]/,'ar-SA'],[/[ऀ-ॿ]/,'hi-IN'],[/[฀-๿]/,'th-TH'],[/[Ѐ-ӿ]/,'ru-RU']])if(re.test(s))return code;
  const w=s.toLowerCase().match(/[a-z']+/g)||[];if(w.length<3)return null;
  const id=w.filter(x=>ID_WORDS.has(x)).length,en=w.filter(x=>EN_WORDS.has(x)).length;
  return id>en?'id-ID':en>id?'en-US':null}
async function ask(text){
  text=String(text||'').trim();if(!text&&!attach)return;
  if(mustVerify){$('in').value=text;verifyMsg();return} // pertanyaan tetap di kotak ketik
  {const l=detectLang(text);if(l)$('lang').value=l}
  let content=text,shown=text;
  if(attach){content=(text||'Tolong pelajari dan ringkas file ini.')+'\n\n[Isi file: '+attach.name+']\n'+attach.text;shown=(text?text+'\n':'')+'📎 '+attach.name;clearAttach()}
  text=content;stopVoice();hist.push({role:'user',content:text});addMsg('u',shown);setState('thinking');cap(text);
  try{const r=await fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({uid,messages:hist.slice(-12)})}),d=await r.json();
    if(!r.ok)throw new Error(d.error||'Error');agent=d.meta?.agent||'';hist.push({role:'assistant',content:d.reply+(d.detail?'\n[[DETAIL]]\n'+d.detail:'')});addMsg('a',d.reply);showExtra(d.detail,d.handoff,shown);speak(d.reply)}
  catch(e){hist.pop();addMsg('a','⚠ '+e.message);cap('');setState('standby')}}
// Suara premium dipotong per beberapa kalimat: potongan pertama langsung diputar,
// potongan berikutnya diambil sambil yang sekarang berbicara (cepat mulai, tidak terpotong di tengah).
function ttsChunks(ps){const out=[];let cur='';
  const push=t=>{if(cur&&(cur+' '+t).length>240){out.push(cur);cur=t}else cur=cur?cur+' '+t:t};
  for(const p of ps){if(p.length<=300){push(p);continue}let part='';for(const w of p.split(/\s+/)){if((part+' '+w).length>280){push(part);part=w}else part=part?part+' '+w:w}if(part)push(part)}
  if(cur)out.push(cur);return out}
async function speakTTS(ps){
  const audioContext=getAC();
  await audioContext.resume();
  const chunks=ttsChunks(ps);if(!chunks.length)return true;
  const load=async text=>{
    const response=await fetch('/api/tts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text})});
    if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.error||`TTS gagal (${response.status})`)}
    return audioContext.decodeAudioData(await response.arrayBuffer());
  };
  let next=load(chunks[0]);
  for(let i=0;i<chunks.length;i++){
    let audioBuffer;
    try{audioBuffer=await next}catch(e){if(i===0)throw e;console.warn('TTS potongan berikutnya gagal:',e.message);break}
    if(i+1<chunks.length){next=load(chunks[i+1]);next.catch(()=>{})}
    if(state!=='speaking')return true;
    cap(chunks[i]);
    await playRobotVoice(audioContext,audioBuffer);
    if(state!=='speaking')return true;
  }
  au.on=false;
  ripple((performance.now()-T0)/1000);
  return true;
}
function playRobotVoice(audioContext,audioBuffer){
  return new Promise(resolve=>{
    const source=audioContext.createBufferSource();
    const highPass=audioContext.createBiquadFilter();
    const body=audioContext.createBiquadFilter();
    const presence=audioContext.createBiquadFilter();
    const lowPass=audioContext.createBiquadFilter();
    const robotTone=audioContext.createBiquadFilter();
    const dry=audioContext.createGain();
    const ring=audioContext.createGain();
    const ringMix=audioContext.createGain();
    const modulator=audioContext.createOscillator();
    const modulatorDepth=audioContext.createGain();
    // ===== SUARA — atur di sini (pria natural agak berat; naikkan grit/growl/metal/room untuk efek robot) =====
    const RV={pitch:.84,bass:14,clear:1.5,grit:0,growlHz:32,growl:0,metal:0,room:0,volume:1.6};
    source.buffer=audioBuffer;
    source.playbackRate.value=RV.pitch;                          // <1 = nada lebih rendah & berat
    highPass.type='highpass';highPass.frequency.value=38;
    body.type='lowshelf';body.frequency.value=180;body.gain.value=RV.bass;   // dada robot besar
    presence.type='highshelf';presence.frequency.value=3800;presence.gain.value=RV.grit>0?3:RV.clear;
    lowPass.type='lowpass';lowPass.frequency.value=RV.grit>0?5200:12000;
    // saturasi/distorsi: suara kasar seperti speaker besi
    const drive=audioContext.createWaveShaper(),curve=new Float32Array(2048);
    for(let i=0;i<2048;i++){const x=i/1024-1;curve[i]=Math.tanh(x*RV.grit)/Math.tanh(RV.grit)}
    drive.curve=curve;drive.oversample='4x';
    const master=audioContext.createGain();master.gain.value=RV.volume;
    const comp=audioContext.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;comp.knee.value=6;comp.attack.value=.003;comp.release.value=.2;
    dry.gain.value=RV.growl>0?.62:1;
    robotTone.type='lowpass';robotTone.frequency.value=1800;robotTone.Q.value=.6;
    ring.gain.value=0;
    ringMix.gain.value=RV.growl;
    modulator.type='square';modulator.frequency.value=RV.growlHz;            // geraman rendah
    modulatorDepth.gain.value=1;
    source.connect(highPass);
    highPass.connect(body);body.connect(presence);if(RV.grit>0){presence.connect(drive);drive.connect(lowPass)}else presence.connect(lowPass);
    lowPass.connect(dry);dry.connect(master);
    if(RV.growl>0){lowPass.connect(robotTone);robotTone.connect(ring);ring.connect(ringMix);ringMix.connect(master)}
    modulator.connect(modulatorDepth);modulatorDepth.connect(ring.gain);
    // resonansi logam: dua gema sangat pendek dengan umpan balik (suara di dalam badan besi)
    if(RV.metal>0)for(const [d,fb] of [[.0115,.55],[.0175,.45]]){const metal=audioContext.createDelay(.05),metalFb=audioContext.createGain(),metalMix=audioContext.createGain();
      metal.delayTime.value=d;metalFb.gain.value=fb;metalMix.gain.value=RV.metal*.5;
      lowPass.connect(metal);metal.connect(metalFb);metalFb.connect(metal);metal.connect(metalMix);metalMix.connect(master)}
    // gema ruang besar yang pendek
    if(RV.room>0){const len=audioContext.sampleRate*.6|0,ir=audioContext.createBuffer(2,len,audioContext.sampleRate);
      for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
      const conv=audioContext.createConvolver(),wet=audioContext.createGain();conv.buffer=ir;wet.gain.value=RV.room;lowPass.connect(conv);conv.connect(wet);wet.connect(master)}
    master.connect(comp);comp.connect(anOut);
    source.onended=()=>{
      au.on=false;
      try{modulator.stop()}catch{}
      resolve();
    };
    curSrc=source;au.on=true;
    modulator.start();source.start();
  });
}
function stopVoice(){
  au.on=false;
  sp.on=false;
  try{curSrc&&curSrc.stop()}catch{}
  window.speechSynthesis?.cancel();
}
function speak(text){
  const paragraphs=(text.replace(/[*#`_>]/g,'').match(/[^.!?\n]+[.!?]*/g)||[text])
    .map(part=>part.trim()).filter(Boolean);
  setState('speaking');
  const done=()=>{if(state==='speaking')setState('standby');cap('')};
  const speakInBrowser=()=>{
    let index=0;
    const next=()=>{
      sp.on=false;
      if(index>=paragraphs.length||state!=='speaking')return done();
      const sentence=paragraphs[index++];
      cap(sentence);
      const rate=.9;
      sp={on:true,text:sentence,pos:0,t0:performance.now(),cps:13*rate};
      if(!window.speechSynthesis){setTimeout(next,Math.max(1500,sentence.length*75));return}
      const utterance=new SpeechSynthesisUtterance(sentence);
      utterance.lang=$('lang').value;
      const voice=pickVoice();
      if(voice){utterance.voice=voice;utterance.lang=voice.lang}
      utterance.pitch=.62;
      utterance.rate=rate;
      utterance.onboundary=event=>{
        sp.pos=event.charIndex;
        sp.t0=performance.now();
        ripple((performance.now()-T0)/1000);
      };
      utterance.onend=next;
      utterance.onerror=next;
      window.speechSynthesis.speak(utterance);
    };
    next();
  };
  if(ttsOn&&!mustVerify)speakTTS(paragraphs).then(ok=>ok?done():speakInBrowser()).catch(error=>{
    console.error('TTS premium gagal:',error.message);
    $('voice-mode').textContent='TTS ERROR · BROWSER VOICE';
    // beri tahu sekali kenapa suara premium tidak dipakai (mis. email belum diverifikasi, kuota suara habis)
    if(!window.__ttsWarned){window.__ttsWarned=true;addMsg('a','⚠ Suara premium tidak tersedia: '+error.message+' Sementara memakai suara browser.')}
    speakInBrowser();
  });
  else speakInBrowser();
}
cv.addEventListener('pointerdown',()=>{initMic();if(state==='standby')listen();else if(state==='listening'){rec&&rec.stop()}else if(state==='speaking'){setState('standby');stopVoice();cap('')}});
addEventListener('pointermove',e=>{px=e.clientX/W;py=e.clientY/H});
$('mic').onclick=()=>state==='listening'?rec&&rec.stop():state==='standby'?listen():0;
$('in').addEventListener('keydown',e=>{if(e.key==='Enter'&&($('in').value.trim()||attach)){const v=$('in').value;$('in').value='';ask(v)}});
// Bahasa otomatis: mic mengikuti bahasa browser; AI membalas dalam bahasa yang sama dengan pengguna.
{const nl=navigator.language||'id-ID',sel=$('lang');if(![...sel.options].some(o=>o.value===nl))sel.add(new Option(nl,nl));sel.value=nl}
const greet=()=>{msgs.innerHTML='';$('you').classList.remove('show');$('say').classList.remove('show')};greet();
$('newchat').onclick=()=>{hist=[];greet();cap('');stopVoice();setState('standby');try{localStorage.removeItem(convKey())}catch{}};
$('send').onclick=()=>{const v=$('in').value;if(v.trim()||attach){$('in').value='';ask(v)}};
// ===== Lampiran file: unggah ke server -> teks diekstrak (PDF, Word, teks, kode) -> ikut dikirim bersama pesan =====
function setChip(t,err){const c=$('chip');c.hidden=!t;c.classList.toggle('err',!!err);c.querySelector('span').textContent=t||''}
function clearAttach(){attach=null;setChip('')}
$('att').onclick=()=>$('file').click();$('chipx').onclick=clearAttach;
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;attach=null;setChip('Mengunggah '+f.name+'…');
  try{const tok=(await (await fetch('/api/v1/auth/csrf')).json()).csrfToken,fd=new FormData();fd.append('file',f);
    const r=await fetch('/api/v1/workspace/files',{method:'POST',headers:{'x-csrf-token':tok},body:fd}),d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error((d.error&&d.error.message)||d.error||d.message||'Upload gagal');
    const p=await (await fetch('/api/v1/workspace/files/'+d.file.id)).json();
    if(!p.preview)throw new Error(d.file.kind==='image'?'Gambar belum bisa dibaca':'Isi file tidak terbaca');
    attach={name:d.file.name,text:p.preview};setChip(d.file.name);$('in').focus()
  }catch(e){setChip(String(e.message||e),true);setTimeout(()=>{if(!attach)setChip('')},4000)}};
document.querySelectorAll('#chips button').forEach(b=>b.onclick=()=>ask(b.dataset.q));
addEventListener('keydown',e=>{if(e.code==='Space'&&document.activeElement!==$('in')&&!e.repeat){e.preventDefault();if(state==='standby'){initMic();listen()}}});
addEventListener('keyup',e=>{if(e.code==='Space'&&document.activeElement!==$('in')&&state==='listening')rec&&rec.stop()});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(layout,150)});layout();load();requestAnimationFrame(frame);
