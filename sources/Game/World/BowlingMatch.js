import * as THREE from 'three/webgpu'
import {action,el} from '../ArcadeDialog.js'
import {beginScore,finishScore,openScores} from '../Scoreboard.js'

const up = new THREE.Vector3(0,1,0)
const clamp = THREE.MathUtils.clamp

export class BowlingMatch {
    constructor(lane) {
        this.lane=lane;this.game=lane.game
        this.origin=lane.ball.basePosition
        const head=lane.pins.items.reduce((a,b)=>a.basePosition.distanceToSquared(this.origin)<b.basePosition.distanceToSquared(this.origin)?a:b)
        this.forward=head.basePosition.clone().sub(this.origin).setY(0).normalize()
        this.mid=this.origin.clone().lerp(head.basePosition,.45)
        this.aim=new THREE.ArrowHelper(this.forward,this.origin.clone(),5.8,0xffc463,.85,.52)
        this.aim.visible=false;this.game.scene.add(this.aim)
        this.hud=el('section',null,'bowling-controls')
        this.hud.setAttribute('aria-label','Mandos de la bolera');this.hud.hidden=true
        this.status=el('strong');this.status.setAttribute('role','status')
        const exit=action('×',()=>this.leave(true));exit.className='bowling-exit';exit.setAttribute('aria-label','Salir de la bolera')
        const label=el('label','Ángulo de tiro'),slider=el('input')
        slider.id='lane-angle';label.htmlFor=slider.id;slider.type='range';slider.min='-18';slider.max='18';slider.step='1';this.slider=slider
        slider.oninput=()=>this.setAngle(Number(slider.value))
        this.throwButton=action('Lanzar',()=>this.phase==='done'?this.start():this.roll())
        this.bumpers=action('Barreras',()=>{lane.bumpers.toggle();this.bumpers.setAttribute('aria-pressed',String(lane.bumpers.active))})
        const scores=action('Récords',()=>openScores('bowling'))
        const row=el('div',null,'bowling-actions');row.append(this.throwButton,this.bumpers,scores)
        this.hud.append(this.status,exit,label,slider,row)
        document.body.append(this.hud)
    }
    enter() {
        const flight=this.game.birthday
        if(flight.kind!=='free')return
        if(this.active)return
        flight.visitBuilding(this.lane.launchPoint,'Bolera')
        this.active=true;flight.mode='bowling';flight.auto=false
        flight.navigation.overview()
        const view=this.game.view
        view.spherical.theta=Math.atan2(-this.forward.x,-this.forward.z)
        view.zoom.baseRatio=view.zoom.smoothedRatio=.12
        view.optimalArea.needsUpdate=true
        flight.setViewAngle(44);flight.dockFocus=this.mid
        const focus=view.focusPoint
        focus.trackedPosition.copy(this.mid);focus.position.copy(this.mid);focus.smoothedPosition.copy(this.mid)
        for(const id of ['flight-strip','touch-flight','tower-message'])document.getElementById(id).hidden=true
        this.hud.hidden=false
        this.start()
    }
    leave(restore) {
        if(!this.active)return
        this.active=false;this.hud.hidden=true;this.aim.visible=false;this.pointer=null
        if(restore)this.game.birthday.visitBuilding(this.lane.launchPoint,'Bolera')
    }
    start() {
        this.ticket=beginScore('bowling')
        this.lane.restart()
        this.throws=0;this.phase='ready';this.setAngle(0)
        this.refresh()
    }
    setAngle(degrees) {
        this.angle=clamp(degrees,-18,18)
        this.slider.value=String(Math.round(this.angle))
        this.slider.setAttribute('aria-valuetext',Math.round(Math.abs(this.angle))+' grados '+(this.angle<0?'a la izquierda':'a la derecha'))
        // Positive screen angle aims toward the right wall when looking down the lane.
        this.direction=this.forward.clone().applyAxisAngle(up,-THREE.MathUtils.degToRad(this.angle))
        this.aim.setDirection(this.direction)
    }
    refresh() {
        const count=this.lane.pins.items.filter(p=>p.isDown).length
        this.status.textContent=this.phase==='done'?count+' de 10 · Fin de partida':this.phase==='rolling'?'Bola en juego…':'Tiro '+(this.throws+1)+'/2 · '+(this.throws?count+' de 10':'Desliza la bola hacia los bolos')
        this.slider.disabled=this.phase!=='ready';this.throwButton.disabled=this.phase==='rolling'
        this.throwButton.textContent=this.phase==='done'?'Otra partida':'Lanzar'
        this.bumpers.setAttribute('aria-pressed',String(this.lane.bumpers.active))
        this.aim.visible=this.phase==='ready'
    }
    screen(world) {
        const v=world.clone().project(this.game.view.camera), r=this.game.canvasElement.getBoundingClientRect()
        return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2,z:v.z}
    }
    grab(e) {
        if(this.pointer || this.game.birthday.kind!=='free' || (this.active && this.phase!=='ready'))return false
        const ball=new THREE.Vector3().copy(this.lane.ball.body.translation()),p=this.screen(ball)
        if(!this.lane.frustum.isIn || Math.abs(p.z)>1 || Math.hypot(e.clientX-p.x,e.clientY-p.y)>(e.pointerType==='touch'?30:21))return false
        this.enter()
        this.pointer={id:e.pointerId,x:e.clientX,y:e.clientY}
        return true
    }
    cancelGrab() {
        this.pointer=null
    }
    drag(e) {
        if(e.pointerId!==this.pointer?.id)return false
        const dx=e.clientX-this.pointer.x,dy=this.pointer.y-e.clientY
        if(Math.hypot(dx,dy)>6)this.setAngle(THREE.MathUtils.radToDeg(Math.atan2(dx,Math.max(15,dy)))*.52)
        return true
    }
    release(e) {
        if(e.pointerId!==this.pointer?.id)return false
        const distance=Math.hypot(e.clientX-this.pointer.x,e.clientY-this.pointer.y)
        if(e.type==='pointerup'&&distance>12){this.drag(e);this.roll(clamp(16+distance*.08,16,29))}
        this.pointer=null
        return true
    }
    roll(speed=23) {
        if(this.phase!=='ready')return
        this.throws++;this.phase='rolling';this.elapsed=0;this.refresh()
        const {body}=this.lane.ball
        body.wakeUp()
        body.setLinvel(this.direction.clone().multiplyScalar(speed),true)
        body.setAngvel(new THREE.Vector3(this.direction.z,0,-this.direction.x).multiplyScalar(speed),true)
    }
    update(dt) {
        if(!this.active)return
        if(this.game.birthday.mode!=='bowling'){this.leave(false);return}
        if(this.phase!=='rolling')return
        this.elapsed+=dt
        const count=this.lane.pins.items.filter(pin=>pin.isDown).length
        if(this.elapsed<2.7 || (count!==10 && this.elapsed<5.3 && !this.lane.ball.body.isSleeping()))return
        if(count===10 || this.throws===2) {
            this.phase='done';this.refresh();finishScore('bowling',count,this.throws,this.ticket)
        } else {
            this.lane.ball.reset();this.phase='ready';this.refresh()
        }
    }
}
