/* An orthographic, hand-built miniature in world coordinates. */
(() => {
  const tones = {sand:'#eda65f', light:'#ffdb9a', dark:'#bc7450', red:'#e75832', cream:'#ffeed0', pine:'#527356', trunk:'#895e43'};
  const rainbow = ['#ef5741','#fa872d','#fbc748','#70ab75','#5eabbe','#697bb6','#a175ab'];
  function tint(hex, amount) {
    const rgb = [1,3,5].map(i => Math.max(0, Math.min(255, parseInt(hex.slice(i,i+2),16) + amount)));
    return 'rgb('+rgb.join(',')+')';
  }
  function random(n) { const value = Math.sin(n * 134.17 + 93.8) * 4587.8; return value-Math.floor(value); }
  // Geometry and object footprints are shared across frames; islands have no spawning seam.
  function island(x,y,rx,ry,seed,land,coast){
    const points=Array.from({length:44},(_,i)=>{
      const a=i*Math.PI/22;
      const radius=1+.09*Math.sin(3*a+seed)+.06*Math.cos(5*a-seed)+.025*Math.sin(8*a+seed);
      return [Math.cos(a)*rx*radius,Math.sin(a)*ry*radius];
    });
    return {x,y,rx,ry,land,coast,points};
  }
  const islands=[
    island(1,-.7,10,6.65,.3,'#98bea5','#efccae'),
    island(26,-11,8.4,6.55,2.1,'#9ab4ad','#d4c7a9'),
    island(52,4,7.1,5.9,3.9,'#a7be92','#dec3a1'),
    island(12.4,-.85,1.85,1.05,2,'#8abd9b','#e4cbab'),
    island(16,-4.2,1.1,.75,3,'#8fbaa4','#e5c5a9'),
    island(18.1,-6.1,1.45,.68,4,'#a4bd91','#d7c1a1'),
    island(35.5,-9,2.35,1.6,1,'#a2bea5','#e4cda7'),
    island(40.1,-6.4,1.7,1.14,2.6,'#91bbac','#e4caaa'),
    island(43.7,-3.5,1,.72,1,'#a5cbae','#e5c8a7'),
    island(-6.4,7.5,2.2,1.4,2,'#93c2a1','#e5caab'),
    island(27.8,-20.9,3.1,1.8,1,'#98bdab','#ddbba6'),
    island(57.4,12.2,2.2,1.45,4,'#91b49e','#dac2a8')
  ];
  const villages=[
    [-6.8,.3,'house',0],[-6.75,2.05,'pine',.8],[-5.3,3.55,'house',1],[-3.2,4.2,'blossom',.85],
    [4.7,-4.1,'house',2],[6.65,-3.35,'pine',.78],[4.2,3.65,'blossom',.7],
    [12.6,-.75,'light',1],[16,-4.2,'palm',.63],[18.2,-6,'rock',.65],
    [20.4,-10,'pine',.81],[21.6,-14.7,'house',0],[24,-15.55,'blossom',.79],
    [29.4,-15.20,'house',2],[31.1,-14.3,'pine',.82],[26,-6.7,'blossom',.82],
    [35.1,-9,'house',1],[36.6,-8.8,'pine',.75],[40.1,-6.4,'light',.8],[43.7,-3.5,'rock',.8],
    [48.1,5.9,'palm',.85],[55.65,3.8,'house',0],[56.55,5.55,'palm',.79],
    [-6.4,7.5,'palm',.8],[27.8,-20.9,'light',1],[57.4,12.2,'palm',.86]
  ];
  const seaMarks=Array.from({length:1050},(_,i)=>[random(1700+i*3)*100-24,random(1701+i*3)*66-36,random(1702+i*3)]);  window.drawWorld = function(canvas, progress=0, time=0, pose=null) {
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
    const ocean=ctx.createLinearGradient(0,0,w*.70,h);
    ocean.addColorStop(0,'#4699ac');ocean.addColorStop(.47,'#70b7bf');ocean.addColorStop(1,'#588eab');
    ctx.fillStyle=ocean;ctx.fillRect(0,0,w,h);
    const objects=[];
    function visible(x,y,margin=4){
      const [u,v]=px(x,y);return u>-s*margin && u<w+s*margin && v>-s*margin && v<h+s*margin;
    }
    function item(x,y,fn){if(visible(x,y))objects.push([x+y,fn]);}
    const span=Math.ceil(w/(s*3.52)+h/(s*1.6)+lift*.95+7);
    function islandPath(land,scale){
      ctx.beginPath();
      land.points.forEach(([dx,dy],i)=>{const uv=px(land.x+dx*scale,land.y+dy*scale,0);i?ctx.lineTo(...uv):ctx.moveTo(...uv)});ctx.closePath();
    }
    function strokePath(points,color,width){
      ctx.beginPath();points.forEach(([x,y],i)=>{const uv=px(x,y,0);i?ctx.lineTo(...uv):ctx.moveTo(...uv)});
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(.8,s*width);ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
    }
    for(const [x,y,k] of seaMarks){
      if(!visible(x,y,.8))continue;
      const swing=Math.sin(t*.75+k*9)*.13;
      strokePath([[x+swing,y],[x+.22+k*.44+swing,y-.06],[x+.29+k*.49+swing,y-.16]],k>.71?'#a6d8d5':'#78bcc4',.025);
    }
    for(const land of islands){
      if(!visible(land.x,land.y,land.rx*1.7+2))continue;
      for(const [scale,color] of [[1.24,'#79c4c3'],[1.13,'#95d4cc'],[1.047,'#cce9db'],[1.016,land.coast],[.929,land.land]]){
        islandPath(land,scale);ctx.fillStyle=color;ctx.fill();
      }
      // Alternate narrow foam lines follow the same shore outline as the beach.
      for(let i=0;i<44;i+=5){
        const a=land.points[i],b=land.points[(i+1)%44],r=1.065+.016*Math.sin(t+i);
        strokePath([[land.x+a[0]*r,land.y+a[1]*r],[land.x+b[0]*r,land.y+b[1]*r]],'#e2f5e8',.033);
      }
    }
    function estuary(land,points,bridgeAt){
      ctx.save();islandPath(land,1.044);ctx.clip();
      for(const [width,color] of [[.68,'#b8c69d'],[.49,'#6aada9'],[.33,'#7ac7c5']])strokePath(points,color,width);
      ctx.restore();
      const [x,y]=bridgeAt;
      item(x,y,()=>{box(x-.64,y-.24,.17,1.28,.48,.11,'#bc9286');
        for(const side of [-.24,.24]){
          line([x-.64,y+side,.52],[x+.64,y+side,.52],'#795e6b',.045);
          for(const d of [-.6,0,.6])line([x+d,y+side,.25],[x+d,y+side,.52],'#967382',.052);
        }});
    }
    estuary(islands[0],[[-1.2,-7.7],[-1.7,-5.2],[-2.6,-4.55],[-3.3,-4.0],[-4.7,-4.22],[-6.2,-3.6],[-7.4,-2.15],[-9.9,-1.92]],[-6.85,-2.85]);
    estuary(islands[1],[[33.8,-17.6],[32.1,-15.6],[31.7,-13.6],[31.2,-12.2],[31.7,-10.4],[31.4,-9.15],[32.3,-7.58],[34.8,-6.3]],[31.55,-10.95]);
    for(const [x,y,type,q] of villages)item(x,y,()=>{
      if(type==='house')cottage(x,y,q);
      else if(type==='pine')tree(x,y,q);
      else if(type==='palm')palm(x,y,q);
      else if(type==='blossom')blossom(x,y,q);
      else if(type==='light')beacon(x,y);
      else cone(x,y,0,.42*q,.19*q,.39*q,'#aa94a1',5);
    });
    function sailboat(x,y,k){
      if(!visible(x,y))return;
      item(x,y,()=>{
        const z=.09+.030*Math.sin(t*1.5+k);
        poly([[x-.67,y,.05],[x-.36,y-.22,.05],[x+.52,y-.21,.05],[x+.74,y,.05],[x+.25,y+.23,.05],[x-.4,y+.22,.05]],'#815f70');
        line([x,y,z],[x,y,z+1.34],'#766b75',.033);
        poly([[x,y,z+1.32],[x,y,z+.22],[x-.62,y,z+.24]],k===1?'#f1a7a8':'#fff2d8');
        poly([[x+.07,y,z+1.08],[x+.58,y,z+.19],[x+.07,y,z+.21]],'#f3bc89');
      });
    }
    sailboat(11,-4.7,1);sailboat(20,-3.8,2);sailboat(35.9,-4.6,1);sailboat(44.9,.75,2);    function runway(start,y,length){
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
    // Local ground layers are drawn before the individually depth-sorted buildings and props.
    function billboard(x,y,z,text,fill,ink,size){
      const [u,v]=px(x,y,z);
      ctx.save(); ctx.translate(u,v); ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='900 '+Math.max(9,s*size)+'px Arial';
      const width=ctx.measureText(text).width+s*.24, height=Math.max(13,s*size*1.55);
      ctx.fillStyle='#332e4940'; ctx.fillRect(-width/2+2,-height/2+3,width,height);
      ctx.fillStyle=fill;ctx.fillRect(-width/2,-height/2,width,height);
      ctx.fillStyle=ink;ctx.fillText(text,0,0);ctx.restore();
    }
    function dot(x,y,z,r,color){
      const [u,v]=px(x,y,z);ctx.fillStyle=color;ctx.beginPath();ctx.arc(u,v,s*r,0,Math.PI*2);ctx.fill();
    }
    function pennants(x,y,dx,dy,count){
      for(const side of [0,1])line([x+dx*side,y+dy*side,0],[x+dx*side,y+dy*side,1.93],'#6f6378',.045);
      for(let i=0;i<count;i++){
        const a=i/count,b=(i+1)/count,z=f=>1.92-.28*Math.sin(Math.PI*f);
        line([x+dx*a,y+dy*a,z(a)],[x+dx*b,y+dy*b,z(b)],'#765c70',.027);
        poly([[x+dx*(a+.015),y+dy*(a+.015),z(a)-.01],[x+dx*(b-.012),y+dy*(b-.012),z(b)-.01],[x+dx*(a+b)/2,y+dy*(a+b)/2,z((a+b)/2)-.3]],rainbow[i%7]);
      }
    }
    function gift(x,y,k){
      const c=['#ec88aa','#81c9b7','#e8a072'][k%3],r=.34;
      box(x-r,y-r,0,r*2,r*2,.48,c);box(x-r-.02,y-r-.02,.47,r*2+.04,r*2+.04,.10,tint(c,18));
      box(x-.06,y-r-.023,0,.12,.02,.57,'#fff1c1');rect(x-.06,y-r,.576,.12,r*2,'#fff1c1');
      rect(x-r,y-.05,.577,r*2,.10,'#fff1c1');
      for(const side of [-1,1])line([x,y,.59],[x+side*.16,y,.71],'#fff0c7',.065);
    }
    function terminal(x,y){
      shadow(x,y,2.05);box(x-1.92,y-.76,0,3.84,1.52,.19,'#edd2be');
      box(x-1.79,y-.69,.19,3.58,1.38,1.01,'#528399');
      for(let i=0;i<10;i++){
        const xx=x-1.72+i*.35;
        poly([[xx,y+.70,.31],[xx+.29,y+.70,.31],[xx+.29,y+.70,1.09],[xx,y+.70,1.09]],i%3?'#9ed4d9':'#ffe0a9');
        line([xx,y+.71,.65],[xx+.29,y+.71,.65],'#70899a',.027);
      }
      for(let i=0;i<4;i++)box(x+1.79,y-.59+i*.31,.3,.018,.25,.72,'#9fc9cd');
      for(let i=0;i<7;i++){
        const xx=x-1.99+i*.57;
        const profile=[[-1.06,1.16],[-.54,1.53],[.16,1.58],[.62,1.45],[.95,1.23]];
        for(let j=0;j<4;j++){
          const [ya,za]=profile[j],[yb,zb]=profile[j+1];
          poly([[xx,y+ya,za],[xx+.565,y+ya,za],[xx+.565,y+yb,zb],[xx,y+yb,zb]],['#6ba8bc','#f6e5d4','#eee5e3','#b8dce1'][j]);
          line([xx,y+ya,za+.01],[xx,y+yb,zb+.01],'#eff6f0',.032);
        }
      }
      box(x-.6,y+.72,.55,1.2,.81,.37,'#a5c4cb');
      for(let j=0;j<5;j++)box(x-.49+j*.21,y+1.53,.61,.13,.025,.2,'#547990');
      billboard(x+.32,y+.84,1.09,'BCN · EL PRAT','#264b69','#ffebba',.29);
    }
    function basilica(x,y){
      box(x-1.07,y-.59,0,2.14,1.18,.23,'#ccad9e');box(x-.86,y-.41,.23,1.72,.82,.89,'#eac99e');
      poly([[x-.88,y+.42,1.12],[x,y+.42,1.85],[x+.88,y+.42,1.12]],'#e6c398');
      for(let i=0;i<5;i++){
        const xx=x-.68+i*.34,base=1.02,ht=[1.13,1.64,2,1.64,1.13][i];
        cone(xx,y-.16,base,.23,.125,ht,'#dbb791',7);
        for(let j=0;j<3;j++)dot(xx+.028,y-.02,base+ht*(.25+.19*j),.046,'#70615f');
        cone(xx,y-.16,base+ht,.15,.055,.21,i%2?'#c57592':'#75afa6',5);
        dot(xx,y-.16,base+ht+.24,.07,'#f5d59e');
      }
      for(const dx of [-.48,0,.48]){box(x+dx-.105,y+.416,.24,.21,.018,.45,'#826979');cone(x+dx,y+.42,.69,.114,0,.20,'#ad8996',5);}
      dot(x,y+.43,1.12,.18,'#b7738a');dot(x,y+.44,1.12,.104,'#7fc0c6');
    }
    function suitcase(x,y){
      shadow(x,y,.61);
      for(const dx of [-.3,.3]) dot(x+dx,y+.19,.13,.105,'#4d455b');
      box(x-.48,y-.22,.18,.96,.44,.68,'#ef916f');box(x-.18,y-.08,.86,.36,.12,.13,'#64556c');
      for(const dx of [-.32,.24]) box(x+dx,y+.22,.18,.08,.025,.68,'#ffca95');
      for(const dx of [-.12,.12])dot(x+dx,y+.24,.63,.045,'#42394c');
      cone(x+.18,y,.87,.23,0,.43,'#60b8bc',6);dot(x+.18,y,1.30,.065,'#ffe0a5');
    }
    function barcelona(){
      if(!visible(0,0,16))return;
      rect(-2.35,-3.75,.002,4.4,2.1,'#b4b9b7');
      runway(-5,0,12);
      item(-.15,-2.7,()=>terminal(-.15,-2.7));
      item(-3.95,-1.48,()=>basilica(-3.95,-1.48));
      item(1.2,-4.3,()=>tower(1.2,-4.3));
      item(-2.15,1.61,()=>{suitcase(-2.15,1.61);billboard(-2.15,1.61,1.64,'VIP: MALETA','#a44d78','#fff1df',.21)});
      item(1.45,2.5,()=>gift(1.45,2.5,1));item(2.15,2.9,()=>gift(2.15,2.9,0));
      item(2.10,2.1,()=>pennants(.62,2.12,3.1,0,8));
      for(const [x,y] of [[-5.7,-1.9],[3.65,-2.25],[5.05,-2.45],[-3.9,2.4]])item(x,y,()=>palm(x,y,.84));
      item(5.5,-2,()=>sock(5.5,-2));label(-1.15,.35,'BCN');
    }
    function skyscraper(x,y,width,depth,height,stone,empire=false){
      shadow(x,y,width);const xx=x-width/2,yy=y-depth/2;
      box(xx,yy,0,width,depth,height,stone);
      const rows=Math.floor(height/.32),cols=Math.max(2,Math.floor(width/.23));
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const a=xx+.08+i*(width-.07)/cols,z=.14+j*.32;
        poly([[a,yy+depth+.015,z],[a+.10,yy+depth+.015,z],[a+.10,yy+depth+.015,z+.14],[a,yy+depth+.015,z+.14]],(i*3+j)%5<2?'#ffdea2':'#acd1da');
      }
      for(let j=0;j<rows;j++)line([xx+width+.01,yy+.08,.19+j*.32],[xx+width+.01,yy+depth-.07,.19+j*.32],'#91b4bf',.045);
      box(xx-.045,yy-.045,height,width+.09,depth+.09,.11,tint(stone,14));
      if(empire){
        box(x-width*.34,y-depth*.34,height+.10,width*.68,depth*.68,.54,'#9bb7c0');
        box(x-width*.19,y-depth*.19,height+.64,width*.38,depth*.38,.32,'#c6d7d6');
        cone(x,y,height+.96,width*.19,.08,.32,'#bdd2d1',4);
        line([x,y,height+1.17],[x,y,height+1.85],'#b4c4c9',.043);dot(x,y,height+1.85,.06,'#ff8796');
      }else box(x-.19,y-.15,height+.11,.38,.31,.17,'#748798');
    }
    function liberty(x,y){
      cone(x,y,0,.81,.70,.17,'#aeb5a4',6);
      box(x-.38,y-.38,.17,.76,.76,.53,'#c6af94');box(x-.45,y-.45,.68,.90,.90,.11,'#e3ceb0');
      cone(x,y,.79,.43,.20,1.12,'#64a99b',7);
      for(let i=-1;i<=1;i++)line([x+i*.11,y+.18,1.73],[x+i*.22,y+.25,.86],'#88c1af',.045);
      line([x-.08,y,1.78],[x-.44,y+.02,2.20],'#66ab9a',.16);line([x-.44,y+.02,2.20],[x-.53,y+.02,2.61],'#78b6a1',.125);
      cone(x-.53,y+.02,2.58,.16,.11,.13,'#bd9267');cone(x-.53,y+.02,2.71,.12,0,.35,'#ffc774',5);glow(x-.53,y+.02,2.85,.58,'#ffc786');
      box(x+.13,y+.05,1.46,.30,.15,.47,'#589c8e');dot(x,y,1.99,.19,'#8ac2ab');
      for(let i=0;i<7;i++){const a=i*Math.PI/6;line([x,y,2],[x+.39*Math.cos(a),y,2+.39*Math.sin(a)],'#79b6a1',.05);}
    }
    function cab(x,y){
      shadow(x,y,.57);box(x-.55,y-.26,.13,1.1,.52,.28,'#ffbf44');box(x-.23,y-.22,.41,.55,.44,.24,'#e4a32d');
      box(x-.18,y+.22,.44,.41,.013,.15,'#465f78');box(x-.1,y-.10,.65,.24,.20,.09,'#ffe6a6');
      for(const dx of [-.31,.33])dot(x+dx,y+.27,.16,.11,'#494759');dot(x+.54,y+.18,.3,.049,'#fff4ce');
    }
    function pizzaRat(x,y){
      const tri=[[x-.48,y-.33,.27],[x+.54,y-.33,.27],[x+.06,y+.82,.20]];
      poly(tri,'#ffc765');line(tri[0],tri[1],'#bd7243',.18);
      for(const [dx,dy] of [[-.18,-.13],[.23,.03],[.02,.35]])dot(x+dx,y+dy,.29,.095,'#c85649');
      cone(x-.63,y-.47,.06,.32,.19,.30,'#797b90',6);cone(x-.35,y-.44,.16,.18,.06,.17,'#9b91a3');
      dot(x-.59,y-.49,.43,.095,'#e6a3ae');dot(x-.37,y-.40,.36,.036,'#282739');
      line([x-.86,y-.49,.12],[x-1.12,y-.32,.11],'#d197a5',.05);
    }
    function newYork(){
      if(!visible(26,-11,17))return;
      const x=26,y=-11;
      
      rect(x-5,y-4,.01,9.6,7.1,'#9b9fae');
      for(const dy of [-3.85,-.15,2.25]){rect(x-5,y+dy,.02,9.6,.83,'#646776');for(let k=0;k<12;k++)rect(x-4.7+k*.8,y+dy+.39,.03,.35,.038,'#edd49e');}
      rect(x+.75,y-3.95,.022,.84,7,'#646776');
      for(let i=0;i<5;i++)rect(x+.75+i*.18,y-.14,.03,.1,.8,'#e0d9d3');
      for(const [dx,dy,w,d,h,c,spire] of [[-3.9,-2.0,.83,.83,2.85,'#888ead'],[-2.58,-2.46,1.03,.96,3.55,'#708a9e',1],[-1.48,-2.85,.8,.81,2.65,'#998b9b'],[-.61,-2.18,.79,.9,1.99,'#b88380'],[.27,-2,.83,.82,2.45,'#937f9e'],[2.3,-2.1,1,.96,2.75,'#7e94a8']]){
        item(x+dx,y+dy,()=>skyscraper(x+dx,y+dy,w,d,h,c,spire));
      }
      item(x-1.05,y-1.20,()=>billboard(x-1.05,y-1.20,1.43,'BROADWAY','#c44c81','#fff3b1',.27));
      item(x+2.55,y+3.80,()=>liberty(x+2.55,y+3.80));
      item(x-2.65,y+1.05,()=>{pizzaRat(x-2.65,y+1.05);billboard(x-2.75,y+1.05,1.12,'PIZZA RAT','#51445d','#ffe5af',.21)});
      for(const [dy,offset] of [[.14,0],[2.64,3]]){const xx=x-4.3+(t*.76+offset)%8.4;item(xx,y+dy,()=>cab(xx,y+dy));}
      item(x+3.1,y+.7,()=>lamp(x+3.1,y+.7));label(x+1.05,y+.9,'NYC');
    }
    function parasol(x,y,color){
      line([x,y,0],[x,y,1.08],'#886d75',.042);
      const rim=ring(x,y,.97,.59,8);
      for(let j=0;j<8;j++)poly([[x,y,1.26],rim[j],rim[(j+1)%8]],j%2?color:'#fff0cf');
      rect(x-.47,y+.24,.01,.40,.8,color);rect(x-.47,y+.42,.02,.40,.08,'#fff0cf');
    }
    function teide(x,y){
      const levels=[[0,2.35,1.66,.71,'#9c7d8d'],[.71,1.66,.99,.98,'#aa8897'],[1.69,.99,.43,.92,'#b399a0'],[2.61,.43,.15,.36,'#f4dcd1']];
      for(const [z,lo,hi,h,col] of levels)cone(x,y,z,lo,hi,h,col,9);
      line([x+.04,y+.42,2.56],[x+.22,y+.75,1.78],'#e3c3bf',.05);
      line([x+.22,y+.75,1.78],[x+.13,y+1.28,1.02],'#c0a3ac',.055);
    }
    function tenerife(){
      if(!visible(52,4,19))return;
      const x=52,y=4;
      item(x-2.60,y-2.8,()=>teide(x-2.60,y-2.8));
      item(x+1.62,y-1.56,()=>{cake(x+1.62,y-1.56);glow(x+1.62,y-1.56,1.5,1.05,'#ffd589',.59)});
      item(x-2.3,y+1,()=>parasol(x-2.3,y+1,'#e08084'));
      item(x-3.5,y+.32,()=>parasol(x-3.5,y+.32,'#77adaf'));
      for(const [dx,dy,q] of [[2.33,-2.72,1.25],[-4.95,1.4,1.06],[2.85,1.02,.84]])item(x+dx,y+dy,()=>palm(x+dx,y+dy,q));
      for(let i=0;i<7;i++){const xx=x-.85+i*.46,yy=y-2.66;item(xx,yy,()=>balloon(xx,yy,i));}
      item(x+1.8,y+1.75,()=>gift(x+1.8,y+1.75,0));item(x+2.45,y+1.95,()=>gift(x+2.45,y+1.95,2));
      item(x+.1,y-1.04,()=>pennants(x-1.75,y-1.04,3.65,0,9));
      item(x-1.1,y+2.05,()=>{const xx=x-1.1,yy=y+2.05;
        for(let i=0;i<6;i++){const dx=i*.19,z=.18+.34*Math.pow((i-2.5)/2.5,2);dot(xx+dx,yy,z,.16,'#ecc74e');}
        dot(xx+.31,yy,.28,.06,'#474256');dot(xx+.56,yy,.24,.06,'#474256');line([xx+.30,yy,.28],[xx+.56,yy,.24],'#474256',.052);
        billboard(xx+.23,yy,.93,'PLÁTANO VIP','#497d76','#fff0bb',.20);
      });
    }
    function flightStar(star,index){
      const z=star.z??2.6,phase=t*2.5+index*.83,hover=.15*Math.sin(phase),[u,v]=px(star.x,star.y,z+hover);
      const size=s*.68,flash=star.flash||0;
      ctx.save();ctx.translate(u,v);
      if(star.taken){
        const f=Math.min(1,flash/.65),out=1-f;
        ctx.globalAlpha=f;ctx.strokeStyle='#fff0a0';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(0,0,size*(.7+out*1.9),0,Math.PI*2);ctx.stroke();
        for(let i=0;i<11;i++){
          const a=i*2.399+index,r=size*(.45+out*(1.1+(i%3)*.3));
          ctx.fillStyle=i%2?'#ffe790':'#fff8df';ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r+out*out*size*.44,Math.max(1,size*.14*f),Math.max(1,size*.14*f));
        }
        ctx.restore();return;
      }
      const aura=ctx.createRadialGradient(0,0,0,0,0,size*1.8);
      aura.addColorStop(0,'rgba(255,208,90,.76)');aura.addColorStop(.45,'rgba(255,208,97,.38)');aura.addColorStop(1,'rgba(255,225,138,0)');
      ctx.fillStyle=aura;ctx.fillRect(-size*1.8,-size*1.8,size*3.6,size*3.6);
      ctx.rotate(Math.sin(phase*.65)*.13);
      const pts=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,r=size*(i%2?.46:1);return [Math.cos(a)*r*(.88+.12*Math.cos(phase)),Math.sin(a)*r]});
      ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.lineJoin='round';ctx.lineWidth=Math.max(2,s*.09);ctx.strokeStyle='#a65e4e';ctx.stroke();
      for(let i=0;i<10;i++){
        ctx.beginPath();ctx.moveTo(-size*.08,-size*.1);ctx.lineTo(...pts[i]);ctx.lineTo(...pts[(i+1)%10]);ctx.closePath();
        ctx.fillStyle=['#fff3b0','#ffca55','#ffe684','#f3a355','#ffdfa0'][i%5];ctx.fill();
      }
      ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.strokeStyle='#fff5ac';ctx.lineWidth=Math.max(1,s*.032);ctx.stroke();
      for(let i=0;i<3;i++){
        const a=phase*.62+i*2.094,r=size*(1.08+.15*Math.sin(phase+i)),x=Math.cos(a)*r,y=Math.sin(a)*r*.81,q=size*(.09+.06*Math.sin(phase*1.3+i));
        ctx.beginPath();ctx.moveTo(x,y-q*1.7);ctx.lineTo(x+q*.4,y-q*.3);ctx.lineTo(x+q,y);ctx.lineTo(x+q*.35,y+q*.3);ctx.lineTo(x,y+q*1.7);ctx.lineTo(x-q*.38,y+q*.24);ctx.lineTo(x-q,y);ctx.lineTo(x-q*.3,y-q*.2);ctx.closePath();ctx.fillStyle='#fff9d4';ctx.fill();
      }
      ctx.restore();
    }
    barcelona();newYork();tenerife();
    for(const [i,star] of (pose?.stars||[]).entries()){
      if((star.taken&&!star.flash)||!visible(star.x,star.y))continue;
      if(!star.taken){
        const [u,v]=px(star.x,star.y,.02);ctx.strokeStyle='rgba(255,246,172,.65)';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.ellipse(u,v,s*.53,s*.19,0,0,2*Math.PI);ctx.stroke();
      }
      item(star.x,star.y,()=>flightStar(star,i));
    }    item(cx,cy,()=>plane(cx,cy,lift));objects.sort((a,b)=>a[0]-b[0]);objects.forEach(obj=>obj[1]());
    const wash=ctx.createLinearGradient(0,0,w*.66,h);wash.addColorStop(0,'rgba(248,182,185,.17)');wash.addColorStop(.48,'rgba(247,203,189,.035)');wash.addColorStop(1,'rgba(107,92,151,.18)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  };
})();
