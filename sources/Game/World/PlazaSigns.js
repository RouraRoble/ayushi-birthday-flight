import * as THREE from 'three/webgpu'
import {InteractivePoints} from '../InteractivePoints.js'

function badge(name,ink) {
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=160
    const c=canvas.getContext('2d')
    c.fillStyle='#fff4df';c.beginPath();c.roundRect(7,5,178,148,25);c.fill()
    c.strokeStyle='#514357';c.lineWidth=5;c.stroke()
    c.save();c.translate(51,20);c.fillStyle=ink
    if(name==='Discord'){
        c.fill(new Path2D('M8 58 Q8 30 21 13 L34 10 L37 16 Q46 13 55 16 L58 10 L71 13 Q84 35 84 58 Q74 67 63 68 L57 61 Q46 65 34 61 L29 68 Q16 65 8 58Z'))
        c.fillStyle='#fff4df'
        for(const x of [32,60]){c.beginPath();c.ellipse(x,43,5.8,8,0,0,Math.PI*2);c.fill()}
    }else if(name==='Twitch'){
        c.fill(new Path2D('M9 9 L84 9 L84 53 L62 73 L46 73 L34 85 L34 73 L15 73 L15 59 L8 59Z'))
        c.fillStyle='#fff4df';c.fill(new Path2D('M23 18 H74 V48 L60 62 H46 L38 69 V62 H23Z'))
        c.fillStyle=ink;c.fillRect(39,28,6,19);c.fillRect(56,28,6,19)
    }else if(name==='Google'){
        c.lineWidth=13
        for(const [a,b,tint] of [[.78,1.72,'#4285f4'],[1.72,2.88,'#34a853'],[2.88,3.66,'#fbbc05'],[3.66,5.55,'#ea4335']]){
            c.strokeStyle=tint;c.beginPath();c.arc(44,44,29,a,b);c.stroke()
        }
        c.fillStyle='#4285f4';c.fill(new Path2D('M44 39 H79 Q80 61 65 71 L56 61 Q63 56 65 50 H44Z'))
    }else{
        c.fill(new Path2D('M43 23 Q67 26 91 18 Q84 39 63 42 Q73 43 82 40 Q72 57 54 56 L44 56Z'))
        c.beginPath();c.arc(32,45,23,0,Math.PI*2);c.arc(32,45,10,0,Math.PI*2,true);c.fill()
    }
    c.restore();c.fillStyle='#32283c';c.textAlign='center';c.font='bold 24px Nunito, sans-serif';c.fillText(name,96,133)
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace
    return new THREE.SpriteMaterial({map:texture,transparent:true,alphaTest:.2,depthWrite:false,toneMapped:false})
}
export function addPlazaSigns(area) {
    const icons=[['Discord','#5865f2'],['Twitch','#8352c3'],['Google','#4285f4'],['OnlyFans','#00a6d8']]
    icons.forEach(([name,ink],i)=>{
        const p=area.center.clone()
        p.x+= (i-1.5)*2.1; p.z-= (i-1.5)*2.1-2.1;p.y+=2.35
        const item=area.game.interactivePoints.create(p,name,InteractivePoints.ALIGN_RIGHT,InteractivePoints.STATE_CONCEALED,
            name==='OnlyFans'?()=>area.fans.pop():null)
        item.plazaIcon=name
        const sprite=new THREE.Sprite(badge(name,ink))
        sprite.position.copy(p);sprite.scale.set(2.55,2.12,1);sprite.name=name
        area.game.scene.add(sprite)
    })
}
