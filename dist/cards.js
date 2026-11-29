/* Original illustrated birthday stationery. Each card has a printed cover and a handwritten inside. */
(() => {
  const cards = [
    {
      city: 'Barcelona', code: 'BCN', theme: 'post',
      caption: 'BIRTHDAY AIR MAIL', title: 'Many happy returns', subtitle: 'A birthday letter for Ayushi',
      inside: 'Querida Ayushi,', message: [
        'Hoy hay una ventanilla reservada a tu nombre. Dentro del sobre van un trocito de cielo de Barcelona y dos golondrinas que han insistido en venir contigo.',
        'Una sabe el camino. La otra trae tarta. Yo, por si acaso, seguiría a la segunda.'
      ], farewell: 'Con cariño, desde la puerta de embarque', stamp: '29 NOV · BARCELONA'
    },
    {
      city: 'Nueva York', code: 'NYC', theme: 'night',
      caption: 'THE CELESTIAL COLLECTION', title: 'Written in the stars', subtitle: 'On the occasion of your birthday',
      inside: 'Ayushi, mira arriba.', message: [
        'Entre dos azoteas de Nueva York hemos encontrado una constelación nueva. Si unes sus estrellas, sale un avión; si preguntas a la paloma de guardia, sale una porción de pizza.',
        'Te deseo un año con tiempo para mirar el cielo hasta que descubras tu propia figura.'
      ], farewell: 'Desde una azotea, bajo el mismo cielo', stamp: '29 NOV · NEW YORK'
    },
    {
      city: 'Tenerife', code: 'TFS', theme: 'island',
      caption: 'THE ISLAND GARDEN', title: 'A wish for you', subtitle: 'With love on your birthday',
      inside: 'Feliz cumpleaños, Ayushi.', message: [
        'Al pie del Teide hay una flor de papel. Dentro de cada pétalo cabe un deseo pequeño: una sobremesa larga, una noticia preciosa, un billete con tu nombre.',
        'Te dejo el último pétalo en blanco. Ese deseo es tuyo. Cierra los ojos, pídelo y sopla las velas.'
      ], farewell: 'Todo mi cariño, hasta tu próxima vuelta al sol', stamp: '29 NOV · TENERIFE'
    }
  ];

  function illustrate(canvas, theme) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 420, h = 210, scale = 2;
    canvas.width = w * scale; canvas.height = h * scale;
    ctx.scale(scale, scale);
    function line(path, stroke, width = 1, fill = '') {
      const shape = new Path2D(path);
      if (fill) { ctx.fillStyle = fill; ctx.fill(shape); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(shape); }
    }
    function ellipse(x,y,rx,ry,stroke,fill,tilt=0) {
      ctx.beginPath(); ctx.ellipse(x,y,rx,ry,tilt,0,2*Math.PI);
      if(fill){ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}
    }
    function star(x,y,r,ink) {
      ctx.save(); ctx.translate(x,y);
      line('M0 '+(-r)+' Q1 -1 '+r+' 0 Q1 1 0 '+r+' Q-1 1 '+(-r)+' 0 Q-1 -1 0 '+(-r)+' Z','',0,ink);
      ctx.restore();
    }
    function text(txt,x,y,size,color){
      ctx.font='bold '+size+'px Georgia';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(txt,x,y);
    }
    ctx.lineJoin='round';ctx.lineCap='round';
    if (theme === 'post') {
      const blue='#345765',red='#a54237',cream='#fff3d8';
      function bird(x,y,sz,angle) {
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(sz,sz);
        line('M-43 18 Q-24 7 -12 -3 Q-30 -11 -45 -47 Q-19 -34 3 -16 Q10 -25 18 -59 Q30 -38 18 -13 Q32 -20 39 -10 L48 -7 L38 -5 Q28 4 10 6 Q-11 13 -38 35 L-23 14 Z',blue,1.6,blue);
        line('M-35 -36 Q-16 -27 -3 -15 M-23 -26 L1 -12 M20 -46 Q21 -31 14 -21',cream,1.3);
        line('M-22 14 Q3 3 14 -5 Q19 -10 31 -9 Q19 1 7 5 Z','',0,cream);
        line('M21 -4 Q29 -12 35 -9 Q30 -3 21 -2Z','',0,red);
        ellipse(33,-10,1.2,1.2,null,cream);ctx.restore();
      }
      ctx.setLineDash([3,5]);line('M17 158 C49 138 79 173 91 150 S49 115 55 149 S102 173 132 137',red,1.2);ctx.setLineDash([]);
      ctx.save();ctx.translate(233,103);ctx.rotate(-.16);
      line('M-66 -37 L66 -37 L66 37 L-66 37Z',blue,1.4,cream);
      ctx.save();ctx.clip(new Path2D('M-65 -36H65V36H-65Z'));
      for(let i=-86;i<84;i+=16) {
        line('M'+i+' -37 l7 0 -3 5 h-7Z','',0,red);
        line('M'+(i+8)+' -37 l7 0 -3 5 h-7Z','',0,blue);
        line('M'+i+' 32 l7 0 -3 5 h-7Z','',0,blue);
      }
      ctx.restore();
      line('M-63 -33 L-2 8 Q0 10 3 8 L63 -33 M-63 31 L-21 -3 M63 31 L22 -3',blue,1);
      ellipse(0,7,9,8,null,red);text('A',0,10,9,cream);ctx.restore();
      bird(135,84,1.02,-.13);bird(310,54,.51,.15);
      ctx.save();ctx.translate(320,150);ctx.rotate(.14);
      ellipse(0,0,23,23,red);ellipse(0,0,19,19,red);text('BCN',0,-1,11,red);text('29 NOV',0,9,6,red);
      for(let i=-8;i<12;i+=5)line('M15 '+i+' q10 -4 19 0 t19 0',red,.8);
      ctx.restore();
    } else if (theme === 'night') {
      const gold='#e9c47b', pale='#f9e9c5',sky='#203650',bright='#4e7289';
      for(let i=0;i<76;i++){const x=23+((i*97)%374),y=8+((i*67)%153);ellipse(x,y,i%5===0?1.3:.65,i%5===0?1.3:.65,null,pale)}
      ctx.setLineDash([2,4]);ellipse(209,99,141,57,gold,null,-.29);ctx.setLineDash([]);
      ellipse(206,87,102,62,'#637282',null,-.42);
      const points=[[102,82],[160,69],[188,33],[216,60],[279,40],[248,74],[264,99],[204,84],[175,102],[182,81],[102,82]];
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=gold;ctx.lineWidth=1.2;ctx.stroke();
      points.forEach(([x,y],i)=>star(x,y,i%3===0?6:3.4,pale));star(327,60,8,gold);
      ellipse(66,47,13,13,null,gold);ellipse(72,42,13,13,null,sky);
      const buildings=[[19,26,34],[45,15,50],[62,22,41],[87,25,60],[114,16,45],[131,28,77],[162,23,55],[187,18,49],[209,22,91],[234,18,64],[254,29,35],[286,21,62],[311,18,45],[332,24,66],[359,25,41],[386,17,27]];
      for(const [x,bw,bh] of buildings){
        const top=180-bh;
        line('M'+x+' 180v-'+bh+'h'+bw+'v'+bh+'Z',bright,1,'#253e55');
        for(let xx=x+4;xx<x+bw-2;xx+=6)for(let yy=top+5;yy<177;yy+=9){if((xx+yy)%4)line('M'+xx+' '+yy+'v2',gold,1.4)}
      }
      line('M209 89h22l-4 -5v-8h-4l-3 -17 -2 17h-4v8Z',bright,1,'#35546b');
      line('M30 189Q110 184 191 189T390 187 M80 196Q141 191 215 196T353 194',gold,.7);
    } else {
      const pine='#376653', indigo='#496784', rose='#d8848a',cream='#fff0cb';
      ellipse(223,83,59,59,'#c38a58','#f5dba8');ellipse(223,83,52,52,'#cf9d65');
      for(let i=0;i<20;i++){const a=i*Math.PI/10;line('M'+(223+62*Math.cos(a))+' '+(83+62*Math.sin(a))+'l'+(6*Math.cos(a))+' '+(6*Math.sin(a)),'#c38a58',.85)}
      line('M29 151 Q71 132 94 137 L146 109 174 104 202 75 208 76 223 57 237 83 260 100 284 109 311 130 346 140 388 156Z',indigo,1,'#78909c');
      line('M223 57 L219 78 208 85 202 98 185 112 215 102 202 122 239 105 244 92 235 86Z','',0,'#536e82');
      line('M223 57l-14 19 6 -2 4 3 4 -7 7 9 -3 -12Z','',0,cream);
      line('M30 151 Q98 130 148 142 T249 133 Q299 117 337 141 L389 156 Q338 171 269 161 T127 164 Q62 162 30 151Z',pine,1,'#85a18c');
      for(let i=0;i<6;i++){const x=47+i*52,y=168+(i%2)*6;line('M'+x+' '+y+'q16 -4 34 0t22 0',indigo,.9)}
      function sprig(x,y,flip){
        ctx.save();ctx.translate(x,y);ctx.scale(flip,1);line('M0 0 Q-36 -22 -48 -69',pine,1.7);
        for(let i=1;i<8;i++){const px=-i*6,py=-i*7.5;ellipse(px-5,py-1,6,2.4,pine,'#7ca48e',.36);ellipse(px+1,py-6,5,2.2,pine,'#98b599',-1.18)}
        ctx.restore();
      }
      sprig(133,187,1);sprig(292,187,-1);
      ctx.save();ctx.translate(211,169);
      for(const angle of [-1,-.62,.95,.62,0]){ctx.save();ctx.rotate(angle);line('M0 9 Q-15 -4 0 -24 Q14 -4 0 9Z','#915f69',.9,rose);line('M0 6V-15','#b76873',.75);ctx.restore()}
      line('M-21 10 Q-12 5 0 11 Q12 5 21 9 Q10 19 0 16Q-13 17 -21 10Z',pine,.9,'#77a18b');ctx.restore();
    }
  }

  function element(tag, className, text) {
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text)node.textContent=text;
    return node;
  }
  window.openFlightCard = function(index,onClose) {
    const card=cards[index];
    if(!card || document.querySelector('dialog.flight-letter'))return;
    const opener=document.activeElement;
    const dialog=element('dialog','flight-letter '+card.theme);
    dialog.setAttribute('aria-label','Carta de cumpleaños de '+card.city+' para Ayushi');
    const sheet=element('article','letter-sheet');
    const caption=element('p','letter-caption',card.caption);
    const art=element('canvas','letter-illustration');art.setAttribute('aria-hidden','true');
    const heading=element('h2','letter-title',card.title); heading.tabIndex=-1;
    const sub=element('p','letter-subtitle',card.subtitle);
    const imprint=element('p','letter-imprint',card.stamp);
    sheet.append(caption,art,heading,sub,imprint);
    const footer=element('footer','letter-actions');
    const toggle=element('button','letter-turn','Abrir la carta');
    const close=element('button','letter-close','Cerrar');
    toggle.type=close.type='button';
    footer.append(toggle,close);dialog.append(sheet,footer);document.body.append(dialog);
    illustrate(art,card.theme);
    let inside=false;
    toggle.onclick=()=>{
      inside=!inside;
      sheet.classList.toggle('inside',inside);
      if(inside){
        heading.textContent=card.inside;
        sheet.replaceChildren(element('p','letter-caption',card.city+' · 29 de noviembre'),heading);
        for(const para of card.message)sheet.append(element('p','letter-message',para));
        sheet.append(element('p','letter-signature',card.farewell),element('span','letter-seal','AK'));
      }else{
        heading.textContent=card.title;sheet.replaceChildren(caption,art,heading,sub,imprint);
      }
      toggle.textContent=inside?'Ver la cubierta':'Abrir la carta';close.textContent=inside?'Guardar y seguir':'Cerrar';
      sheet.scrollTop=0; heading.focus({preventScroll:true});
    };
    close.onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>{
      dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});
      if(typeof onClose==='function')onClose();
    },{once:true});
    dialog.showModal();toggle.focus({preventScroll:true});
  };
})();
