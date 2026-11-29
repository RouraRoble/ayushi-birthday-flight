/* An orthographic, hand-built miniature in world coordinates. */
(() => {
  const tones = {sand:'#eda65f', light:'#ffdb9a', dark:'#bc7450', red:'#e75832', cream:'#ffeed0', pine:'#527356', trunk:'#895e43'};
  const rainbow = ['#ef5741','#fa872d','#fbc748','#70ab75','#5eabbe','#697bb6','#a175ab'];
  function tint(hex, amount) {
    const rgb = [1,3,5].map(i => Math.max(0, Math.min(255, parseInt(hex.slice(i,i+2),16) + amount)));
    return 'rgb('+rgb.join(',')+')';
  }
  function random(n) { const value = Math.sin(n * 134.17 + 93.8) * 4587.8; return value-Math.floor(value); }
  window.drawWorld = function(canvas, progress=0, time=0, pose=null) {
    const ctx = canvas.getContext('2d');
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h) return;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    const width=Math.round(w*ratio), height=Math.round(h*ratio);
    if(canvas.width!==width || canvas.height!==height) { canvas.width=width; canvas.height=height; }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    const t=time*.001, p=Math.max(0,Math.min(1,progress)), cx=pose?.x ?? 24*p, cy=pose?.y ?? 0, lift=pose?.z ?? Math.sin(Math.PI*p)*.85, heading=pose?.angle ?? 0;
    const s=Math.min(w/(w<600?9.5:16),h/8.7,95)/(1+Math.min(lift,8)*.10);
    const px=(x,y,z=0)=>[w*.50+s*.88*(x-cx-y+cy),h*.55+s*(.40*(x-cx+y-cy)-z+lift*.75)];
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
    function shadow(x,y,r,b=r*.6){const [a,c]=px(x,y);ctx.fillStyle='rgba(50,39,85,.23)';ctx.beginPath();ctx.ellipse(a+s*.14,c+s*.07,r*s,b*s*.48,0,0,2*Math.PI);ctx.fill();}
    function grass(x,y){ for(let k=0;k<3;k++){const dx=k*.08;poly([[x+dx,y,0],[x+dx+.05,y,0],[x+dx+(k-1)*.05,y,.10+.06*(k%2)]],'#7a86a1');} }
    function tree(x,y,q){shadow(x,y,q*.54);box(x-.08*q,y-.08*q,0,.16*q,.16*q,.55*q,tones.trunk);cone(x,y,.36*q,.56*q,0,1.04*q,'#35766e',5);cone(x,y,.8*q,.44*q,0,.98*q,'#599987',5);}
    function palm(x,y,q){shadow(x,y,q*.5);cone(x,y,0,.12*q,.075*q,1.55*q,'#966b4c');for(let i=0;i<8;i++){const ang=i*.785,dx=Math.cos(ang)*q,dy=Math.sin(ang)*q;poly([[x,y,1.55*q],[x+dx*.44-dy*.15,y+dy*.44+dx*.15,1.85*q],[x+dx,y+dy,1.31*q],[x+dx*.53,y+dy*.53,1.67*q]],i%2?'#749568':'#567c59');}}
    function tower(x,y){
      shadow(x,y,1.3);box(x-.59,y-.65,0,1.18,1.3,.17,'#eac6a0');box(x-.39,y-.42,.17,.78,.84,2.02,'#e2afa9');
      for(let i=0;i<3;i++)box(x-.12,y+.409,.51+i*.49,.24,.023,.27,'#548c94');
      box(x-.71,y-.71,2.12,1.42,1.42,.15,'#c77850');box(x-.58,y-.58,2.27,1.16,1.16,.60,'#69a5ae');
      for(const d of [-.58,0,.55]){box(x+d,y+.56,2.27,.045,.04,.6,'#38515b');box(x+.55,y+d,2.27,.04,.045,.6,'#38515b');}
      box(x-.68,y-.68,2.86,1.36,1.36,.13,'#ffe1cf');cone(x,y,2.99,.52,.27,.20,'#cc7951');line([x,y,3.15],[x,y,3.87],'#915343',.033);cone(x,y,3.84,.08,.05,.09,'#ffeabe');
    }
    function hangar(x,y){shadow(x,y,1.7);box(x-1.04,y-.8,0,2.08,1.6,.83,'#e3b6aa');
      const roof=(xx,yy,zz)=>[x+xx,y+yy,zz];
      for(const [a,b,c,d,col] of [[-.8,-.58,.83,1.23,'#79587c'],[-.58,0,1.23,1.48,'#a87182'],[0,.58,1.48,1.23,'#dd938c'],[.58,.8,1.23,.83,'#c87d89']]){
        poly([roof(-1.11,a,c),roof(1.11,a,c),roof(1.11,b,d),roof(-1.11,b,d)],col);}
      poly([roof(1.065,-.8,.83),roof(1.065,-.58,1.23),roof(1.065,0,1.48),roof(1.065,.58,1.23),roof(1.065,.8,.83)],'#e8b488');
      box(x+1.053,y-.62,0,.018,1.24,.81,'#526268');for(let i=0;i<5;i++)line([x+1.081,y-.60,.14*i+.1],[x+1.081,y+.60,.14*i+.1],'#82908d',.015);
    }
    function wheel(x,y,z){ const [a,b]=px(x,y,z);ctx.fillStyle='#383d41';ctx.beginPath();ctx.ellipse(a,b,s*.13,s*.16,.48,0,7);ctx.fill();ctx.fillStyle='#d8ae79';ctx.beginPath();ctx.arc(a,b,s*.045,0,7);ctx.fill();}
    function plane(x,y,lift){
      shadow(x+.12,y,.98+lift*.12,.87);
      const zz=lift+.08, cs=Math.cos(heading), sn=Math.sin(heading);
      function rotate([a,b,c]){return [x+a*cs-b*sn,y+a*sn+b*cs,zz+c];}
      function skin(vertices,col){poly(vertices.map(rotate),col);}
      function beam(a,b,col,size){line(rotate(a),rotate(b),col,size);}
      function wing(z,span,col){
        skin([[-.53,-span+.12,z],[.04,-span,z],[.22,-span+.12,z],[.22,span-.12,z],[.05,span,z],[-.56,span-.08,z]],col);
        skin([[.22,-span+.12,z],[.22,span-.12,z],[.22,span-.12,z-.066],[.22,-span+.12,z-.066]],'#194777');
        for(const yy of [-span+.28,span-.46])skin([[-.52,yy,z+.004],[.22,yy,z+.004],[.22,yy+.13,z+.004],[-.52,yy+.13,z+.004]],'#e2f3ff');
      }
      beam([.20,0,.39],[.25,.40,.12],'#534c47',.05);wheel(...rotate([.26,.39,.13]));wheel(...rotate([.26,-.39,.13]));wing(.41,1.29,'#3478b8');
      const stations=[[-1.43,.06,.53],[-.72,.17,.52],[.18,.30,.52],[.67,.27,.53],[.78,.17,.53]];
      for(let i=0;i<stations.length-1;i++){const[a,r,z]=stations[i],[b,R,Z]=stations[i+1];for(let j=0;j<8;j++){const ang=j*Math.PI/4,n=ang+Math.PI/4;
        if((cs-sn)*Math.cos(ang+.39)+1.9*Math.sin(ang+.39)<0)continue;
        skin([[a,r*Math.cos(ang),z+r*Math.sin(ang)],[b,R*Math.cos(ang),Z+R*Math.sin(ang)],[b,R*Math.cos(n),Z+R*Math.sin(n)],[a,r*Math.cos(n),z+r*Math.sin(n)]],tint(i===3?'#90bbda':'#fffaff',Math.round(21*Math.sin(ang+.39)-18)));}
      }
      skin([[-.99,-.56,.56],[-1.28,-.52,.56],[-1.42,.49,.56],[-1.05,.59,.56],[-.88,0,.56]],'#438dca');
      skin([[-1.42,0,.56],[-1.37,0,1.08],[-1.18,0,1.15],[-.88,0,.56]],'#154577');
      skin([[-.65,-.09,.66],[-.37,-.11,.77],[-.30,.10,.77],[-.61,.13,.66]],'#59473e');
      for(const yy of [-.87,.87]){beam([-.39,yy,.42],[.06,yy,1.04],'#574a40',.034);beam([.13,yy,.42],[-.38,yy,1.04],'#574a40',.034);}
      wing(1.055,1.42,'#2969a3');
      const origin=px(...rotate([-.18,0,1.063])), across=px(...rotate([-.18,1,1.063])), along=px(...rotate([.82,0,1.063]));
      ctx.save();ctx.transform(across[0]-origin[0],across[1]-origin[1],along[0]-origin[0],along[1]-origin[1],...origin);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#eff9ff';ctx.font='bold .25px Arial';ctx.fillText('UNITED',0,0);ctx.restore();
      const spin=t*20,dy=Math.cos(spin)*.54,dz=Math.sin(spin)*.54;
      beam([.85,-dy,.55-dz],[.85,dy,.55+dz],'#614e40',.075);
      const [a,b]=px(...rotate([.88,0,.55]));ctx.fillStyle='#24476c';ctx.beginPath();ctx.arc(a,b,s*.09,0,7);ctx.fill();
    }
    function sock(x,y){shadow(x,y,.35);cone(x,y,0,.14,.11,.12,'#e1c29a');line([x,y,.1],[x,y,1.84],'#584e44',.047);for(let k=0;k<5;k++){const a=k*.17,b=a+.17,z=1.82-k*.035,r=.15-k*.018;poly([[x+a,y,z+r],[x+b,y,z+r-.045],[x+b,y,z-r+.01],[x+a,y,z-r]],k%2?'#fff0d1':'#e05a36');}}
    function balloon(x,y,k){const sway=Math.sin(t*1.3+k)*.07, z=1.66+.27*Math.sin(k*1.8)+sway;
      line([x,y,0],[x+sway,y,z-.2],'#99774f',.013);cone(x+sway,y,z-.24,.025,.21,.21,rainbow[k]);cone(x+sway,y,z-.03,.21,.14,.20,rainbow[k]);cone(x+sway,y,z+.17,.14,.02,.065,rainbow[k]);}
    function cake(x,y){shadow(x,y,1.12);cone(x,y,0,1.04,1.04,.13,'#ba7250');cone(x,y,.13,.88,.88,.44,'#f5bb99');cone(x,y,.57,.91,.88,.12,'#fff0cb');cone(x,y,.69,.59,.59,.35,'#ee987c');cone(x,y,1.04,.61,.57,.09,'#fff0cb');
      for(let k=0;k<5;k++){const ang=k*1.256,ax=x+Math.cos(ang)*.35,ay=y+Math.sin(ang)*.35;cone(ax,ay,1.13,.047,.047,.3,rainbow[k]);cone(ax,ay,1.45,.048,0,.13+.024*Math.sin(t*4+k),'#fff695');}}
    function label(x,y,str){const [a,b]=px(x,y,.012);ctx.save();ctx.translate(a,b);ctx.transform(.88,.4,-.88,.4,0,0);ctx.fillStyle='#f0d4a7';ctx.font='bold '+s*.79+'px Arial';ctx.textAlign='center';ctx.fillText(str,0,0);ctx.restore();}
    function glow(x,y,z,r,color,alpha=.75){
      const [u,v]=px(x,y,z),radius=r*s;
      const bloom=ctx.createRadialGradient(u,v,0,u,v,radius);
      bloom.addColorStop(0,color);bloom.addColorStop(1,'transparent');
      ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='screen';
      ctx.fillStyle=bloom;ctx.fillRect(u-radius,v-radius,radius*2,radius*2);ctx.restore();
    }
    function lamp(x,y){
      shadow(x,y,.24);line([x,y,0],[x,y,1.07],'#4f5169',.05);
      box(x-.12,y-.12,1,.24,.24,.25,'#ffdeb7');cone(x,y,1.25,.22,.03,.15,'#66516c',4);
      glow(x,y,1.1,.8,'#ffb58b');
    }
    function cottage(x,y,k){
      const walls=['#f1c7bd','#c5d7cd','#d5bdd9'],roofs=['#9b6281','#589491','#c87980'];
      shadow(x,y,1.2);box(x-.68,y-.53,0,1.36,1.06,.88,walls[k]);
      const e=.96, r=1.53;
      for(const side of [-1,1]){
        const d=side*.68;poly([[x-.84,y+d,e],[x+.84,y+d,e],[x+.84,y,r],[x-.84,y,r]],tint(roofs[k],side*12));
      }
      poly([[x+.68,y-.52,.88],[x+.68,y,r-.05],[x+.68,y+.52,.88]],walls[k]);
      box(x+.29,y-.31,1.16,.24,.25,.54,'#a48a9e');
      for(const dx of [-.42,.26]){
        rect(x+dx,y+.535,.37,.24,.01,'#ffc987');
        poly([[x+dx,y+.535,.4],[x+dx+.24,y+.535,.4],[x+dx+.24,y+.535,.67],[x+dx,y+.535,.67]],'#ffdca5');
      }
      box(x+.68,y-.15,0,.025,.29,.56,'#72607c');
      glow(x+.34,y+.54,.52,.54,'#ffa67d',.45);
    }
    function blossom(x,y,q){
      shadow(x,y,q*.65);cone(x,y,0,.11*q,.07*q,1.05*q,'#856477',5);
      for(let i=0;i<3;i++){const a=i*2.1, ax=x+Math.cos(a)*.23*q,ay=y+Math.sin(a)*.23*q;
        cone(ax,ay,.69*q,.33*q,.53*q,.52*q,'#df95ac',6);cone(ax,ay,1.21*q,.53*q,.20*q,.42*q,'#f0b1bf',6);}
    }
    function beacon(x,y){
      shadow(x,y,.9);cone(x,y,0,.65,.48,1.26,'#f3d0c4');cone(x,y,1.26,.48,.40,.69,'#d77785');
      cone(x,y,1.95,.4,.33,.69,'#fae0cd');cone(x,y,2.64,.51,.51,.13,'#62677e');
      cone(x,y,2.77,.37,.37,.46,'#ffdfaa');cone(x,y,3.23,.55,0,.42,'#a46885');
      glow(x,y,3,.95,'#ffe7b6',.85);
    }
    const landscape=ctx.createLinearGradient(0,0,w*.65,h);
    landscape.addColorStop(0,'#a4bfbb');landscape.addColorStop(.52,'#b4bdbd');landscape.addColorStop(1,'#c5a7bb');
    ctx.fillStyle=landscape;ctx.fillRect(0,0,w,h);
    const objects=[];
    function visible(x,y,margin=4){
      const [u,v]=px(x,y);return u>-s*margin && u<w+s*margin && v>-s*margin && v<h+s*margin;
    }
    function item(x,y,fn){if(visible(x,y))objects.push([x+y,fn]);}
    const span=Math.ceil(w/(s*3.52)+h/(s*1.6)+lift*.95+7);
    const river=x=>15+10*Math.sin(x*.034);
    function nearRunway(x,y){return (x>-7&&x<25&&Math.abs(y)<5)||(x>148&&x<182&&Math.abs(y-36)<5);}
    function field(x,y){return Math.sin(x*.067)+Math.cos(y*.077)+.42*Math.sin((x-y)*.12);}
    const foliage=['#a8bcb5','#adbdbb','#b2b8c4','#bcb4c4','#adbbc3'];
    const cell=5;
    for(let ix=Math.floor((cx-span)/cell);ix<=Math.ceil((cx+span)/cell);ix++){
      for(let iy=Math.floor((cy-span)/cell);iy<=Math.ceil((cy+span)/cell);iy++){
        const x=ix*cell,y=iy*cell;
        if(!visible(x+2.5,y+2.5,6))continue;
        const key=ix*1301+iy*37, n=random(key),zone=field(x,y);
        ctx.globalAlpha=.55;
        poly([[x,y,0],[x+cell,y,0],[x+cell,y+cell,0],[x,y+cell,0]],foliage[Math.min(4,Math.floor((zone+2.5)*.94))]||foliage[0]);ctx.globalAlpha=1;
        for(let j=0;j<3;j++){
          const a=x+random(key+j+21)*cell,b=y+random(key+j+61)*cell,q=.64+random(key+j+91)*.76;
          if(nearRunway(a,b)||Math.abs(b-river(a))<3.7||Math.hypot(a-90,b+48)<5)continue;
          if(j===0&&zone<-.95&&n>.48)item(a,b,()=>{shadow(a,b,q*1.6);cone(a,b,0,q*1.7,q*.36,q*2.1,'#9995b2',5);cone(a,b,q*2.1,q*.36,0,q*.61,'#e2dae8',5);});
          else if(j===0&&zone>.95&&n>.44)item(a,b,()=>cottage(a,b,Math.floor(n*9)%3));
          else if(j===1&&zone>.95&&n>.59)item(a,b,()=>lamp(a,b));
          else if(n>.38)item(a,b,()=>zone<-.2?tree(a,b,q):blossom(a,b,q));
          else item(a,b,()=>grass(a,b));
        }
      }
    }
    for(let i=Math.floor(cx-span);i<cx+span;i+=1){
      const y=river(i),yy=river(i+1);
      if(!visible(i,y,8))continue;
      for(const [r,col] of [[3.5,'#cdbdc4'],[3.12,'#91c3c4'],[2.75,'#72afb8']]){
        poly([[i,y-r,0],[i+1.015,yy-r,0],[i+1.015,yy+r,0],[i,y+r,0]],col);
      }
      const offset=Math.sin(i*4.73)*2;
      line([i,y+offset,.012],[i+.42,y+offset,.012],'#abd6d4',.027);
      if(i%21===0)item(i,y-3.85,()=>beacon(i,y-3.85));
      if(i%31===9){
        const j=i;
        item(j,y,()=>{box(j-.57,y-3.7,.29,1.14,7.4,.14,'#bf989b');
          for(const edge of [-.53,.53]){for(const d of [-3.5,-1,1,3.5])box(j+edge,y+d,.42,.075,.075,.42,'#97788a');line([j+edge,y-3.55,.82],[j+edge,y+3.55,.82],'#957689',.064);}});
      }
    }
    function runway(start,y,length){
      if(cx+span<start||cx-span>start+length||Math.abs(cy-y)>span)return;
      rect(start,y-1.59,0,length,3.18,'#bcc1c5');rect(start,y-1.45,0,length,2.9,'#68697c');
      for(const side of [-1,1])rect(start+.1,y+side*1.24,.008,length-.2,.033,'#c7c9d5');
      for(let k=1;k<length-1;k++){
        const x=start+k;if(!visible(x,y,3))continue;
        rect(x,y-.033,.009,.51,.066,'#f1dbd6');
        if(k%2)for(const side of [-1,1]){const yy=y+side*1.51;
          item(x,yy,()=>{cone(x,yy,0,.09,.065,.07,'#fff1d8');glow(x,yy,.09,.53,side===1?'#ffb895':'#85e6e1',.82);});}
      }
      for(let k=0;k<6;k++){rect(start+.45,y-1.08+k*.37,.012,.67,.17,'#f2dfd6');rect(start+length-1.16,y-1.08+k*.37,.012,.67,.17,'#f2dfd6');}
      label(start+2.3,y,'29');label(start+length-2.3,y,'11');
    }
    function destination(x,y,name,draw){
      if(!visible(x,y,9))return;
      const yy=y-2.2;
      item(x,yy,()=>draw(x,yy));
      const sx=x-1.8,sy=y+1.6;
      item(sx,sy,()=>{
        line([sx,sy,0],[sx,sy,.95],'#52596c',.07);
        const [u,v]=px(sx,sy,.95),size=Math.min(19,Math.max(11,s*.25));
        ctx.save();ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
        const width=ctx.measureText(name).width+size;
        ctx.fillStyle='#3c5065';ctx.fillRect(u-width/2,v-size*.76,width,size*1.52);
        ctx.fillStyle='#fff3da';ctx.fillText(name,u,v);ctx.restore();
      });
    }
    function peak(x,y,r,height,base,cap){cone(x,y,0,r,r*.34,height*.70,base,5);cone(x,y,height*.70,r*.34,0,height*.32,cap,5);}
    function civic(x,y,towers,stone,roof){
      box(x-1,y-.51,0,2,1.02,.87,stone);
      for(let i=0;i<towers;i++){
        const dx=x-.8+1.6*i/Math.max(1,towers-1);
        cone(dx,y+.26,.86,.22,.15,.78,stone,6);cone(dx,y+.26,1.64,.22,0,.62,roof,6);
      }
    }
    function shore(x,y,r){poly(ring(x,y,0,r,15),'#8dbfc2');poly(ring(x,y,.006,r*.83,13),'#69adbb');}
    destination(0,0,'BCN · Barcelona',(x,y)=>{
      const bx=x-3,by=y-2.1;civic(bx,by,4,'#cfaa97','#c88982');
      cone(bx,by-.25,.85,.34,.13,1.55,'#d5b59e');cone(bx,by-.25,2.40,.13,0,.54,'#e2c5a2');
    });
    destination(90,-48,'Tenerife',(x,y)=>{
      shore(x,y,5.3);cone(x,y,0,3.9,2.8,.22,'#c3b0b5',9);
      cone(x,y,.22,2.72,1.2,.91,'#959196',8);cone(x,y,1.13,1.2,.46,1.22,'#ac8f97',7);cone(x,y,2.35,.46,.12,.45,'#ead5cf');
    });
    destination(40,-20,'Valencia',(x,y)=>{
      shore(x,y,2.7);box(x-1.7,y-.50,.08,3.4,1,.22,'#f5ede1');
      for(let k=-3;k<=3;k++){const dx=x+k*.37,high=1.46-Math.abs(k)*.16;
        poly([[dx-.25,y+.45,.28],[dx+.15,y-.36,high],[dx+.28,y-.48,.31]],'#e9eff2');
        line([dx-.25,y+.45,.28],[dx+.15,y-.36,high],'#9ec0cb',.04);}
    });
    destination(65,12,'Madrid',(x,y)=>{
      box(x-1.45,y-.48,1.04,2.9,.95,.39,'#d7b5a1');
      for(const dx of [-1.3,-.49,.43,1.20])box(x+dx,y-.41,0,.24,.82,1.06,'#e5cbb5');
      box(x-.52,y-.48,1.43,1.04,.95,.33,'#e4c7ae');for(const dx of [-1.16,-.38,.35,1.13])cone(x+dx,y,1.43,.15,0,.3,'#b78986',5);
    });
    destination(75,44,'Málaga',(x,y)=>{peak(x,y,1.6,.8,'#8eae97','#91a990');civic(x,y,3,'#d9a596','#bb7f79');palm(x+1.4,y+.9,1.25);});
    destination(20,-50,'Ibiza',(x,y)=>{shore(x,y,2.7);cone(x,y,0,1.7,1.43,.27,'#d8c0af',8);
      box(x-.9,y-.65,.27,1.1,.88,.77,'#f6eee5');box(x+.21,y-.6,.27,.63,.75,1.15,'#fff4e9');cone(x+.50,y-.23,1.42,.40,.08,.37,'#7096c0');});
    destination(40,40,'Bilbao',(x,y)=>{for(let k=0;k<4;k++){const dx=x+k*.48-.8;
      cone(dx,y+(k%2)*.23,0,.72,.86,.69+k*.1,'#90a5af',6);cone(dx,y+(k%2)*.23,.69+k*.1,.86,.20,.34,'#c3ccce',6);}});
    destination(-90,20,'Nueva York',(x,y)=>{for(const [dx,dy,h] of [[-1.25,-.1,1.6],[-.55,-.5,2.8],[.05,-.1,1.9],[.84,-.3,2.45]]){
      box(x+dx,y+dy,0,.53,.57,h,'#8c9bab');box(x+dx+.11,y+dy+.09,h,.31,.38,.32,'#b6c0c8');
      for(let j=.26;j<h-.1;j+=.34)line([x+dx+.08,y+dy+.58,j],[x+dx+.46,y+dy+.58,j],'#f5d4ad',.047);
      if(h>2.7)line([x+dx+.25,y+dy+.29,h+.3],[x+dx+.25,y+dy+.29,h+1],'#768895',.034);}});
    destination(-145,70,'Texas',(x,y)=>{box(x-1.1,y-.51,0,1.58,.99,.78,'#bb7776');
      poly([[x-1.24,y+.57,.8],[x+.62,y+.57,.8],[x+.62,y,1.36],[x-1.24,y,1.36]],'#8a6373');
      cone(x+.96,y,0,.39,.39,1.45,'#bcb8b2');cone(x+.96,y,1.45,.44,0,.43,'#8ba6ac');});
    destination(-170,15,'Las Vegas',(x,y)=>{cone(x,y,0,1.42,0,1.82,'#798299',4);
      for(const side of [-1,1]){box(x+side*1.36,y-.27,0,.42,.55,1.75,'#ad8db0');
        for(let j=0;j<5;j++)glow(x+side*1.36+.18,y+.3,.23+j*.32,.35,j%2?'#ff86c8':'#85ecfa');}});
    destination(-155,-45,'Yellowstone',(x,y)=>{shore(x,y,1.59);cone(x,y,0,.65,.31,.52,'#e1d1bb',8);
      for(let i=0;i<5;i++){const h=.5+i*.35+.15*Math.sin(t*1.7+i),a=i*2;
        cone(x+Math.cos(a)*.12,y+Math.sin(a)*.12,h,.09+i*.045,.15+i*.06,.28,'#d5e4e6',7);}});
    destination(-95,-80,'Canadá',(x,y)=>{shore(x,y,2.23);for(const [dx,dy] of [[-1.75,-.72],[-1.43,.72],[1.38,-1.2]])tree(x+dx,y+dy,1.36);
      peak(x-.38,y-1.23,1.28,2.1,'#929bb5','#ece3e4');});
    destination(-85,55,'Virginia',(x,y)=>{box(x-.98,y-.65,0,1.96,1.3,.92,'#ba8f90');box(x-1.09,y-.69,.92,2.18,1.5,.27,'#d6c3b8');
      for(const dx of [-.8,-.26,.26,.8])cone(x+dx,y+.67,0,.087,.083,.93,'#f5e1cc');
      cone(x,y,1.17,.60,.24,.40,'#9ba4a8');});
    destination(-102,70,'West Virginia',(x,y)=>{for(let i=-4;i<=4;i++){const dx=i*.34,top=.43+(1-(i/4)**2)*.78;
      line([x+dx,y,top],[x+dx,y,1.54],'#ae8886',.06);
      if(i<4)line([x+dx,y,top],[x+dx+.34,y,.43+(1-((i+1)/4)**2)*.78],'#916f74',.11);}
      box(x-1.52,y-.25,1.5,3.04,.50,.12,'#b49b94');});
    destination(180,-70,'India',(x,y)=>{box(x-1.3,y-.84,0,2.6,1.68,.24,'#dfbfad');box(x-.65,y-.5,.24,1.3,1,.83,'#f3dfcf');
      cone(x,y,1.07,.59,.5,.36,'#faeadd');cone(x,y,1.43,.5,.1,.48,'#f2dccb');
      for(const dx of [-1.07,1.07])for(const dy of [-.62,.62]){cone(x+dx,y+dy,.24,.135,.09,1.16,'#f8e8d9');cone(x+dx,y+dy,1.4,.15,0,.24,'#d9af9d');}});
    destination(50,-95,'Suiza',(x,y)=>{peak(x-.63,y-.4,1.76,3.1,'#9092aa','#f0e8ee');peak(x+.84,y+.41,1.15,2.03,'#a4a1b3','#f6ecee');});
    runway(-5,0,28);runway(149,36,30);
    for(const [x,y,fn] of [[.35,-3.05,tower],[-3.9,-2.9,hangar],[3.5,-2.15,sock],[12,-2.8,hangar],[17,2.9,lamp],[89,-51,blossom],[165,33.6,cake],[171,32.9,hangar],[156,38.6,sock]])item(x,y,()=>fn(x,y,1));
    for(let k=0;k<7;k++){
      const a=k*2*Math.PI/7,x=90+Math.cos(a)*2.85,y=-48+Math.sin(a)*2.85;
      item(x,y,()=>{balloon(x,y,k);glow(x,y,1.72,.7,rainbow[k],.56);});
      const xx=163+k*.64;item(xx,32.1,()=>balloon(xx,32.1,k));
    }
    if(visible(.35,-3.05))item(.35,-3.05,()=>glow(.35,-3.05,3.9,.85,'#ff968b',.65+.2*Math.sin(t*2)));
    for(let k=0;k<10;k++){const x=-4+k*1.02,y=2.8+.31*Math.sin(k*.75);
      if(k===0||k===9)item(x,y,()=>line([x,y,0],[x,y,1.26],'#73677e',.05));
      const z=1.22-.34*Math.sin(Math.PI*k/9);
      item(x,y,()=>{if(k<9)line([x,y,z],[x+1.02,2.8+.31*Math.sin((k+1)*.75),1.22-.34*Math.sin(Math.PI*(k+1)/9)],'#81728b',.023);
        cone(x,y,z-.11,.06,.07,.10,'#ffdbbc');glow(x,y,z-.09,.54,'#ffb988',.87);});
    }
    item(cx,cy,()=>plane(cx,cy,lift));objects.sort((a,b)=>a[0]-b[0]);objects.forEach(obj=>obj[1]());
    const wash=ctx.createLinearGradient(0,0,w*.66,h);wash.addColorStop(0,'rgba(248,182,185,.17)');wash.addColorStop(.48,'rgba(247,203,189,.035)');wash.addColorStop(1,'rgba(107,92,151,.18)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  };
})();
