/* Original illustrated birthday stationery. Each card has a printed cover and a handwritten inside. */
(() => {
  const cards = [
    {
      city:'Barcelona',code:'BCN',theme:'post',caption:'BARCELONA AIR MAIL OFFICE',
      title:'The Great Birthday Post Run',subtitle:'Dispatch order for Captain Ayushi',
      inside:'Capitana Ayushi,',message:[
        'Hemos contado cinco cartas de cumpleaños, cinco sobres y exactamente cero pisapapeles. Al abrir el hangar han despegado las cinco. El único que ha seguido en su sitio es el funcionario encargado de correr detrás.',
        'Sales de Barcelona. La primera postal se ha subido a un autobús rojo en Londres. Lleva el álbum vacío y procura volver con las cinco antes de que alguien intente facturar la tarta.'
      ],farewell:'Tus amigos de tierra, actualmente sujetando las servilletas.',stamp:'BCN · ORDEN DE VUELO'
    },
    {
      city:'Londres',code:'LON',theme:'london',caption:'THE LONDON TEA POST',
      title:'First class, with biscuits',subtitle:'A birthday dispatch from England',
      inside:'Ayushi, pon la tetera.',message:[
        'La primera carta apareció en el piso de arriba de un autobús londinense. Ocupaba un asiento de ventanilla y, cuando el revisor le pidió el billete, le enseñó el sello. El revisor lo dio por bueno.',
        'Por tu cumple te deseamos el privilegio británico definitivo: que la última galleta sea siempre tuya. El conductor dice que la siguiente carta olía a pintxo. Rumbo a Bilbao.'
      ],farewell:'Firman tus amigos. Hemos dejado una galleta de testigo.',stamp:'LONDON · CARTA 1 DE 5'
    },
    {
      city:'Bilbao',code:'BIO',theme:'bilbao',caption:'BILBAO RIVERSIDE EDITION',
      title:'A very good dog',subtitle:'Birthday post from the banks of the Nervión',
      inside:'Ayushi, parte canino.',message:[
        'Puppy vigilaba tu sobre junto al museo. Le pedimos la patita. Se ha quedado quietísimo. Después de diez minutos hemos recordado que es una escultura de flores.',
        'Te deseamos cuadrilla para las buenas ideas y, sobre todo, para las que empiezan por «igual esto sale fatal». La siguiente pista estaba debajo del sello: un dibujo del Taj Mahal. ¡A Agra!'
      ],farewell:'Tu cuadrilla, con un pintxo de más para el museo.',stamp:'BILBAO · CARTA 2 DE 5'
    },
    {
      city:'Agra, India',code:'AGR',theme:'agra',caption:'THE AGRA REFLECTION SERIES',
      title:'Seeing double',subtitle:'One birthday, two Taj Mahals',
      inside:'Ayushi, nos salen dos.',message:[
        'Hemos visto el Taj Mahal dos veces y seguíamos en el mismo sitio. Era el reflejo del estanque. Menos mal que nadie había comprado una segunda entrada.',
        'Ojalá este año te salgan dobles las vacaciones y sencillos los formularios. Tu próximo sobre lleva una mancha de mozzarella y un billete de metro. Nueva York se está esforzando poquísimo por disimular.'
      ],farewell:'Tus amigos, contando los sobres lejos del agua.',stamp:'AGRA · CARTA 3 DE 5'
    },
    {
      city:'Nueva York',code:'NYC',theme:'night',caption:'MANHATTAN AFTER HOURS',
      title:'Special delivery!',subtitle:'Birthday mail from the night shift',
      inside:'Ayushi, tenemos la pizza.',message:[
        'La rata del metro nos ha devuelto tu cuarta carta a cambio del borde de una porción. Le ofrecimos dinero. Nos miró como si fuéramos turistas. Que lo somos, pero dolió.',
        'Que este año siempre haya alguien dispuesto a compartir la última porción contigo. En el reverso del sobre hay arena negra y pone «guardar a la sombra del Teide». La quinta está en Tenerife.'
      ],farewell:'El turno de noche de tu pandilla, sin bordes de pizza.',stamp:'NEW YORK · CARTA 4 DE 5'
    },
    {
      city:'Tenerife',code:'TFS',theme:'island',caption:'THE CANARY ISLANDS BIRTHDAY POST',
      title:'Many happy landings!',subtitle:'Five letters and one birthday cake',
      inside:'¡Feliz cumple, Ayushi!',message:[
        'Aquí está la quinta. Le pusimos un plátano encima para que no volviera a salir volando. Tras una breve reunión, el plátano ha sido nombrado jefe de seguridad.',
        'Te deseamos un año de sobremesas larguísimas, viajes con ventanilla y amigos que te guarden tarta aunque llegues tarde. Ya están las cinco. Puedes soplar: esta vez tenemos pisapapeles.'
      ],farewell:'Tu pandilla y un plátano con contrato indefinido.',stamp:'TENERIFE · CARTA 5 DE 5'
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
    } else if(theme==='london'){
      const ink='#324b50',cream='#fff4d8',red='#a63d38',green='#526f62',gold='#b49458';
      // A London postal vignette: Elizabeth Tower behind a two-decker, with a pillar box.
      for(let i=0;i<4;i++){const y=148+i*9;line('M22 '+y+'Q91 '+(y-5)+' 155 '+y+'T287 '+y+'T398 '+y,green,.75)}
      line('M42 148V97L45 91L48 98H72V90L76 83L80 91V100H102V93L108 83L114 94V148Z',green,1,'#b7c2a6');
      line('M97 151V69H100V51H104L109 34L114 51H119V69H122V151Z',ink,1.5,'#d2b481');
      line('M99 50H120L115 44L109 20L104 45Z',ink,1.2,green);line('M109 20V13',ink,1.4);
      line('M98 73H122M98 94H122M98 98H122',ink,2);
      for(let x=102;x<121;x+=4)line('M'+x+' 102v42',gold,1.5);
      ellipse(110,82,9,9,ink,cream);line('M110 75v7l5 3',ink,1.2);
      line('M169 131V74Q169 65 180 65H288Q302 65 307 80L314 112V136H169Z',ink,1.8,red);
      line('M170 98H308M176 121H311',cream,1.5);
      for(let i=0;i<7;i++){const x=177+i*17;line('M'+x+' 73h12v17h-12Z',ink,1,cream);if(i<6)line('M'+x+' 103h12v14h-12Z',ink,1,cream)}
      line('M285 102h19l4 15h-23Z',ink,1,cream);line('M190 123h89v8h-89Z','',0,cream);text('ROYAL BISCUIT SERVICE',234,130,7,ink);
      for(const x of [191,289]){ellipse(x,136,10,10,ink,ink);ellipse(x,136,4,4,cream,gold)}
      ctx.save();ctx.translate(346,131);line('M-7 12v-30h14v30Z',ink,1,red);ellipse(0,-18,9,3,ink,red);line('M-4 -12h8',ink,2);text('ER',0,4,6,cream);ctx.restore();
      ctx.setLineDash([2,4]);line('M46 175Q155 191 239 171T371 171',gold,1);ctx.setLineDash([]);
    } else if(theme==='bilbao'){
      const ink='#465a5b',steel='#bbc2bb',light='#e0e1c8',river='#85abb0',leaf='#62794c';
      line('M23 133Q114 123 205 135T397 130L397 167Q305 188 190 166T23 165Z',river,1,'#c5d9ce');
      for(let i=0;i<3;i++)line('M38 '+(145+i*8)+'q43 -8 83 0t86 0t71 0t87 0',river,.9);
      line('M48 129Q55 91 103 79Q100 97 123 114Q125 78 175 51Q171 80 195 110Q209 72 258 69Q254 92 275 115L297 124Q264 145 188 135T48 129Z',ink,1.5,steel);
      line('M103 79Q81 109 89 132M101 93Q75 107 62 125M175 51Q150 91 157 132M175 69Q146 87 133 111M195 110Q202 120 204 134M258 69Q234 93 238 132M255 87Q229 96 216 117',ink,1);
      for(let i=0;i<5;i++)line('M'+(63+i*37)+' 122q16 -3 29 -14',light,1.7);
      // Flower-covered terrier, with the paws planted on its stone pedestal.
      line('M273 164h79v8h-79Z',ink,1.2,'#d2be9a');
      const dog='M282 163Q280 149 286 136Q278 126 283 113L277 103Q273 97 278 94L291 103Q300 95 309 94L311 77L318 73L326 84L336 79L338 89L349 95L346 101L331 102L327 111Q331 124 324 139L325 162H316L313 140L307 158L299 162H292L298 137L293 137L290 162Z';
      line(dog,ink,1.4,leaf);ctx.save();ctx.clip(new Path2D(dog));
      const blooms=['#e1b354','#e6c8b2','#a65266','#d1878a','#708956'];
      for(let j=0;j<16;j++)for(let i=0;i<15;i++){const x=274+i*5+(j%2)*2,y=75+j*6;ellipse(x,y,2.25,2.1,null,blooms[(i*7+j*13+i*j)%5])}
      ctx.restore();ellipse(330,89,1.3,1.3,null,ink);line('M345 95l4 0 -3 3Z',ink,1,ink);
    } else if(theme==='agra'){
      const wine='#854b4f',ivory='#fff4d8',ochre='#bc8a5a',water='#84aeb1',green='#737f62';
      ellipse(209,65,39,39,null,'#efd0a1');
      line('M48 135H372M69 141H351',wine,1);
      function minaret(x,y,scale){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);line('M-6 0L-4 -61H4L6 0Z',ochre,1.2,ivory);line('M-6 -34H6M-6 -53H6M-7 -62H7M-5 -65V-71Q0 -81 5 -71V-65Z',wine,1.1,ivory);ctx.restore()}
      minaret(96,134,1.05);minaret(131,126,.82);minaret(291,126,.82);minaret(326,134,1.05);
      line('M139 133v-41h25V82h16V72h60v10h16v10h25v41Z',ochre,1.4,ivory);
      line('M180 72Q169 56 185 45Q199 37 210 22Q220 37 236 45Q250 56 240 72Z',wine,1.4,ivory);
      line('M210 22V15M205 20h10M184 69q26 6 52 0M210 28Q199 46 196 63',ochre,.9);
      line('M187 133V96Q189 87 210 78Q230 88 233 96V133Z',wine,1,ivory);
      line('M197 133v-25q0 -12 13 -17q13 6 13 17v25Z',ochre,1,'#ad8371');
      for(const x of [146,158,174,241,254,266])line('M'+x+' 125v-12q3 -7 6 0v12Z',ochre,.9,'#e2c7a0');
      for(let i=0;i<5;i++){const y=140+i*8;for(const side of [-1,1]){const x=210+side*(49+i*11);ellipse(x,y-3,2.8+i*.25,5+i*.35,green,green)}}
      line('M199 140h22l27 44h-76Z',water,1,'#c4d8cb');
      for(let i=0;i<5;i++){const x=207-i*3.1,y=143+i*7;line('M'+x+' '+y+'q5 -2 '+(7+i*5)+' 0',water,1)}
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
    dialog.setAttribute('aria-label',(index===0?'Orden de vuelo de ':'Carta de cumpleaños de ')+card.city+' para Ayushi');
    const sheet=element('article','letter-sheet');
    const caption=element('p','letter-caption',card.caption);
    const art=element('canvas','letter-illustration');art.setAttribute('role','img');art.setAttribute('aria-label',({post:'Golondrinas sobre un sobre de correo aéreo con matasellos de Barcelona.',london:'Un autobús rojo de dos pisos junto al Big Ben y un buzón británico.',bilbao:'Puppy cubierto de flores junto al Guggenheim y la ría de Bilbao.',agra:'El Taj Mahal de Agra y su estanque, entre dos hileras de árboles.',night:'Una constelación con forma de avión sobre los rascacielos de Manhattan.',island:'El Teide, el mar y una flor de loto en primer plano.'})[card.theme]);
    const heading=element('h2','letter-title',card.title); heading.tabIndex=-1;
    const sub=element('p','letter-subtitle',card.subtitle);
    const imprint=element('p','letter-imprint',card.stamp);
    sheet.append(caption,art,heading,sub,imprint);
    const footer=element('footer','letter-actions');
    const toggle=element('button','letter-turn',index===0?'Leer la orden':'Abrir la carta');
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
      toggle.textContent=inside?'Ver la cubierta':index===0?'Leer la orden':'Abrir la carta';close.textContent=inside?'Guardar y seguir':'Cerrar';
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
