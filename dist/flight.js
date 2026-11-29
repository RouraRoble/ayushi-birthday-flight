const canvas=document.querySelector('#world');
const go=document.querySelector('#go');
const stages=[
 ['TARJETA DE EMBARQUE','Ayushi Kanda','Tu vuelo sale de Barcelona. En Tenerife te espera una pequeña sorpresa.','Embarcar'],
 ['ESCALA 01 · AVIACIÓN','Permiso para despegar','Ayushi, hoy tienes el mejor asiento del avión. Mira por la ventanilla: la pista entera es para ti.','Despegar'],
 ['ESCALA 02 · SEVENTH CHAKRA','Siete colores en el aire','Elige un color y piensa un deseo. Llévatelo contigo hasta el aterrizaje.','Guardar mi deseo'],
 ['DESTINO · 29 DE NOVIEMBRE','¡Feliz cumpleaños, Ayushi!','Que este año te lleve a lugares que aún no sabes que vas a querer. Y que siempre te toque ventanilla.','Volver a volar']
];
let stop=0,frame=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const colors=[['rojo','#bd5144'],['naranja','#d77d36'],['amarillo','#d6ad35'],['verde','#47895d'],['azul','#518da8'],['índigo','#585997'],['violeta','#95669b']];
let wishColor=null;
const palette=document.querySelector('#colors');
for(const [name,hex] of colors){
 const swatch=document.createElement('button');
 swatch.type='button';swatch.style.setProperty('--color',hex);
 swatch.setAttribute('aria-label',name);swatch.setAttribute('aria-pressed','false');swatch.title=name;
 swatch.onclick=()=>{
  wishColor=name;
  for(const item of palette.children)item.setAttribute('aria-pressed',String(item===swatch));
  document.querySelector('#copy').textContent='Tu deseo viaja en el globo '+name+'. ¡Hasta la última escala!';
 };
 palette.append(swatch);
}
function showTicket(){
 if(stop===0){wishColor=null;for(const item of palette.children)item.setAttribute('aria-pressed','false')}
 palette.hidden=stop!==2;
 const [label,title,copy,action]=stages[stop];
 document.querySelector('#tag').textContent=label;
 document.querySelector('#title').textContent=title;
 document.querySelector('#copy').textContent=stop===3 && wishColor?'Que se cumpla ese deseo que subió al cielo en tu globo '+wishColor+'. Y que siempre te toque ventanilla.':copy;
 go.textContent=action+'  ✈';go.disabled=false;
 document.querySelectorAll('.route i').forEach((dot,i)=>dot.classList.toggle('on',i<=stop));
 document.querySelector('.route').setAttribute('aria-label','Parada '+(stop+1)+' de 4');
}
function celebrate(){
 if(reduced.matches)return;
 for(let i=0;i<54;i++){
  const piece=document.createElement('i');piece.className='confetti';
  piece.style.cssText='left:'+Math.random()*100+'%;width:8px;height:14px;background:'+['#e96442','#efb845','#409480','#de848b','#9668a6'][i%5]+';animation-delay:'+Math.random()*.8+'s;--drift:'+(Math.random()*140-70)+'px';
  document.body.append(piece);piece.addEventListener('animationend',()=>piece.remove(),{once:true});
 }
}

const pose={x:0,y:0,z:0,angle:0};
const fields=[{x:90,y:-48,name:'Tenerife · Siete globos'},{x:165,y:36,name:'Pista de cumpleaños'}];
const helm=document.querySelector('#helm'),stick=helm.querySelector('.stick'),knob=stick.querySelector('i');
const autopilot=document.querySelector('#auto'),radar=document.querySelector('#radar'),place=document.querySelector('#place');
let mode='ticket', leg=0, elapsed=0, lastTime=0, automatic=false, joystick=null, activePointer=null, lastDistance=-1;
const keys=new Set();
const selector=document.querySelector('#destinations');
const regions={
 España:[['Barcelona · BCN',0,0],['Tenerife · Siete globos',90,-48],['Valencia',40,-20],['Madrid',65,12],['Málaga',75,44],['Ibiza',20,-50],['Bilbao',40,40]],
 'Estados Unidos':[['Nueva York',-90,20],['Texas',-145,70],['Las Vegas',-170,15],['Yellowstone',-155,-45],['Virginia',-85,55],['Virginia Occidental',-102,70]],
 'Otros destinos':[['Canadá',-95,-80],['India',180,-70],['Suiza',50,-95]]
};
const ports=new Map();
const mainRoute=new Option('Ruta de cumpleaños','route');selector.add(mainRoute);
for(const [region,places] of Object.entries(regions)){
 const group=document.createElement('optgroup');group.label=region;
 for(const [name,x,y] of places){
  ports.set(name,{name,x,y});group.append(new Option(name,name));
 }
 selector.append(group);
}
let detour=null;
selector.onchange=()=>{detour=ports.get(selector.value)||null;lastDistance=-1;setAuto(true)};
const radio=document.querySelector('#radio'),music=document.querySelector('#music');
radio.onclick=()=>{
 music.hidden=!music.hidden;radio.setAttribute('aria-expanded',String(!music.hidden));
 const host=document.querySelector('#player');host.replaceChildren();
 if(!music.hidden){
  const embed=document.createElement('iframe');embed.title='John Denver — Take Me Home, Country Roads';
  embed.allow='autoplay; encrypted-media; picture-in-picture';
  embed.referrerPolicy='strict-origin-when-cross-origin';
  embed.src='https://www.youtube-nocookie.com/embed/1vrEljMfXYo?autoplay=1&playsinline=1&loop=1&playlist=1vrEljMfXYo';
  host.append(embed);
 }
};
function setAuto(on){
 automatic=on;autopilot.setAttribute('aria-pressed',String(on));
 autopilot.textContent=on?'Tomar los mandos':'Piloto automático';
}
function setMode(value){
 mode=value;elapsed=0;lastDistance=-1;
 const cruise=mode==='cruise';
 document.body.classList.toggle('cruising',cruise);
 helm.hidden=!cruise;radar.hidden=!cruise;
 document.querySelector('.ticket').hidden=cruise;
 if(!cruise){keys.clear();releaseStick()}
}
function releaseStick(){joystick=null;activePointer=null;knob.style.transform='translate(0,0)'}
function stickMove(e){
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
 const len=Math.hypot(x,y),scale=Math.min(1,26/(len||1));
 joystick=len>5?[x,y]:null;
 knob.style.transform='translate('+x*scale+'px,'+y*scale+'px)';
 if(joystick)setAuto(false);
}
stick.onpointerdown=e=>{if(activePointer!==null)return;activePointer=e.pointerId;stick.setPointerCapture(e.pointerId);stickMove(e)};
stick.onpointermove=e=>{if(e.pointerId===activePointer)stickMove(e)};
stick.onlostpointercapture=releaseStick;
window.addEventListener('blur',()=>{keys.clear();releaseStick()});
const supported=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'];
window.addEventListener('keydown',e=>{if(mode==='cruise'&&e.target!==selector&&supported.includes(e.key)){e.preventDefault();keys.add(e.key);setAuto(false)}});
window.addEventListener('keyup',e=>keys.delete(e.key));
autopilot.onclick=()=>setAuto(!automatic);
function beginCruise(){
 setMode('cruise');setAuto(false);stick.focus({preventScroll:true});
}
function advance(){
 if(mode!=='ticket')return;
 if(stop===0){stop=1;showTicket();return}
 if(stop===3){
  Object.assign(pose,{x:0,y:0,z:0,angle:0});leg=0;stop=0;
  place.textContent='BARCELONA · BCN';showTicket();return;
 }
 leg=stop===1?0:1;detour=null;selector.value='route';mainRoute.textContent=fields[leg].name+' · Ruta';setMode('takeoff');
 go.disabled=true;go.textContent='Despegando…';place.textContent='DESPEGUE';
}
function chart(target){
 const c=radar.getContext('2d'),w=radar.width,h=radar.height;
 c.clearRect(0,0,w,h);
 const scale=Math.min(.95,87/Math.max(55,Math.abs(target.x-pose.x),Math.abs(target.y-pose.y)*1.7));
 c.strokeStyle='#ffffff22';c.lineWidth=1;
 for(let i=-120;i<130;i+=20){c.beginPath();c.moveTo(w/2+i,0);c.lineTo(w/2+i,h);c.stroke();c.beginPath();c.moveTo(0,h/2+i);c.lineTo(w,h/2+i);c.stroke()}
 const project=(x,y)=>[(x-y)*.88,(x+y)*.4];
 const [dx,dy]=project(target.x-pose.x,target.y-pose.y);
 const factor=Math.min(scale,92/(Math.abs(dx)||1),57/(Math.abs(dy)||1));
 const tx=w/2+dx*factor,ty=h/2+dy*factor;
 c.strokeStyle='#ffccaf';c.setLineDash([4,5]);c.beginPath();c.moveTo(w/2,h/2);c.lineTo(tx,ty);c.stroke();c.setLineDash([]);
 c.beginPath();c.arc(tx,ty,6,0,2*Math.PI);c.stroke();
 c.save();c.translate(w/2,h/2);c.rotate(Math.atan2(.4*(Math.cos(pose.angle)+Math.sin(pose.angle)),.88*(Math.cos(pose.angle)-Math.sin(pose.angle))));
 c.fillStyle='#fff6e9';c.beginPath();c.moveTo(9,0);c.lineTo(-6,-5);c.lineTo(-3,0);c.lineTo(-6,5);c.fill();c.restore();
}
function update(dt){
 elapsed+=dt;
 if(mode==='takeoff'){
  const duration=reduced.matches ? 0.5 : 3.6;
  pose.x+=Math.cos(pose.angle)*dt*4;pose.y+=Math.sin(pose.angle)*dt*4;
  pose.z=2.6*Math.min(1,elapsed/duration);
  if(elapsed>=duration)beginCruise();
 }else if(mode==='cruise'){
  const dest=detour||fields[leg],dx=dest.x-pose.x,dy=dest.y-pose.y;
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const sx=held('ArrowRight','d')-held('ArrowLeft','a'),sy=held('ArrowDown','s')-held('ArrowUp','w');
  const input=joystick||(sx||sy?[sx,sy]:null);
  let heading=pose.angle;
  if(input)heading=Math.atan2(input[1]/.4-input[0]/.88,input[1]/.4+input[0]/.88);
  else if(automatic)heading=Math.atan2(dy,dx);
  const delta=Math.atan2(Math.sin(heading-pose.angle),Math.cos(heading-pose.angle));
  pose.angle+=Math.max(-2.8*dt,Math.min(2.8*dt,delta));
  pose.x+=Math.cos(pose.angle)*dt*6;pose.y+=Math.sin(pose.angle)*dt*6;
  const distance=Math.round(Math.hypot(dx,dy));
  if(distance!==lastDistance){place.textContent=dest.name+' · '+(distance*10).toLocaleString('es-ES')+' m';lastDistance=distance}
  chart(dest);
  if(distance<=3 && detour && (dest.x!==fields[leg].x || dest.y!==fields[leg].y)){setMode('visit');document.body.classList.add('cruising');place.textContent='Sobrevolando '+dest.name;document.querySelector('.ticket').hidden=true;return}
  if(distance<=3){setMode('landing');place.textContent=dest.name;go.disabled=true;go.textContent='Aterrizando…'}
 }else if(mode==='visit'){
  pose.angle+=dt*.65;pose.x+=Math.cos(pose.angle)*dt*1.4;pose.y+=Math.sin(pose.angle)*dt*1.4;
  if(elapsed>=4){detour=null;selector.value='route';beginCruise();setAuto(true)}
 }else if(mode==='landing'){
  const duration=reduced.matches ? 0.4 : 2.4;
  pose.z=2.6*Math.max(0,1-elapsed/duration);
  if(elapsed>=duration){setMode('ticket');stop=leg+2;showTicket();go.focus({preventScroll:true});if(stop===3)celebrate()}
 }
}
function draw(now){
 update(lastTime?Math.min(.09,(now-lastTime)/1000):0);
 window.drawWorld(canvas,0,reduced.matches?0:now,pose);
 lastTime=now;frame=requestAnimationFrame(draw);
}
go.addEventListener('click',advance);
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);lastTime=0;keys.clear();releaseStick();if(!document.hidden)frame=requestAnimationFrame(draw)});
stages[1][2]='Despegamos de Barcelona. En el aire, arrastra el mando o usa las flechas. Elige una escala o sigue hasta Tenerife.';
showTicket();frame=requestAnimationFrame(draw);



