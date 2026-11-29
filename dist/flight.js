const canvas=document.querySelector('#world');
const go=document.querySelector('#go');
const stages=[
 ['TARJETA DE EMBARQUE','Ayushi Kanda','Hay un avión esperándote. El destino es una sorpresa.','Embarcar'],
 ['ESCALA 01 · AVIACIÓN','Permiso para despegar','Ayushi, hoy tienes el mejor asiento del avión. Mira por la ventanilla: la pista entera es para ti.','Despegar'],
 ['ESCALA 02 · SEVENTH CHAKRA','Siete colores en el aire','Elige un color y piensa un deseo. Llévatelo contigo hasta el aterrizaje.','Guardar mi deseo'],
 ['DESTINO · 29 DE NOVIEMBRE','¡Feliz cumpleaños, Ayushi!','Que este año te lleve a lugares que aún no sabes que vas a querer. Y que siempre te toque ventanilla.','Volver a volar']
];
let stop=0,position=0,journey=null,frame=0;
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
function draw(now){
 if(journey){
  const t=Math.min(1,(now-journey.start)/journey.duration);
  position=journey.from+(journey.to-journey.from)*t*t*(3-2*t);
  if(t===1){stop=journey.next;journey=null;showTicket();if(stop===3)celebrate();}
 }
 window.drawWorld(canvas,position,reduced.matches?0:now);
 frame=requestAnimationFrame(draw);
}
function advance(){
 if(journey)return;
 const next=(stop+1)%4;
 journey={start:performance.now(),duration:reduced.matches?1:next===0?650:2600,from:position,to:next/3,next};
 go.disabled=true;go.textContent=next===0?'Regresando…':'En vuelo…';
}
go.addEventListener('click',advance);canvas.addEventListener('click',advance);
document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);if(!document.hidden)frame=requestAnimationFrame(draw)});
showTicket();frame=requestAnimationFrame(draw);


