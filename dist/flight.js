const $=id=>document.getElementById(id);
const canvas=$('world'),go=$('go'),helm=$('helm'),stick=helm.querySelector('.stick'),knob=stick.querySelector('i'),autopilot=$('auto'),radar=$('radar'),place=$('place');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const cities=[{name:'Barcelona',code:'BCN',x:0,y:0},{name:'Londres · Inglaterra',code:'LHR',x:20,y:-24},{name:'Bilbao',code:'BIO',x:5,y:-45},{name:'Agra · India',code:'AGR',x:39,y:-41},{name:'Nueva York',code:'NYC',x:26,y:-11},{name:'Tenerife',code:'TFE',x:52,y:4}];
const finish=cities.length-1;
const timeLimit=60;
let flightTime=0,manualStart=false,totalPossible=0,record=null;
const formatTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
try{const v=Number(localStorage.getItem('ayushi-record-six'));if(v>0)record=v}catch{}
const questions=[
 [
  ['En El Prat anuncian «última llamada para la tarta». ¿En qué puerta embarca?', 'En la B de bizcocho','En la C de cemento','Por la salida de humos','El bizcocho ya tiene ventanilla.','La torre agradece la sugerencia y ha escondido los extintores.'],
  ['Tu maleta pesa una vela de más. ¿Qué propone la aerolínea?', 'Pedir un deseo y soplarla','Facturar a la cumpleañera','Planchar el aire','Equipaje aprobado por el departamento de deseos.','El mostrador acaba de pedir vacaciones.'],
  ['Un cruasán de Barcelona pide asiento. ¿Qué forma tiene su almohada ideal?', 'Media luna','Grúa municipal','Rectángulo fiscal','Se ha quedado dormido en sus propias migas.','El cruasán ha pedido hablar con alguien de bollería.']
 ],
 [
  ['Una rata neoyorquina arrastra una porción de pizza. ¿Qué está haciendo?', 'Mudándose a un piso amueblado','Afinando el metro','Renovando el pasaporte','Treinta centímetros cuadrados, mozzarella incluida.','La rata niega los hechos y se come la prueba.'],
  ['La Estatua de la Libertad viene a tu fiesta. ¿Qué trae para encender las velas?', 'Su antorcha de toda la vida','Una tostadora con enchufe europeo','Un taxi amarillo','La tarta se ve desde Brooklyn.','Libertad lleva horas con un brazo en alto. Hay una pista ahí.'],
  ['Un taxi de Manhattan lleva una corona de cumpleaños. ¿Qué pone en el taxímetro?', 'Una vuelta más al sol','Dos kilos de brócoli','Error: conductor convertido en bagel','Carrera pagada en confeti.','El bagel se ofrece a llevarte, pero solo sabe rodar.']
 ],
 [
  ['El Teide quiere soplar las velas. ¿Qué le pide protección civil?', 'Un soplido suavecito','Modo lava extra','Que estornude hacia la mesa','Todo en orden. La cobertura de chocolate sigue en su sitio.','Se ha elevado el nivel de alerta del merengue.'],
  ['Un plátano de Canarias llega con esmoquin. ¿Qué celebra?', 'Tu cumpleaños, naturalmente','Su oposición a pepino','El día del grapado','Ha venido de gala y con toda su piña.','El plátano te mira muy serio. Se ha puesto pajarita por ti.'],
  ['En Tenerife una estrella cae justo sobre la tarta. ¿Qué haces primero?', 'Pedir un deseo','Llamar al seguro del mantel','Cobrarle el cubierto','El universo acaba de guardar tu deseo.','La estrella solo acepta reclamaciones en años luz.']
 ]
];
const pose={x:0,y:0,z:0,angle:0,stars:[]};
const keys=new Set();
let city=0,mode='gift',elapsed=0,lastTime=0,frame=0,automatic=false,joystick=null,activePointer=null,wish='',starTotal=0;
let earned=[];
try{const saved=JSON.parse(localStorage.getItem('ayushi-postales-six'));const old=JSON.parse(localStorage.getItem('ayushi-postales-v1'));earned=cities.map((_,i)=>i).filter(i=>Array.isArray(saved)?saved.includes(i):Array.isArray(old)&&old.some(k=>[0,4,5][k]===i))}catch{}
const localQuizzes={
 1:[
 ['Un corgi lleva una carta al buzón rojo de Londres. ¿Dónde la mete?', 'Por la ranura','En la barriga del autobús','En su declaración de la renta','Royal Mail le ofrece empleo. Exige dos galletas por turno.','El corgi ladea la cabeza. Ese sitio no admite sobres.'],
 ['Big Ben acaba de dar las cinco. ¿Qué pide el sobre para acompañar el té?','Una galleta','Una rueda de autobús','Un paraguas hervido','La galleta se ofrece a viajar como equipaje de boca.','El camarero ha vuelto a mirar la carta. La de merendar.']],
 2:[
 ['Puppy, el perro de flores de Bilbao, quiere ponerse guapo. ¿A quién llama?','A un jardinero','A un afinador de txapelas','A un electricista de corgis','Puppy sale con flequillo de petunias.','Puppy acaba de señalar la regadera con el hocico.'],
 ['Un pintxo quiere viajar sin desmontarse. ¿Qué usa de cinturón?','Su palillo','Una cuerda de guitarra','Dos recibos del parking','Embarca entero. El resto del bar solicita escolta.','Una aceituna se ha bajado de la brocheta en protesta.']],
 3:[
 ['En Agra un mono te cambia el sobre por un plátano. ¿Qué sello deja?','Una huella de mono','Una factura de notario','Una matrícula de taxi','El trueque ha sido justo. Según el mono.','El mono se mira las patas. Te está dando una pista.'],
 ['El Taj Mahal sale duplicado en el estanque. ¿Qué ha pasado?','Es su reflejo','Han abierto una sucursal','Se ha pulsado copiar y pegar','Una postal con dos monumentos por el precio de uno.','Antes de llamar al arquitecto, mira el agua.']]
};
const choose=a=>a[Math.floor(Math.random()*a.length)];
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function cardText(label,title,copy,action){
 $('tag').textContent=label;$('title').textContent=title;$('copy').textContent=copy;go.textContent=action||'';go.hidden=!action;
 $('feedback').textContent='';$('answers').hidden=true;$('colors').hidden=true;
 document.querySelectorAll('.route i').forEach((dot,i)=>dot.classList.toggle('on',i<=city));
 document.querySelector('.route').setAttribute('aria-label','Escala '+(city+1)+' de 6');
}
function setMode(value){
 $('guided').hidden=value!=='ticket'||city===finish;$('done').hidden=value!=='final';$('timer').hidden=!['takeoff','cruise','landing'].includes(value);
 mode=value;elapsed=0;document.body.dataset.flightMode=value;
 const flying=['takeoff','cruise','landing'].includes(mode);
 document.body.classList.toggle('cruising',flying);
 document.querySelector('.ticket').hidden=flying;
 helm.hidden=radar.hidden=$('score').hidden=mode!=='cruise';
 if(mode!=='cruise'){keys.clear();releaseStick()}
}
function rememberCard(){
 if(earned.includes(city))return;
 earned.push(city);
 try{localStorage.setItem('ayushi-postales-six',JSON.stringify(earned))}catch{}
}
function showGift(){
 setMode('gift');place.textContent='BARCELONA · EL PRAT';
 cardText('CORREO AÉREO · 29 NOV','¡Feliz cumpleaños, Ayushi!','Una ráfaga en El Prat ha abierto la saca del correo. Tus cinco felicitaciones han salido volando. Han visto la primera en el piso de arriba de un autobús rojo de Londres.','Preparar el rescate');
}
function quiz(){
 setMode('quiz');
 const clue=choose(localQuizzes[city]||questions[city===4?1:2]);
 const q=city===4?choose([
  ['La Estatua de la Libertad ha perdido lo que lleva en alto. ¿Qué sello completa la postal?', '🔥 Una antorcha','🍦 Un helado','🪥 Un cepillo','¡Sello correcto! Manhattan vuelve a tener luz.','Con eso en la mano, Libertad tendría otro trabajo.'],
  ['La rata de Manhattan se muda con su merienda. ¿Qué sello le falta a su postal?', '🍕 Una pizza','🗽 Una estatua','🎹 Un piano','La rata firma el acuse de recibo con una miga.','La rata ha mirado su merienda y ha pedido otra opción.']
 ]):clue;
 cardText(cities[city].name+' · SOBRE '+city+' DE 5','Identifica el sello del sobre',q[0]);
 const answers=$('answers');answers.replaceChildren();answers.hidden=false;
 for(const index of shuffle([1,2,3])){
  const btn=document.createElement('button');btn.textContent=q[index];answers.append(btn);
  btn.onclick=()=>{
   if(mode!=='quiz')return;
   if(index!==1){btn.disabled=true;$('feedback').textContent=q[5]+' Elige otra.';return}
   rememberCard();setMode('reward');
   cardText('SELLO ACEPTADO · '+cities[city].code,'¡Sobre recuperado!',q[4],'Leer mi carta');go.focus();
  };
 }
 answers.firstElementChild.focus({preventScroll:true});
}
function ticket(){
 setMode('ticket');
 if(city===finish){
  cardText('TENERIFE · 29 DE NOVIEMBRE','Pide un deseo, Ayushi','Elige el color de tu globo antes de soplar las velas.','Soplar las velas');$('colors').hidden=false;return
 }
 const next=cities[city+1];
 cardText('TARJETA DE EMBARQUE · UNITED',cities[city].code+'  ✈  '+next.code,'Sobre '+(city+1)+' de 5: '+next.name+'. Elige cómo volar. En libre, dirige el avión con el mando o las flechas y ganarás velocidad.','Despegar en modo libre');
}
const shades=[['rojo','#bf4b46'],['naranja','#d47a37'],['amarillo','#d8ae37'],['verde','#518c68'],['azul','#5486a3'],['índigo','#65649d'],['violeta','#9d72a0']];
for(const [name,hex] of shades){
 const b=document.createElement('button');b.style.setProperty('--color',hex);b.setAttribute('aria-label',name);b.setAttribute('aria-pressed','false');
 b.onclick=()=>{wish=name;for(const item of $('colors').children)item.setAttribute('aria-pressed',String(item===b));$('copy').textContent='Tu deseo viaja en el globo '+name+'.'};$('colors').append(b);
}
$('album').onclick=()=>{
 const list=$('savedCards');list.replaceChildren();$('albumIntro').textContent=earned.length?'Tus cartas, por orden de llegada.':'Barcelona guarda la orden de vuelo. Recupera los cinco sobres en las escalas.';
 for(const i of [...earned].sort()){const b=document.createElement('button');b.textContent=cities[i].name;b.onclick=()=>window.openFlightCard(i,()=>b.focus());list.append(b)}
 $('collection').showModal();
};
$('closeAlbum').onclick=()=>$('collection').close();
function setAuto(on){automatic=on;autopilot.setAttribute('aria-pressed',String(on));autopilot.textContent=on?'Cambiar a libre':'Activar piloto automático'}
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
window.addEventListener('keydown',e=>{if(mode==='cruise'&&supported.includes(e.key)){e.preventDefault();keys.add(e.key);setAuto(false)}});
window.addEventListener('keyup',e=>keys.delete(e.key));
autopilot.onclick=()=>setAuto(!automatic);
function chart(target){
 const c=radar.getContext('2d'),w=radar.width,h=radar.height;
 c.clearRect(0,0,w,h);
 const scale=3.4;
 c.strokeStyle='#ffffff22';c.lineWidth=1;
 for(let i=-120;i<130;i+=20){c.beginPath();c.moveTo(w/2+i,0);c.lineTo(w/2+i,h);c.stroke();c.beginPath();c.moveTo(0,h/2+i);c.lineTo(w,h/2+i);c.stroke()}
 const project=(x,y)=>[(x-y)*.88,(x+y)*.4];
 const [dx,dy]=project(target.x-pose.x,target.y-pose.y);
 const factor=Math.min(scale,92/(Math.abs(dx)||1),57/(Math.abs(dy)||1));
 const tx=w/2+dx*factor,ty=h/2+dy*factor;
 c.strokeStyle='#ffccaf';c.setLineDash([4,5]);c.beginPath();c.moveTo(w/2,h/2);for(const star of pose.stars){if(star.taken)continue;const [sx,sy]=project(star.x-pose.x,star.y-pose.y);c.lineTo(w/2+sx*factor,h/2+sy*factor)}c.lineTo(tx,ty);c.stroke();c.setLineDash([]);
 c.beginPath();c.arc(tx,ty,6,0,2*Math.PI);c.stroke();
 c.save();c.translate(w/2,h/2);c.rotate(Math.atan2(.4*(Math.cos(pose.angle)+Math.sin(pose.angle)),.88*(Math.cos(pose.angle)-Math.sin(pose.angle))));
 c.fillStyle='#fff6e9';c.beginPath();c.moveTo(9,0);c.lineTo(-6,-5);c.lineTo(-3,0);c.lineTo(-6,5);c.fill();c.restore();
}
function celebrate(){
 if(reduced.matches)return;
 for(let i=0;i<54;i++){
  const piece=document.createElement('i');piece.className='confetti';
  piece.style.cssText='left:'+Math.random()*100+'%;width:8px;height:14px;background:'+['#e96442','#efb845','#409480','#de848b','#9668a6'][i%5]+';animation-delay:'+Math.random()*.8+'s;--drift:'+(Math.random()*140-70)+'px';
  document.body.append(piece);piece.addEventListener('animationend',()=>piece.remove(),{once:true});
 }
}


let starCount=0;
let recovering=false, approach=null;
function routePoint(f){
 const from=cities[city],to=cities[city+1],dx=to.x-from.x,dy=to.y-from.y;
 const bend=Math.sin(Math.PI*f)*(city===0?2.5:-3)/Math.hypot(dx,dy);
 return {x:from.x+dx*f-dy*bend,y:from.y+dy*f+dx*bend};
}
function routeFraction(){
 const from=cities[city],to=cities[city+1],dx=to.x-from.x,dy=to.y-from.y;
 return Math.max(0,Math.min(1,((pose.x-from.x)*dx+(pose.y-from.y)*dy)/(dx*dx+dy*dy)));
}
function startLeg(){
 const from=cities[city],first=routePoint(.1);
 Object.assign(pose,{x:from.x,y:from.y,z:0,angle:Math.atan2(first.y-from.y,first.x-from.x)});
 // Place markers by travelled distance, including bends, with clearance for both airfields.
 const points=[routePoint(0)];const lengths=[0];
 for(let i=1;i<=80;i++){const p=routePoint(i/80),prev=points[i-1];points.push(p);lengths.push(lengths[i-1]+Math.hypot(p.x-prev.x,p.y-prev.y))}
 const length=lengths[80];starCount=Math.max(3,Math.round((length-7)/4)+1);totalPossible+=starCount;
 pose.stars=Array.from({length:starCount},(_,i)=>{
  const distance=3.5+(length-7)*i/(starCount-1),j=lengths.findIndex(n=>n>=distance);
  const t=(distance-lengths[j-1])/(lengths[j]-lengths[j-1]);
  return {...routePoint((j-1+t)/80),taken:false,flash:0};
 });pose.destination=cities[city+1];
 recovering=false;setAuto(!manualStart);setMode('takeoff');place.textContent='Despegando de '+from.name;
}
function step(dt){
 if(document.querySelector('dialog[open]'))return;
 elapsed+=dt;
 if(['takeoff','cruise','landing'].includes(mode)){flightTime+=dt;$('timer').textContent=formatTime(flightTime)+' / '+formatTime(timeLimit)}
 if(mode==='takeoff'){
  pose.x+=Math.cos(pose.angle)*dt*1.1;pose.y+=Math.sin(pose.angle)*dt*1.1;
  pose.z=2.6*Math.min(1,elapsed/1.7);if(elapsed>=1.7){setMode('cruise');stick.focus({preventScroll:true})}
 }else if(mode==='cruise'){
  const next=cities[city+1],dx=next.x-pose.x,dy=next.y-pose.y;
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  const sx=held('ArrowRight','d')-held('ArrowLeft','a'),sy=held('ArrowDown','s')-held('ArrowUp','w');
  const input=joystick||(sx||sy?[sx,sy]:null);
  const f=routeFraction(),center=routePoint(f);
  const offset=Math.hypot(center.x-pose.x,center.y-pose.y);
  if(offset>6)recovering=true;
  if(recovering&&offset<2.5){recovering=false;setAuto(true)}
  const target=routePoint(Math.min(1,f+.10));
  let heading=pose.angle;
  if(recovering)heading=Math.atan2(target.y-pose.y,target.x-pose.x);
  else if(input)heading=Math.atan2(input[1]/.4-input[0]/.88,input[1]/.4+input[0]/.88);
  else if(automatic)heading=Math.atan2(target.y-pose.y,target.x-pose.x);
  const delta=Math.atan2(Math.sin(heading-pose.angle),Math.cos(heading-pose.angle));
  pose.angle+=Math.max(-3.7*dt,Math.min(3.7*dt,delta));
  const speed=automatic||recovering?3.4:5.6;pose.x+=Math.cos(pose.angle)*dt*speed;pose.y+=Math.sin(pose.angle)*dt*speed;
  for(const star of pose.stars){
   star.flash=Math.max(0,star.flash-dt);
   if(!star.taken && Math.hypot(star.x-pose.x,star.y-pose.y)<1.1){
    star.taken=true;star.flash=.65;starTotal++;
    if(!reduced.matches)$('score').animate([{transform:'scale(1.13)'},{transform:'scale(1)'}],{duration:220});
   }
  }
  const n=pose.stars.filter(s=>s.taken).length;
  $('score').textContent='★ '+n+' / '+starCount;
  $('score').setAttribute('aria-label',n+' de '+starCount+' estrellas');
  place.textContent=recovering?'La torre te guía de vuelta':next.name+' · '+Math.round(Math.hypot(dx,dy)*10)+' m';
  chart(next);
  if(Math.hypot(dx,dy)<2.2){
   approach={x:pose.x,y:pose.y,angle:pose.angle};setMode('landing');place.textContent='Aterrizaje automático · '+next.name;
  }
 }else if(mode==='landing'){
  const dest=cities[city+1],u=Math.min(1,elapsed/2.6),ease=u*u*(3-2*u);
  pose.x=approach.x+(dest.x-approach.x)*ease;
  pose.y=approach.y+(dest.y-approach.y)*ease;
  pose.angle=approach.angle+Math.atan2(Math.sin(-approach.angle),Math.cos(-approach.angle))*ease;
  pose.z=2.6*(1-ease);
  if(elapsed>=2.6){city++;pose.x=cities[city].x;pose.y=cities[city].y;pose.stars=[];pose.destination=null;quiz()}
 }
}
$('guided').onclick=()=>{if(mode==='ticket'&&city<finish){manualStart=false;startLeg()}};
$('done').onclick=()=>{
 setMode('finished');cardText('EL PRAT · OBJETOS RECUPERADOS','¡Caso cerrado, Ayushi!','Cinco sobres entregados. La tarta ha solicitado escolta para el viaje de vuelta. Tus cartas siguen en el álbum.','Jugar otra vez');
};
function restart(){
 city=0;starTotal=0;totalPossible=0;wish='';flightTime=0;manualStart=false;
 for(const item of $('colors').children)item.setAttribute('aria-pressed','false');
 Object.assign(pose,{x:0,y:0,z:0,angle:0,stars:[],destination:null});showGift();
}
go.onclick=()=>{
 if(mode==='gift'){rememberCard();ticket()}
 else if(mode==='reward')window.openFlightCard(city,ticket);
 else if(mode==='ticket'&&city<finish){manualStart=true;startLeg()}
 else if(mode==='ticket'){
  const won=flightTime<timeLimit;
  const awards=1+Number(won)+Number(won&&starTotal>=Math.ceil(totalPossible*.8));
  if(!record||flightTime<record){record=flightTime;try{localStorage.setItem('ayushi-record-six',String(record))}catch{}}
  setMode('final');cardText('CINCO SOBRES ENTREGADOS · '+'★'.repeat(awards)+'☆'.repeat(3-awards),won?'¡Contrarreloj superada!':'¡Correo recuperado!', 'Tiempo '+formatTime(flightTime)+' · Récord '+formatTime(record)+' · Estrellas de ruta '+starTotal+'/'+totalPossible+'. '+(won?'¡Feliz cumpleaños, Ayushi!':'Vuelve a intentarlo en menos de '+formatTime(timeLimit)+' para superar el reto.')+(wish?' Tu globo '+wish+' lleva el deseo.':''),'Intentar otra vez');celebrate();
 }else if(mode==='final'||mode==='finished')restart();
};
function draw(now){
 step(lastTime?Math.min(.09,(now-lastTime)/1000):0);
 window.drawWorld(canvas,0,reduced.matches?0:now,pose);lastTime=now;frame=requestAnimationFrame(draw)
}
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);lastTime=0;keys.clear();releaseStick();if(!document.hidden)frame=requestAnimationFrame(draw)});
showGift();frame=requestAnimationFrame(draw);
