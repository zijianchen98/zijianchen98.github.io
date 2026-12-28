// Draw an invented whorl in two inks. The pattern is deterministic and uses no visitor data.
(()=>{
 const c=document.getElementById('print');
 if(!c || !c.getContext)return;
 const g=c.getContext('2d'), W=500,H=400,S=3;
 c.width=W*S;c.height=H*S;
 g.scale(S,S);
 const red='#c3382d',pi=Math.PI,cos=Math.cos,sin=Math.sin;
 let seed=3171;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 g.save();g.translate(211,198);g.rotate(.37)
 g.lineCap='round';g.lineJoin='round';g.strokeStyle=red;
 // Each ridge follows a slightly irregular arch over a central spiral.
 function ridge(a,b,steps,fn,k){
  let last;const base=3.65+rand()*.86;
  for(let i=0;i<=steps;i++){
   const t=a+(b-a)*i/steps;
   let [x,y]=fn(t);
   const u=x+3.8*sin(y/46+x/75)+1.8*sin((x-y)/33)+.8*sin(y/16+x/13)+.2*sin(i*.48+k);
   const v=y+4*sin(x/57-y/50)+1.4*sin(x/17)+.7*sin(y/15+x/22)+.18*cos(i*.54+k);
   if(last && (u/145)**2+(v/181)**2+.027*sin(u*.069-v*.047)<1+(.035*rand()) && !(k%7===4 && t>2.7 && t<2.79) ){
    g.lineWidth=base+.48*sin(t*4.3+k)+.23*sin(i/7)+.46*rand();
    g.beginPath();g.moveTo(...last);g.lineTo(u,v);g.stroke()
   }
   last=[u,v];
  }
 }
 function loop(t,r){
  const d=sin(t);
  return [r*cos(t)*(1+.12*d)+13*d*(r/80)+5*cos(r/28)-7,
       -8+1.34*r*d-0.001*r*r+2*sin(t*2)*r/60];
 }
 ridge(-pi*.25,pi*2*9.8,2800,t=>loop(t,3+(t+pi*.25)*1.15),17)
 for(let i=0;i<14;i++){
  const r=78+i*7.3;
  ridge(pi*.53,2.53*pi,490,t=>{
   const p=loop(t,r),v=sin(t);
   if(v>.06) {
    p[0]+=Math.sign(cos(t))*Math.max(0,(v-.06))**2*(i*5)
    p[1]+=Math.pow(v,4)*i*3
   }
   return p
  },i)
 }
 g.restore()
 // Break the outer edge into discrete square fragments.
 g.globalCompositeOperation='destination-out'
 for(let x=128;x<402;x+=5)for(let y=8;y<398;y+=5){
  const p=(x-285+(y-150)*.25+16*sin(y/32))/89
  if(rand()<p)g.fillRect(x,y,5.2,5.2)
 }
 g.globalCompositeOperation='source-over'
 for(let x=195;x<488;x+=6) for(let y=18;y<376;y+=6) {
  const m=(x-315+.28*(y-145)+20*sin(y/32))
  if(m<-57 || rand()>.53*Math.exp(-Math.abs(m)/66)*Math.pow(sin(pi*y/392),.62))continue;
  let a=2+rand()*(m>28?7:5);
  g.fillStyle=red;g.globalAlpha=.45+rand()*.55;
  g.fillRect(x+(rand()-.5)*5,y+(rand()-.5)*4,a,a)
 }
 g.globalAlpha=1;
 // Slightly worn ink.
 g.globalCompositeOperation='destination-out'
 for(let i=0;i<29000;i++){
  g.globalAlpha=.15+.75*rand();
  g.fillRect(390*rand(),H*rand(),.27+.64*rand(),.26+.53*rand());
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
})();
