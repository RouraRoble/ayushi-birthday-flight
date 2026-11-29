/* An orthographic, hand-built miniature in world coordinates. */
(() => {
  const tones = {sand:'#eda65f', light:'#ffdb9a', dark:'#bc7450', red:'#e75832', cream:'#ffeed0', pine:'#527356', trunk:'#895e43'};
  const rainbow = ['#ef5741','#fa872d','#fbc748','#70ab75','#5eabbe','#697bb6','#a175ab'];
  function tint(hex, amount) {
    const rgb = [1,3,5].map(i => Math.max(0, Math.min(255, parseInt(hex.slice(i,i+2),16) + amount)));
    return 'rgb('+rgb.join(',')+')';
  }
  function random(n) { const value = Math.sin(n * 134.17 + 93.8) * 4587.8; return value-Math.floor(value); }
  window.drawWorld = function(canvas, progress=0, time=0) {
    const ctx = canvas.getContext('2d');
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h) return;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    const width=Math.round(w*ratio), height=Math.round(h*ratio);
    if(canvas.width!==width || canvas.height!==height) { canvas.width=width; canvas.height=height; }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const t=time*.001, p=Math.max(0,Math.min(1,progress)), cx=24*p;
    const s=Math.min(w/(w<600?9.5:16),h/8.7,95);
    const px=(x,y,z=0)=>[w*.50+s*.88*(x-cx-y),h*.55+s*(.40*(x-cx+y)-z)];
    function poly(points,color) {
      ctx.fillStyle=color;ctx.beginPath();
      points.forEach(([x,y,z],i)=>{const [a,b]=px(x,y,z);i?ctx.lineTo(a,b):ctx.moveTo(a,b);});ctx.closePath();ctx.fill();
    }
    function rect(x,y,z,a,b,color){poly([[x,y,z],[x+a,y,z],[x+a,y+b,z],[x,y+b,z]],color);}
    function line(from,to,color,size) {const a=px(...from),b=px(...to);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,size*s);ctx.stroke();}
    function box(x,y,z,a,b,c,color){
      poly([[x,y+b,z],[x+a,y+b,z],[x+a,y+b,z+c],[x,y+b,z+c]],tint(color,-19));
      poly([[x+a,y,z],[x+a,y+b,z],[x+a,y+b,z+c],[x+a,y,z+c]],tint(color,-42));
      rect(x,y,z+c,a,b,color);
    }
    function ring(x,y,z,rad,n=8){return Array.from({length:n},(_,i)=>[x+rad*Math.cos(i*2*Math.PI/n),y+rad*Math.sin(i*2*Math.PI/n),z]);}
    function cone(x,y,z,r,top,height,color,n=7){
      const base=ring(x,y,z,r,n), cap=ring(x,y,z+height,top,n);
      for(let i=0;i<n;i++){const j=(i+1)%n;
        if(base[i][0]+base[j][0]+base[i][1]+base[j][1] < 2*(x+y)-.001)continue;
        poly([base[i],base[j],cap[j],cap[i]],tint(color,Math.round(20*Math.cos(i*6.28/n+1)-12)));
      } if(top)poly(cap,color);
    }
    function shadow(x,y,r,b=r*.6){const [a,c]=px(x,y);ctx.fillStyle='rgba(107,69,57,.17)';ctx.beginPath();ctx.ellipse(a+s*.14,c+s*.07,r*s,b*s*.48,0,0,2*Math.PI);ctx.fill();}
    function grass(x,y){ for(let k=0;k<3;k++){const dx=k*.08;poly([[x+dx,y,0],[x+dx+.05,y,0],[x+dx+(k-1)*.05,y,.10+.06*(k%2)]],'#bf8455');} }
    function tree(x,y,q){shadow(x,y,q*.54);box(x-.08*q,y-.08*q,0,.16*q,.16*q,.55*q,tones.trunk);cone(x,y,.36*q,.56*q,0,1.04*q,'#688161',5);cone(x,y,.8*q,.44*q,0,.98*q,'#80966c',5);}
    function palm(x,y,q){shadow(x,y,q*.5);cone(x,y,0,.12*q,.075*q,1.55*q,'#966b4c');for(let i=0;i<8;i++){const ang=i*.785,dx=Math.cos(ang)*q,dy=Math.sin(ang)*q;poly([[x,y,1.55*q],[x+dx*.44-dy*.15,y+dy*.44+dx*.15,1.85*q],[x+dx,y+dy,1.31*q],[x+dx*.53,y+dy*.53,1.67*q]],i%2?'#749568':'#567c59');}}
    function tower(x,y){
      shadow(x,y,1.3);box(x-.59,y-.65,0,1.18,1.3,.17,'#eac6a0');box(x-.39,y-.42,.17,.78,.84,2.02,'#f6cc92');
      for(let i=0;i<3;i++)box(x-.12,y+.409,.51+i*.49,.24,.023,.27,'#548c94');
      box(x-.71,y-.71,2.12,1.42,1.42,.15,'#c77850');box(x-.58,y-.58,2.27,1.16,1.16,.60,'#69a5ae');
      for(const d of [-.58,0,.55]){box(x+d,y+.56,2.27,.045,.04,.6,'#38515b');box(x+.55,y+d,2.27,.04,.045,.6,'#38515b');}
      box(x-.68,y-.68,2.86,1.36,1.36,.13,'#f7e0b1');cone(x,y,2.99,.52,.27,.20,'#cc7951');line([x,y,3.15],[x,y,3.87],'#915343',.033);cone(x,y,3.84,.08,.05,.09,'#ff7050');
    }
    function hangar(x,y){shadow(x,y,1.7);box(x-1.04,y-.8,0,2.08,1.6,.83,'#f4c887');
      const roof=(xx,yy,zz)=>[x+xx,y+yy,zz];
      for(const [a,b,c,d,col] of [[-.8,-.58,.83,1.23,'#af6143'],[-.58,0,1.23,1.48,'#d98659'],[0,.58,1.48,1.23,'#f0a773'],[.58,.8,1.23,.83,'#df8e63']]){
        poly([roof(-1.11,a,c),roof(1.11,a,c),roof(1.11,b,d),roof(-1.11,b,d)],col);}
      poly([roof(1.065,-.8,.83),roof(1.065,-.58,1.23),roof(1.065,0,1.48),roof(1.065,.58,1.23),roof(1.065,.8,.83)],'#e8b488');
      box(x+1.053,y-.62,0,.018,1.24,.81,'#526268');for(let i=0;i<5;i++)line([x+1.081,y-.60,.14*i+.1],[x+1.081,y+.60,.14*i+.1],'#82908d',.015);
    }
    function wheel(x,y,z){ const [a,b]=px(x,y,z);ctx.fillStyle='#383d41';ctx.beginPath();ctx.ellipse(a,b,s*.13,s*.16,.48,0,7);ctx.fill();ctx.fillStyle='#d8ae79';ctx.beginPath();ctx.arc(a,b,s*.045,0,7);ctx.fill();}
    function plane(x,y,lift){
      shadow(x+.12,y,.98+lift*.12,.87);
      const zz=lift+.08;
      function skin(vertices,col){poly(vertices.map(([a,b,c])=>[x+a,y+b,zz+c]),col);}
      function beam(a,b,col,size){line([x+a[0],y+a[1],zz+a[2]],[x+b[0],y+b[1],zz+b[2]],col,size);}
      function wing(z,span,col){
        skin([[-.53,-span+.12,z],[.04,-span,z],[.22,-span+.12,z],[.22,span-.12,z],[.05,span,z],[-.56,span-.08,z]],col);
        skin([[.22,-span+.12,z],[.22,span-.12,z],[.22,span-.12,z-.066],[.22,-span+.12,z-.066]],'#b54b32');
        for(const yy of [-span+.28,span-.46])skin([[-.52,yy,z+.004],[.22,yy,z+.004],[.22,yy+.13,z+.004],[-.52,yy+.13,z+.004]],'#fff0cd');
      }
      beam([.20,0,.39],[.25,.40,.12],'#534c47',.05);wheel(x+.26,y+.39,zz+.13);wheel(x+.26,y-.39,zz+.13);wing(.41,1.29,'#e96036');
      const stations=[[-1.43,.06,.53],[-.72,.17,.52],[.18,.30,.52],[.67,.27,.53],[.78,.17,.53]];
      for(let i=0;i<stations.length-1;i++){const[a,r,z]=stations[i],[b,R,Z]=stations[i+1];for(let j=0;j<8;j++){const ang=j*Math.PI/4,n=ang+Math.PI/4;
        if(Math.cos(ang+.39)+1.9*Math.sin(ang+.39)<0)continue;
        skin([[a,r*Math.cos(ang),z+r*Math.sin(ang)],[b,R*Math.cos(ang),Z+R*Math.sin(ang)],[b,R*Math.cos(n),Z+R*Math.sin(n)],[a,r*Math.cos(n),z+r*Math.sin(n)]],tint(i===3?'#fbca89':'#fce6b7',Math.round(21*Math.sin(ang+.39)-18)));}
      }
      skin([[-.99,-.56,.56],[-1.28,-.52,.56],[-1.42,.49,.56],[-1.05,.59,.56],[-.88,0,.56]],'#e85b35');
      skin([[-1.42,0,.56],[-1.37,0,1.08],[-1.18,0,1.15],[-.88,0,.56]],'#da583a');
      skin([[-.65,-.09,.66],[-.37,-.11,.77],[-.30,.10,.77],[-.61,.13,.66]],'#59473e');
      for(const yy of [-.87,.87]){beam([-.39,yy,.42],[.06,yy,1.04],'#574a40',.034);beam([.13,yy,.42],[-.38,yy,1.04],'#574a40',.034);}
      wing(1.055,1.42,'#f16a40');
      const spin=t*20,dy=Math.cos(spin)*.54,dz=Math.sin(spin)*.54;
      beam([.85,-dy,.55-dz],[.85,dy,.55+dz],'#614e40',.075);
      const [a,b]=px(x+.88,y,zz+.55);ctx.fillStyle='#b3462e';ctx.beginPath();ctx.arc(a,b,s*.09,0,7);ctx.fill();
    }
    function sock(x,y){shadow(x,y,.35);cone(x,y,0,.14,.11,.12,'#e1c29a');line([x,y,.1],[x,y,1.84],'#584e44',.047);for(let k=0;k<5;k++){const a=k*.17,b=a+.17,z=1.82-k*.035,r=.15-k*.018;poly([[x+a,y,z+r],[x+b,y,z+r-.045],[x+b,y,z-r+.01],[x+a,y,z-r]],k%2?'#fff0d1':'#e05a36');}}
    function balloon(x,y,k){const sway=Math.sin(t*1.3+k)*.07, z=1.66+.27*Math.sin(k*1.8)+sway;
      line([x,y,0],[x+sway,y,z-.2],'#99774f',.013);cone(x+sway,y,z-.24,.025,.21,.21,rainbow[k]);cone(x+sway,y,z-.03,.21,.14,.20,rainbow[k]);cone(x+sway,y,z+.17,.14,.02,.065,rainbow[k]);}
    function cake(x,y){shadow(x,y,1.12);cone(x,y,0,1.04,1.04,.13,'#ba7250');cone(x,y,.13,.88,.88,.44,'#f5bb99');cone(x,y,.57,.91,.88,.12,'#fff0cb');cone(x,y,.69,.59,.59,.35,'#ee987c');cone(x,y,1.04,.61,.57,.09,'#fff0cb');
      for(let k=0;k<5;k++){const ang=k*1.256,ax=x+Math.cos(ang)*.35,ay=y+Math.sin(ang)*.35;cone(ax,ay,1.13,.047,.047,.3,rainbow[k]);cone(ax,ay,1.45,.048,0,.13+.024*Math.sin(t*4+k),'#fff695');}}
    function label(x,y,str){const [a,b]=px(x,y,.012);ctx.save();ctx.translate(a,b);ctx.transform(.88,.4,-.88,.4,0,0);ctx.fillStyle='#f0d4a7';ctx.font='bold '+s*.79+'px Arial';ctx.textAlign='center';ctx.fillText(str,0,0);ctx.restore();}
    const gr=ctx.createLinearGradient(0,0,w*.3,h);gr.addColorStop(0,'#f6ce94');gr.addColorStop(.5,'#efb779');gr.addColorStop(1,'#df9a68');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
    for(let k=0;k<170;k++){const x=random(k+9)*53-13,y=random(k+213)*23-12;
      if(Math.abs(x-cx)>19 || Math.abs(y)<2.1)continue;
      poly(ring(x,y,0,.25+random(k+514)*1.6,5),k%2?'rgba(215,134,85,.19)':'rgba(255,221,159,.25)');}
    rect(-5,-1.55,0,33,3.1,'#d79661');rect(-5,-1.45,0,33,2.90,'#756d67');rect(-4.9,-1.36,0,32.8,2.72,'#615e5a');
    for(let i=-4;i<28;i++){rect(i,-.036,.004,.50,.072,'#e7cba3');if(i%2===0){for(const y of [-1.53,1.5]){box(i,y,.012,.10,.10,.066,'#f6dfae');}}}
    for(const y of [-1.26,1.23])rect(-4.88,y,.005,32.75,.035,'#dac2a1');
    for(let i=0;i<6;i++){rect(-4.5,-1.08+i*.38,.006,.65,.17,'#ebcaa0');rect(26.77,-1.08+i*.38,.006,.65,.17,'#ebcaa0');}
    label(-2.9,0,'29');label(25.82,0,'11');
    const objects=[];
    function item(x,y,fn){if(Math.abs(x-cx)<20){objects.push([x+y,fn]);}}
    for(let k=0;k<165;k++){const x=random(k+79)*53-13,y=(2.7+random(k+33)*8)*(k%2?1:-1);
      if(Math.abs(y)<5.6 && (x<2 || x>20 || (x>8&&x<16)))continue;
      item(x,y,()=>{const q=.55+random(k+617)*.75;if(k%9===0)palm(x,y,q);else if(k%3===0)tree(x,y,q);else if(k%4===0)cone(x,y,0,q*.29,q*.13,q*.21,'#d4966e',5);else grass(x,y);});}
    for(const [x,y,fn] of [[.35,-3.05,tower],[-3.9,-2.9,hangar],[3.5,-2.15,sock],[8,-2.65,palm],[10,2.9,sock],[17,-2.84,hangar],[21,2.85,palm],[24,-2.55,cake]])item(x,y,()=>fn(x,y,1.08));
    for(let k=0;k<7;k++){const x=9+k*1.04,y=-2.25-.48*Math.sin(k*.65);item(x,y,()=>balloon(x,y,k));}
    for(let k=0;k<5;k++){const x=23.2+k*.54,y=-3.8;item(x,y,()=>balloon(x,y,k+1));}
    const lift=Math.sin(Math.PI*p)*.85;item(cx,0,()=>plane(cx,0,lift));
    objects.sort((a,b)=>a[0]-b[0]);objects.forEach(obj=>obj[1]());
  };
})();

