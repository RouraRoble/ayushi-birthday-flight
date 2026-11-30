import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { MeshDefaultMaterial } from './Materials/MeshDefaultMaterial.js'
import { BirthdayRunway } from './World/BirthdayRunway.js'
import { createBirthdayLandmark, addDestinationCard } from './World/BirthdayLandmarks.js'
import { BirthdayWords } from './World/BirthdayWords.js'
import { openBirthdayCard, setCardPreview, prepareCard } from './BirthdayCards.js'
import { DestinationAlbum, postcardAt } from './DestinationAlbum.js'
import { FlightAttitude, angleDifference } from './FlightAttitude.js'
import { FlightNavigation, enableSecondFinger } from './FlightNavigation.js'
import { InteractivePoints } from './InteractivePoints.js'
import { facilities, placePins } from './AirfieldMap.js'
import { gameNames, openGame } from './TerminalGames.js'
import { beginScore, finishScore, openScores } from './Scoreboard.js'
import { flightSpeed } from './FlightSpeed.js'
import { approachLength, cruiseHeight, flightLift, manualApproachDistance, parkedHeight } from './FlightProfile.js'

const $=id=>document.getElementById(id)
const clamp=THREE.MathUtils.clamp
const starsPerLeg=[7,8,7,7,7]
const oneMinute=60
const worldLimit=96
const formatTime=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const yawBetween=(a,b)=>Math.atan2(b.z-a.z,b.x-a.x)
const phrase='¡Feliz cumpleaños, Ayushi! Sigue volando alto.'

const questions=[
    [],
    [
        ['Un corgi se ha sentado al volante del autobús de Londres. ¿Cómo llega a los pedales?', 'Pide un cojín de la reina','Ladra en tercera marcha','Se alarga los lunes','Arranca en primera y ladra en las rotondas.','Mira la longitud de las patas antes de darle las llaves.'],
        ['El Big Ben da las cinco. ¿Qué pide el cartero con su taza de té?', 'La última galleta','Una rueda de autobús','Un paraguas hervido','La galleta ha facturado dos migas.','La tetera acaba de llamar a control de calidad.']
    ],[
        ['Puppy, el perro de flores de Bilbao, necesita un corte de pelo. ¿A quién llama?', 'A un jardinero','A un afinador de txapelas','Al árbitro del Athletic','Sale con flequillo de petunias.','Puppy te señala la regadera con el hocico.'],
        ['Un pintxo viaja con todos sus ingredientes. ¿Qué usa de cinturón?', 'Su palillo','Dos recibos del aparcamiento','Una cuerda de guitarra','La aceituna llega sana y salva.','Se acaba de caer una anchoa en la cinta de equipajes.']
    ],[
        ['En Agra ves dos Taj Mahal, uno debajo del otro. ¿Qué se ha colado en la foto?', 'El reflejo del estanque','Una sucursal','Un Taj Mahal de repuesto','Dos monumentos en la postal. Una sola entrada.','Antes de llamar al arquitecto, mira el agua.'],
        ['Un mono de Agra te alquila sus prismáticos por un plátano. ¿Con qué ha firmado?', 'Una huella de su pata','Un sello de notaría','Una matrícula de taxi','El mono propone renovar el contrato mañana.','El mono se ha mirado las patas. Esa era la pista.']
    ],[
        ['Una rata de Manhattan remolca su cena por el metro. ¿Qué lleva en la boca?', 'Una porción de pizza','Un piano de cola','La Estatua de la Libertad','Ha pagado el billete con corteza extra.','La rata niega los hechos y se come la prueba.'],
        ['Libertad quiere encender las velas. ¿Qué tiene ya en alto?', 'Su antorcha','Una batidora','Un taxi amarillo','La tarta se ve desde Brooklyn.','Lleva un rato largo con el brazo levantado.']
    ],[
        ['El Teide quiere soplar las velas. ¿Qué le pide Protección Civil?', 'Un soplido suavecito','Un estornudo de lava','Una factura por cráter','El merengue sigue en su sitio.','Se ha elevado el nivel de alerta del bizcocho.'],
        ['Un plátano de Canarias llega con pajarita. ¿A qué fiesta viene?', 'Al cumpleaños de Ayushi','Al examen de pepino','Al congreso del grapado','El plátano ha venido con toda su piña.','Se ha puesto de gala por alguien. Pista: eres tú.']
    ]
]

function button(label,action) {
    const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;return b
}
function readSaved(key,defaultValue) {
    try{return JSON.parse(localStorage.getItem(key))??defaultValue}catch{return defaultValue}
}
function save(key,value) {try{localStorage.setItem(key,JSON.stringify(value))}catch{}}

export class BirthdayFlight {
    constructor(game) {
        this.game=game
        this.runway=new BirthdayRunway(game)
        this.track=this.runway.curve;this.stops=this.runway.stops
        this.landmarks=this.stops.map((stop,index)=>{
            const offset=stop.landmarkPosition.clone().sub(this.track.getPointAt(stop.u))
            const model=createBirthdayLandmark(game,index,offset.x>=offset.z?1:-1)
            model.position.copy(stop.landmarkPosition);game.scene.add(model)
            stop.cardAnchor=model.localToWorld(model.userData.cardAnchor.clone())
            return model
        })
        this.body=game.physicalVehicle.chassis.physical.body
        this.place=new THREE.Vector3();this.rotation=new THREE.Quaternion()
        this.groundRay=new game.RAPIER.Ray({x:0,y:50,z:0},{x:0,y:-1,z:0})
        this.clearance=0
        this.euler=new THREE.Euler(0,0,0,'YXZ')
        this.attitude=new FlightAttitude()
        this.attitude.reset(0)
        this.kind=null;this.boosting=false
        this.mode='intro';this.auto=false;this.joinU=null;this.u=0;this.heading=0
        this.held=new Set()
        this.city=0;this.collected=0;this.flightTime=0;this.cruiseAge=0
        this.album=new DestinationAlbum()
        this.postcards=new Map();this.activePost=null;this.arrivalPost=null;this.postProjection=new THREE.Vector3()
        this.postLayout=null
        for(const index of this.album.visited)
            this.postcards.set(index,addDestinationCard(this.landmarks[index],index))
        this.record=Number(readSaved('ayushi-hangar-palabras-record',0))||0
        this.words=new BirthdayWords(game,this.runway,(index,park)=>this.touchWord(index,park))
        this.cityTargets=[...this.words.pickable]
        this.landmarks.forEach((model,index)=>{
            for(const part of model.children){
                if(!part.isMesh)continue
                part.userData.destinationIndex=index
                this.cityTargets.push(part)
            }
        })
        game.world.grass.clearFootprints([
            ...this.stops.map(s=>({center:s.landmarkPosition,halfX:4.07,halfZ:3.09})),
            ...this.words.items.map(word=>word.footprint)
        ])
        this.prepareStars();this.controls()
        this.places=facilities.flatMap(([name,caption,short])=>{
            const item=game.interactivePoints.items.find(item=>item.caption===caption)
            return item?[{name,short,item}]:[]
        })
        new ResizeObserver(()=>{if($('mail-album').open)this.drawMap()}).observe($('sector-map'))
        this.setDocked(0);this.mode='intro'
        // Player intent is available after priority 1, before Rapier steps at priority 3.
        game.ticker.events.on('tick',()=>this.step(game.ticker.delta),2)
        game.ticker.events.on('tick',()=>{
            if(this.kind)this.navigation.update(game.ticker.delta)
        },6)
        game.ticker.events.on('tick',()=>{this.updateNearby();this.updatePostcard()},10)
        const layoutObserver=new ResizeObserver(()=>{this.postLayout=null})
        for(const el of [$('read-card'),$('flight-strip'),$('pilot-toggle'),$('center-flight'),$('mail-panel'),document.querySelector('.hangar-bar')])
            layoutObserver.observe(el)
        game.viewport.events.on('change',()=>{this.postLayout=null})
        game.viewport.events.on('throttleChange',()=>{if(this.mode==='visit'||this.mode==='arrived')this.frameParked()},3)
    }
    controls() {
        $('pilot-toggle').onclick=()=>{
            this.releaseTouchControls()
            if(this.mode==='visit'||this.mode==='site')this.startLoop(true)
            else if(this.mode==='arrived')this.quiz()
            else if(this.mode==='flying'||this.mode==='loop'){
                this.choosePilot(!this.auto)
            }
        }
        const card=$('read-card')
        let cardPress=null
        card.onpointerdown=e=>{
            if(e.button!==0)return
            cardPress={id:e.pointerId,index:this.activePost,x:e.clientX,y:e.clientY,released:false}
            card.setPointerCapture(e.pointerId)
        }
        card.onpointerup=e=>{
            if(cardPress?.id!==e.pointerId)return
            cardPress.released=true
            cardPress.dragged=Math.hypot(e.clientX-cardPress.x,e.clientY-cardPress.y)>12
        }
        card.onpointercancel=()=>{cardPress=null}
        card.onclick=()=>{
            const press=cardPress?.released?cardPress:null
            cardPress=null
            if(press?.dragged)return
            this.readCard(press?press.index:this.activePost)
        }
        const boost=$('race-boost')
        const setBoost=on=>{
            this.boosting=on
            boost.setAttribute('aria-pressed',String(on))
            boost.textContent=on?'Quitar turbo':'Turbo'
        }
        boost.onclick=()=>setBoost(!this.boosting)
        for(const [id,action] of [['turn-left','left'],['turn-right','right'],['throttle','forward']]){
            const control=$(id)
            const release=()=>{
                this.held.delete(action);control.classList.remove('held')
                if(action==='forward'&&!this.game.inputs.actions.get('forward')?.active)this.waitForRelease=false
            }
            control.onpointerdown=e=>{
                if(e.button!==0)return
                control.setPointerCapture(e.pointerId)
                this.held.add(action);control.classList.add('held');e.preventDefault()
            }
            control.onpointerup=control.onpointercancel=control.onlostpointercapture=release
        }
        this.releaseTouchControls=()=>{
            this.held.clear();$('touch-flight').querySelectorAll('.held').forEach(control=>control.classList.remove('held'))
        }
        this.game.inputs.events.on('forward',action=>{
            if(!action.active&&!this.held.has('forward'))this.waitForRelease=false
        })
        const releaseControls=()=>{this.releaseTouchControls();setBoost(false)}
        window.addEventListener('blur',releaseControls)
        document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseControls()})
        $('use-nearby').onclick=()=>this.nearWord!==null?this.touchWord(this.nearWord):(this.mode==='site'?this.site:this.game.interactivePoints.activeItem)?.interact()
        $('flight-options').onclick=()=>this.flightMenu()
        $('flight-menu-close').onclick=()=>$('flight-menu').close()
        const modes=[['natural',null],['día','day'],['atardecer','dusk'],['noche','night'],['amanecer','dawn']]
        let sky=0
        $('sun-toggle').onclick=()=>{
            sky=(sky+1)%modes.length
            const [label,key]=modes[sky],cycle=this.game.dayCycles
            this.skyPreset=key
            if(key){
                const phase={day:.08,dusk:.25,night:.46,dawn:.8}[key]
                cycle.override.start({...cycle.presets[key],progress:phase},1.25)
            }else cycle.override.end(1.25)
            $('sun-toggle').textContent='Cielo · '+label
        }
        $('mailbox').onclick=()=>this.openAtlas()
        $('album-close').onclick=()=>$('mail-album').close()
        $('mail-album').addEventListener('keydown',e=>{
            if(e.code!=='KeyM'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
            e.preventDefault();e.stopPropagation();$('mail-album').close()
        })
        const canvas=this.game.canvasElement,ray=new THREE.Raycaster()
        const aimRay=e=>{
            const rect=canvas.getBoundingClientRect()
            ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.game.view.camera)
            return rect
        }
        this.navigation=new FlightNavigation(this,e=>{
            const rect=aimRay(e)
            let nearest=null,limit=(e.pointerType==='touch'?19:10)**2
            for(const item of this.game.interactivePoints.items){
                if(!item.placeAction || item.state===InteractivePoints.STATE_HIDDEN)continue
                const pos=this.postProjection.copy(item.intersect.shape.center).project(this.game.view.camera)
                if(Math.abs(pos.z)>1)continue
                const delta=((pos.x+1)*rect.width*.5+rect.left-e.clientX)**2+((1-pos.y)*rect.height*.5+rect.top-e.clientY)**2
                if(delta<limit){limit=delta;nearest=item}
            }
            if(nearest)return nearest
            const hit=ray.intersectObjects(this.cityTargets,false).find(entry=>entry.object.visible)
            return hit?.object.userData.destinationIndex??this.game.rayCursor.pick(ray)??this.words.cityNearTap(e.clientX,e.clientY,rect,this.game.view.camera,e.pointerType==='touch'?22:9)
        },(e,target)=>{
            if(this.paused())return
            if(target?.interact){target.interact();return}
            if(target?.onClick){if(target.active)target.onClick();return}
            if(typeof target==='number'){this.touchWord(target);return}
            if(!this.navigation.following||e.pointerType!=='mouse'||this.auto||!['visit','site','flying','loop'].includes(this.mode))return
            aimRay(e)
            const hit=new THREE.Vector3()
            if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-this.place.y),hit)){
                if(Math.hypot(hit.x-this.place.x,hit.z-this.place.z)<.4)return
                this.aim=yawBetween(this.place,hit)
            }
        })
        for(const control of document.querySelectorAll('.hangar-bar button, #flight-strip button, #read-card'))
            enableSecondFinger(control)
        new MutationObserver(records=>{
            if(records.some(({target})=>target.tagName==='DIALOG'&&target.open)){
                this.navigation.cancelGesture()
                this.releaseTouchControls()
            }
        }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
    }
    beginFreeFlight(){
        document.documentElement.classList.add('birthday-mission')
        this.visit(0)
        $('center-flight').hidden=false
        prepareCard(1)
        const touch=matchMedia('(pointer: coarse)').matches
        this.tell('Ayushi, se han volado tus cinco cartas. '+(touch?'Mantén Acelerar':'Pulsa W')+' para despegar. Arrastra el paisaje para explorar.',8500)
    }
    readCard(index){
        if(!this.album.visited.has(index))return
        openBirthdayCard(index,()=>{
            this.album.markRead(index)
            if($('mail-album').open)this.updateMapProgress()
        })
    }
    currentPost(){
        if(!this.kind||this.mode==='intro'||this.mode==='boarding'||this.mode==='bowling')return null
        if(['visit','arrived','quiz','reward','result'].includes(this.mode))return this.city||null
        return postcardAt(this.stops,this.place,this.arrivalPost)
    }
    updatePostcard(){
        const arrival=this.currentPost(),control=$('read-card')
        this.arrivalPost=arrival
        if(arrival!==null&&!this.postcards.has(arrival)){
            this.album.arrive(arrival)
            this.postcards.set(arrival,addDestinationCard(this.landmarks[arrival],arrival))
        }
        const exploring=this.kind&&!this.navigation.following&&this.mode!=='bowling'
        const viewed=exploring?postcardAt(this.stops,this.game.view.focusPoint.position):null
        const index=this.album.visited.has(viewed)?viewed:arrival
        if(index!==this.activePost){
            this.postLayout=null
            if(this.activePost!==null)this.postcards.get(this.activePost).visible=true
            this.activePost=index
            if(index!==null){
                this.postcards.get(index).visible=false
                setCardPreview(control,index)
            }
        }
        if(control.hidden!==(index===null))control.hidden=index===null
        if(index===null)return
        if(!this.postLayout||this.postLayout.mode!==this.mode){
            const panel=$('flight-strip').hidden?$('mail-panel'):$('flight-strip')
            const top=document.querySelector('.hangar-bar').getBoundingClientRect().bottom+control.offsetHeight+8
            const gps=$('center-flight').getBoundingClientRect()
            this.postLayout={mode:this.mode,half:control.offsetWidth*.5+6,top,bottom:Math.max(top,panel.getBoundingClientRect().top-8),gps}
        }
        const {half,top,bottom,gps}=this.postLayout
        // Give a flying pilot a steady target. On the ground or while exploring, point to the monument.
        const inFlight=this.navigation.following&&['loop','flying','landing'].includes(this.mode)
        const p=inFlight?null:this.postProjection.copy(this.stops[index].cardAnchor).project(this.game.view.camera)
        const outside=!p||Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1
        const x=inFlight?Math.min(innerWidth/2,gps.left-half-8):outside?innerWidth/2:(p.x+1)*.5*innerWidth
        const center=clamp(x,half,innerWidth-half)
        const overControls=gps.top>top&&center+half>gps.left&&center-half<gps.right
        const lowerEdge=overControls?Math.min(bottom,gps.top-8):bottom
        const left=Math.round(center)+'px'
        const y=Math.round(outside?lowerEdge:clamp((1-p.y)*.5*innerHeight-4,top,lowerEdge))+'px'
        control.classList.toggle('offscreen',outside)
        if(control.style.left!==left)control.style.left=left
        if(control.style.top!==y)control.style.top=y
    }
    selectStop(index){
        if(this.kind!=='free')return
        prepareCard(index)
        this.album.arrive(index)
        this.visit(index)
        this.updatePostcard()
    }
    openMapStop(index){
        if(this.kind==='race'){this.readCard(index);return}
        $('mail-album').close()
        this.selectStop(index)
    }
    openAtlas(){
        const dialog=$('mail-album'),rows=$('album-items')
        if(!this.kind||dialog.open)return
        this.album.refresh()
        for(const index of this.album.visited)
            if(!this.postcards.has(index))this.postcards.set(index,addDestinationCard(this.landmarks[index],index))
        const racing=this.kind==='race'
        $('atlas-note').textContent=racing?'Reloj en pausa. Toca una escala visitada para leer su carta.':'Vuelo en pausa. Toca un aeropuerto o un número para llevar allí el avión.'
        rows.replaceChildren()
        dialog.showModal()
        dialog.scrollTop=0
        this.drawMap()
        this.stops.forEach((s,i)=>{
            const b=button('',()=>this.openMapStop(i))
            b.disabled=racing&&!this.album.visited.has(i)
            const city=document.createElement('strong')
            city.textContent=s.name;b.append(city,document.createElement('span'));rows.append(b)
        })
        this.updateMapProgress()
        const places=$('place-items');places.replaceChildren()
        places.closest('details').hidden=racing
        this.places.forEach((place,i)=>places.append(button((i+1)+' · '+place.name,()=>this.selectPlace(place))))
    }
    updateMapProgress(){
        const rows=$('album-items').children
        for(let i=0;i<rows.length;i++)
            rows[i].lastElementChild.textContent=i===0?'Salida':this.album.read.has(i)?'✓ Carta leída':this.album.visited.has(i)?'Carta por leer':'Por descubrir'
        $('atlas-phrase').textContent='Cartas leídas · '+this.album.read.size+' de 5'
    }
    selectPlace({item,name}){
        if(this.kind!=='free')return
        $('mail-album').close()
        this.visitBuilding(item,name)
        if(Object.hasOwn(gameNames,item.placeAction)||item.placeAction==='bowling')item.interact()
    }
    drawMap(){
        const game=this.game,map=game.map,route=$('sector-route'),pen=route.getContext('2d'),size=route.width
        const night=this.skyPreset?this.skyPreset==='night':game.dayCycles.intervalEvents.get('night').inInterval
        $('sector-art').src=night?'./ui/map/map-night.webp':'./ui/map/map-day.webp'
        pen.clearRect(0,0,size,size)
        pen.beginPath()
        this.track.points.forEach((p,i)=>{
            const {x,y}=map.worldToMap(p)
            if(i===0)pen.moveTo(x*size,y*size);else pen.lineTo(x*size,y*size)
        })
        pen.lineJoin='round';pen.setLineDash([]);pen.strokeStyle='#382e49cc';pen.lineWidth=7;pen.stroke()
        pen.setLineDash([8,5]);pen.strokeStyle='#ffe1a4';pen.lineWidth=3;pen.stroke();pen.setLineDash([])
        const pins=this.stops.map((s,i)=>{
            const {x,y}=map.worldToMap(this.track.getPointAt(s.u))
            return {x,y,name:s.name,label:s.code,disabled:this.kind==='race'&&!this.album.visited.has(i),go:()=>this.openMapStop(i)}
        })
        if(this.kind==='free')this.places.forEach((place,i)=>{
            const {x,y}=map.worldToMap(place.item.intersect.shape.center)
            pins.push({x,y,name:place.name,label:String(i+1),poi:true,go:()=>this.selectPlace(place)})
        })
        placePins($('sector-map'),$('sector-pins'),pen,pins)
        const p=map.worldToMap(this.place)
        pen.beginPath();pen.arc(p.x*size,p.y*size,10,0,Math.PI*2);pen.strokeStyle='#fff6de';pen.lineWidth=3;pen.stroke()
    }
    visitBuilding(item,name){
        this.game.world.areas.bowling.match.leave(false)
        this.navigation.overview()
        this.releaseTouchControls()
        this.waitForRelease=this.game.inputs.actions.get('forward')?.active
        const pos=item.position
        const ray=new this.game.RAPIER.Ray({x:pos.x,y:24,z:pos.y},{x:0,y:-1,z:0})
        const hit=this.game.world.floor.physical.colliders[0].castRay(ray,50,true)
        this.kind='free';this.auto=false;this.speed=0;this.site=item;this.siteName=name
        this.clearStars();this.mode='site';this.clearance=0;this.place.set(pos.x,Math.max(0,hit>=0?24-hit:0)+parkedHeight,pos.y+1.35)
        this.u=this.track.closest(this.place);this.returning=false;this.aim=null;this.joinU=null;this.joinPath=null
        this.city=this.nearestStop()
        this.body.setBodyType(this.game.RAPIER.RigidBodyType.KinematicPositionBased,true)
        this.body.setEnabledRotations(true,true,true,true)
        this.game.physicalVehicle.moveTo(this.place,-.75);this.body.setNextKinematicTranslation(this.place)
        this.heading=.75;this.commitPose(0,0);this.game.view.focusPoint.isTracking=true
        this.frameParked(this.place)
        $('mail-panel').hidden=true;$('flight-strip').hidden=false;this.refreshStrip();this.updateNearby()
    }
    visit(index){
        if(index!==0&&!this.album.visited.has(index))return
        this.game.world.areas.bowling.match.leave(false)
        if(this.kind)this.navigation.overview()
        this.releaseTouchControls()
        this.waitForRelease=this.game.inputs.actions.get('forward')?.active
        this.kind='free';this.auto=false;this.clearStars();this.setDocked(index);this.mode='visit'
        this.frameParked()
        this.showStrip();this.updateNearby()
    }
    setViewAngle(degrees){
        const view=this.game.view
        if(Math.abs(view.camera.fov-degrees)<.02)return
        for(const camera of [view.camera,view.defaultCamera]){camera.fov=degrees;camera.updateProjectionMatrix()}
        view.optimalArea.needsUpdate=true
    }
    frameParked(target=null){
        const view=this.game.view,focus=view.focusPoint
        this.dockFocus=null
        if(!this.navigation.following||this.navigation.planeCentered)return
        if(!target&&this.city===0){
            focus.trackedPosition.copy(this.place);focus.position.copy(this.place);focus.smoothedPosition.copy(this.place)
            this.setViewAngle(25);return
        }
        if(!target){
            const p=this.place,city=new THREE.Box3().setFromObject(this.landmarks[this.city])
            const aircraft=new THREE.Box3(p.clone().add(new THREE.Vector3(-2.9,-1,-2.9)),p.clone().add(new THREE.Vector3(2.9,1,2.9)))
            const mid=city.clone().union(aircraft).getCenter(new THREE.Vector3())
            mid.y=.74
            const {theta,phi,radius}=view.spherical
            const right=new THREE.Vector3(Math.cos(theta),0,-Math.sin(theta))
            const eye=new THREE.Vector3().setFromSphericalCoords(1,phi,theta)
            const up=new THREE.Vector3().crossVectors(eye,right)
            const points=[]
            for(const bounds of [city,aircraft])for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])
                points.push(new THREE.Vector3(x,y,z).sub(mid))
            const across=points.map(delta=>delta.dot(right))
            const shift=(Math.min(...across)+Math.max(...across))*.5
            mid.addScaledVector(right,shift)
            const distance=radius.edges.max+view.ratioOverflow*radius.nonIdealRatioOffset
            let tangent=Math.tan(25*Math.PI/360)
            for(const offset of points){
                offset.addScaledVector(right,-shift)
                const depth=Math.max(1,distance-offset.dot(eye))
                tangent=Math.max(tangent,Math.abs(offset.dot(right))/(depth*this.game.viewport.ratio*.89),Math.abs(offset.dot(up))/(depth*.72))
            }
            this.setViewAngle(Math.min(53,2*Math.atan(tangent)*180/Math.PI))
            view.zoom.baseRatio=view.zoom.smoothedRatio=0
            this.dockFocus=target=mid
        }else this.setViewAngle(25)
        focus.trackedPosition.copy(target)
        focus.position.set(target.x,this.dockFocus?target.y:0,target.z)
        focus.smoothedPosition.copy(focus.position)
        $('tower-message').hidden=true
    }
    touchWord(index){
        if(!this.kind||document.querySelector('dialog[open]'))return
        const now=performance.now()
        if(this.lastWord===index&&now-this.lastTouch<220)return
        this.lastWord=index;this.lastTouch=now
        if(index===this.words.welcomeIndex){
            this.words.bounceWelcome()
            this.tell('Ayushi Kanda, comandante de este aeropuerto. Si las letras vuelven a caerse, esta vez le toca recogerlas a la torre.')
            return
        }
        this.words.scatter(index)
        this.landmarks[index].userData.activate()
    }
    tell(text,duration=4000){
        const toast=$('tower-message');toast.textContent=text;toast.hidden=false
        clearTimeout(this.messageTimeout);this.messageTimeout=setTimeout(()=>{toast.hidden=true},duration)
    }
    updateNearby(){
        if(!this.kind||$('flight-strip').hidden)return
        if(this.mode!=='site'){this.nearWord=null;return}
        const position=this.place
        let distance=6.7
        this.nearWord=null
        this.words.items.forEach((w,i)=>{
            const d=Math.hypot(w.center.x-position.x,w.center.z-position.z)
            if(d<distance){distance=d;this.nearWord=i}
        })
        const native=this.mode==='site'?this.site:this.game.interactivePoints.activeItem
        if(this.site?.placeAction)this.nearWord=null
        const caption=this.nearWord!==null?this.words.items[this.nearWord].data.action:native?.caption
        const node=$('use-nearby')
        if(node.hidden!==!caption)node.hidden=!caption
        if(caption&&node.textContent!==caption)node.textContent=caption
    }
    usePlace(place,original,position){
        if(!this.kind||document.querySelector('dialog[open]'))return
        const [,action,line]=place
        if(Object.hasOwn(gameNames,action))openGame(action)
        else if(action==='bowling'&&this.kind==='free')this.game.world.areas.bowling.match.enter()
        else if(action==='atlas')this.openAtlas()
        else if(action==='help')this.flightMenu()
        else if(action==='race'){if(this.kind!=='race')this.launchChallenge()}
        else if(action==='sky'){$('sun-toggle').click();this.tell('La torre cambia la luz del aeródromo. '+$('sun-toggle').textContent+'.')}
        else if(action==='music')this.game.audio.mute.toggle()
        else if(action==='confetti')this.game.world.confetti.pop(position,4.2,6)
        else if(action==='original')original?.()
        if(line)this.tell(line)
    }
    flightMenu(){
        if(!this.kind)return
        const menu=$('flight-menu'),rows=$('flight-menu-actions')
        const option=(label,fn)=>button(label,()=>{menu.close();fn()})
        const actions=[]
        $('current-game').textContent=this.kind==='free'?'Vuelo libre · Explora sin reloj.':'Contrarreloj · El reloj está en pausa.'
        if(this.kind==='race')actions.push(option(this.mode==='result'?'Pasar a vuelo libre':'Salir de la carrera',()=>this.visit(this.city)))
        else actions.push(option('Empezar contrarreloj',()=>this.launchChallenge()))
        actions.push(option('Tablón de récords',()=>openScores()))
        rows.replaceChildren(...actions)
        if(!menu.open)menu.showModal()
    }
    setDocked(index){
        this.mode='boarding';this.city=index
        this.updatePostcard()
        this.dockFocus=null
        if(this.navigation.following)this.setViewAngle(25)
        this.u=this.stops[index].u;this.joinU=null;this.returning=false
        const p=this.track.getPointAt(this.u),t=this.track.getTangentAt(this.u)
        this.heading=index===0?-this.game.respawns.getDefault().rotation:Math.atan2(t.z,t.x)
        this.place.copy(p);this.place.y+=parkedHeight;this.clearance=0
        this.attitude.reset(this.heading);this.speed=0;this.boosting=false;this.aim=null
        $('race-boost').setAttribute('aria-pressed','false')
        $('race-boost').textContent='Turbo'
        this.body.setBodyType(this.game.RAPIER.RigidBodyType.KinematicPositionBased,true)
        this.body.setEnabledRotations(true,true,true,true)
        this.game.physicalVehicle.moveTo(this.place,-this.heading)
        this.body.setNextKinematicTranslation(this.place)
        this.rotation.setFromAxisAngle(new THREE.Vector3(0,1,0),-this.heading)
        this.body.setNextKinematicRotation(this.rotation)
    }
    panel(tag,title,text,actions) {
        $('touch-flight').hidden=true
        $('flight-strip').hidden=true;$('mail-panel').hidden=false
        $('mail-panel').dataset.screen=this.mode
        $('tower-message').hidden=true
        $('mail-tag').textContent=tag;$('mail-title').textContent=title;$('mail-copy').textContent=text
        $('mail-feedback').textContent='';$('mail-actions').replaceChildren(...actions)
        $('mail-title').focus({preventScroll:true})
    }
    launchChallenge(){
        this.raceTicket=beginScore('flight')
        this.game.world.areas.bowling.match.leave(false)
        this.navigation.overview()
        this.kind='race';this.clearStars();this.city=0;this.flightTime=0;this.collected=0
        this.depart(true)
        this.tell('Llega a Tenerife en un minuto. Sigue las estrellas y pulsa «Turbo» para ganar tiempo.')
    }
    choosePilot(auto,centerCamera=true) {
        if(!auto){
            this.returning=false;this.boosting=false
            $('race-boost').setAttribute('aria-pressed','false');$('race-boost').textContent='Turbo'
        }
        this.auto=auto;this.aim=null;this.joinU=null;this.joinPath=null
        if(auto){
            const lo=this.mode==='loop'?0:this.stops[this.city].u
            const hi=this.mode==='loop'?1:this.stops[this.city+1].u
            let nearest=this.track.closest(this.place,lo,hi)
            if(this.mode==='loop'&&this.travelled>0){
                const ahead=this.nextStopAhead(nearest),arrival=this.stops[this.nextCity].threshold
                if(Math.hypot(arrival.x-this.place.x,arrival.z-this.place.z)<2.45){
                    nearest=this.stops[this.nextCity].u
                }else if(ahead!==this.nextCity&&(ahead!==this.city||this.leftDeparture)){
                    this.nextCity=ahead
                    prepareCard(ahead)
                }
            }
            const end=this.stops[this.nextCity].u
            const gapTo=u=>{const p=this.track.getPointAt(u);return Math.hypot(p.x-this.place.x,p.z-this.place.z)}
            const remaining=THREE.MathUtils.euclideanModulo(end-nearest,1)*this.track.length
            const gap=gapTo(nearest)
            const direction=this.track.getTangentAt(nearest)
            const offHeading=Math.abs(angleDifference(Math.atan2(direction.z,direction.x)-this.heading))
            // Coming back over a threshold at cruise height needs a full final approach.
            if(this.clearance>flightLift(Infinity,remaining+gap)+1.4){
                nearest=THREE.MathUtils.euclideanModulo(end-approachLength/this.track.length,1)
            }else if(gap>.75||(this.speed>.8&&offHeading>.65)){
                const lead=Math.min(remaining,clamp(gap*.33+3,3,10))
                nearest=THREE.MathUtils.euclideanModulo(nearest+lead/this.track.length,1)
            }
            if(gapTo(nearest)>.1)this.joinRoute(nearest)
            else this.u=nearest
        }
        if(centerCamera){
            if(this.navigation.planeCentered)this.navigation.cancelGesture()
            else this.navigation.center()
        }
        this.refreshStrip()
    }
    joinRoute(u){
        const target=this.track.getPointAt(u),tangent=this.track.getTangentAt(u)
        const start=this.place.clone().setY(target.y)
        const arm=clamp(start.distanceTo(target)*.42,.10,14)
        const nose=new THREE.Vector3(Math.cos(this.heading),0,Math.sin(this.heading))
        this.joinU=u
        const outbound=start.clone().addScaledVector(nose,arm).clampScalar(-worldLimit,worldLimit)
        const inbound=target.clone().addScaledVector(tangent,-arm).clampScalar(-worldLimit,worldLimit)
        this.joinPath=new THREE.CubicBezierCurve3(start,outbound,inbound,target)
        this.joinLength=this.joinPath.getLength();this.joinDistance=0
    }
    rejoin(){
        if(this.mode==='flying'||this.mode==='loop'){
            this.choosePilot(true,false)
        }
    }
    depart(auto){
        this.setDocked(this.city)
        this.mode='flying';this.nextCity=this.city+1;this.cruiseAge=0;this.travelled=0;this.choosePilot(auto)
        prepareCard(this.nextCity)
        $('tower-message').hidden=true
        this.prepareLegStars()
        $('mail-panel').hidden=true;$('flight-strip').hidden=false
        this.refreshStrip()
    }
    showStrip(){
        $('mail-panel').hidden=true
        $('flight-strip').hidden=false
        this.refreshStrip()
    }
    refreshStrip(){
        const racing=this.kind==='race'
        const metres=Math.round(this.clearance)
        const exploring=!this.navigation.following
        const key=[this.kind,this.mode,this.city,this.nextCity,this.auto,this.returning,exploring,Math.floor(this.flightTime),this.collected,this.siteName,racing?'':metres].join('/')
        if(this.stripKey===key)return
        this.stripKey=key
        $('flight-options').hidden=$('mailbox').hidden=!this.kind
        $('mailbox').disabled=false
        const moving=this.mode==='loop'||this.mode==='flying'
        const atCity=['visit','arrived'].includes(this.mode)
        const label=racing?'Contrarreloj':'Vuelo libre'
        let name=this.stops[this.city].name, status=label, action='Piloto automático'
        if(moving){
            name=this.auto?'A '+this.stops[this.nextCity].name:(racing?'A '+this.stops[this.nextCity].name:'A los mandos')
            status=racing?formatTime(this.flightTime)+' / 1:00 · ★ '+this.collected:metres>0?'Altura · '+metres+' m':'Despegue'
            action=this.auto?'Tomar los mandos':'Piloto automático'
        }else if(this.mode==='landing'){
            name=this.stops[this.nextCity].name;action='Aterrizando…'
        }else if(this.mode==='arrived'){
            action='Responder'
        }else if(this.mode==='site')name=this.siteName
        $('destination').textContent=name
        if(exploring&&!racing)status=this.auto?'Vista libre · Piloto automático':atCity||this.mode==='site'?'Vista libre · En tierra':'Vista libre'
        $('instruments').textContent=status
        $('pilot-toggle').hidden=!(moving||atCity||this.mode==='site'||this.mode==='landing')
        $('pilot-toggle').disabled=this.mode==='landing'
        $('pilot-toggle').textContent=action
        $('touch-flight').hidden=this.auto||!['visit','site','loop','flying'].includes(this.mode)
        $('race-boost').hidden=!(moving&&racing)
        $('use-nearby').hidden=true
    }
    prepareStars(){
        const shape=new THREE.Shape()
        for(let i=0;i<10;i++){
            const a=Math.PI*.5+i*Math.PI/5,r=i%2?.30:.76
            if(i)shape.lineTo(Math.cos(a)*r,Math.sin(a)*r);else shape.moveTo(Math.cos(a)*r,Math.sin(a)*r)
        }
        shape.closePath()
        const geo=new THREE.ExtrudeGeometry(shape,{depth:.16,bevelEnabled:true,bevelThickness:.065,bevelSize:.05,bevelSegments:1})
        geo.translate(0,0,-.08)
        const gold=new MeshDefaultMaterial({colorNode:color('#ffd366')})
        const halo=new THREE.MeshBasicNodeMaterial({color:new THREE.Color('#ffcb6c').multiplyScalar(1.7)})
        this.stars=Array.from({length:8},(_,i)=>{
            const group=new THREE.Group(),star=new THREE.Mesh(geo,gold)
            const ring=new THREE.Mesh(new THREE.TorusGeometry(.90,.020,4,32),halo)
            ring.rotation.x=.55;ring.rotation.y=.40
            group.add(star,ring);group.visible=false;this.game.scene.add(group)
            return {group,star,taken:false,age:0,phase:i*1.08}
        })
    }
    prepareLegStars(){
        const from=this.stops[this.city].u,to=this.stops[this.city+1].u,count=starsPerLeg[this.city]
        this.stars.forEach((s,i)=>{
            s.active=i<count;s.group.visible=s.active;s.age=0;s.taken=false;s.group.scale.setScalar(1)
            if(!s.active)return
            const u=THREE.MathUtils.lerp(from,to,(i+1)/(count+1))
            s.group.position.copy(this.track.getPointAt(u))
            const lift=flightLift((u-from)*this.track.length,(to-u)*this.track.length)
            s.height=this.flightLevel(this.groundAt(s.group.position),lift)
            s.group.position.y=s.height
        })
    }
    clearStars(){for(const s of this.stars){s.active=false;s.group.visible=false}}
    collect(dt) {
        const elapsed=this.game.ticker.elapsed
        for(const s of this.stars){
            if(!s.active)continue
            if(s.taken){
                s.age+=dt;s.group.scale.setScalar(Math.max(0,1-s.age/.38)*1.4);s.group.position.y+=dt*1.8
                if(s.age>=.38){s.group.visible=false;s.active=false}
                continue
            }
            s.group.position.y=s.height+Math.sin(elapsed*2.1+s.phase)*.13
            s.star.rotation.y=.68+Math.sin(elapsed*1.4+s.phase)*.68
            s.group.children[1].rotation.z=elapsed*.7+s.phase
            if(this.place.distanceToSquared(s.group.position)<4.8){s.taken=true;s.age=0;this.collected++}
        }
    }
    paused(){
        return document.hidden||document.querySelector('dialog[open]')||this.game.menu.state!==3||this.game.modals.state!==3
    }
    groundAt(position){
        const ray=this.groundRay
        ray.origin.x=position.x
        ray.origin.z=position.z
        const hit=this.game.world.floor.physical.colliders[0].castRay(ray,100,true)
        return Math.max(-.18,hit>=0?ray.origin.y-hit:0)
    }
    flightLevel(ground,lift){
        // A level cruise above the island, including ground raised above sea level.
        const runway=this.stops[0].threshold.y
        return Math.max(runway+lift,ground+lift*.55)+parkedHeight
    }
    step(dt){
        if(!this.kind||dt<=0||this.paused())return
        const inputs=this.game.inputs
        const action=n=>this.held.has(n)||inputs.actions.get(n)?.active
        const throttle=action('forward')
        if(!throttle)this.waitForRelease=false
        if(this.kind==='free'&&(this.mode==='visit'||this.mode==='site')&&throttle&&!this.waitForRelease)
            this.startLoop(false)
        if(this.mode==='landing'){
            this.landAge+=dt
            if(this.kind==='race')this.flightTime+=dt
            const t=clamp(this.landAge/1.4,0,1),ease=t*t*(3-2*t)
            this.place.lerpVectors(this.landFrom,this.landTo,ease)
            this.clearance=this.landClearance*(1-ease)
            this.heading=this.landYaw+angleDifference(this.landTargetYaw-this.landYaw)*ease
            this.commitPose(this.landBank*(1-ease),this.landPitch*(1-ease))
            if(t>=1){
                this.setDocked(this.nextCity);this.clearStars()
                this.album.arrive(this.city)
                this.mode=this.kind==='race'?'arrived':'visit'
                this.waitForRelease=throttle
                this.auto=false
                if(this.navigation.following)this.navigation.overview()
                this.frameParked();this.showStrip()
            }
            return
        }
        if(this.mode!=='flying'&&this.mode!=='loop')return
        const loop=this.mode==='loop'
        if(!loop)this.flightTime+=dt
        this.cruiseAge+=dt
        const steering=(action('right')?1:0)-(action('left')?1:0)
        this.speed=flightSpeed(this.speed,{
            automatic:this.auto, race:!loop, throttle:action('forward')||(!loop&&this.boosting),
            brake:!this.auto&&action('backward'), boost:this.boosting||action('boost')||(this.auto&&action('forward'))
        },dt)
        const speed=this.speed
        const previousX=this.place.x,previousZ=this.place.z
        const maxRate=(1.1+1.35*Math.min(1,this.clearance/5))*THREE.MathUtils.smoothstep(speed,0,2)
        const advance=dt*speed/this.track.length
        const end=this.stops[this.nextCity].u,begin=loop?0:this.stops[this.city].u
        if(this.auto&&this.joinU===null){
            const nextU=this.u+advance
            const remaining=THREE.MathUtils.euclideanModulo(end-this.u,1)
            this.u=remaining<=advance?end:nextU%1
            const p=this.track.getPointAt(this.u),t=this.track.getTangentAt(this.u)
            this.place.x=p.x;this.place.z=p.z
            this.heading=this.attitude.turn(this.attitude.rateTowards(Math.atan2(t.z,t.x),3.2),dt)
        }else if(this.auto){
            this.joinDistance=Math.min(this.joinLength,this.joinDistance+dt*speed)
            const fraction=this.joinDistance/this.joinLength
            const p=this.joinPath.getPointAt(fraction),t=this.joinPath.getTangentAt(fraction)
            this.place.x=p.x;this.place.z=p.z
            this.heading=this.attitude.turn(this.attitude.rateTowards(Math.atan2(t.z,t.x),3.2),dt)
            if(this.joinDistance>=this.joinLength){this.u=this.joinU;this.joinU=null;this.joinPath=null;this.returning=false}
        }else{
            let rate=0
            if(steering){
                rate=steering*maxRate;this.aim=null
            }else if(this.aim!==null)rate=this.attitude.rateTowards(this.aim,maxRate)
            this.heading=this.attitude.turn(rate,dt)
            this.place.x+=Math.cos(this.heading)*speed*dt
            this.place.z+=Math.sin(this.heading)*speed*dt
            if(loop){
                this.place.x=clamp(this.place.x,-worldLimit,worldLimit)
                this.place.z=clamp(this.place.z,-worldLimit,worldLimit)
            }
            if(!loop){
                this.u=this.track.closest(this.place,begin,end)
                const lane=this.track.getPointAt(this.u),offRoad=Math.hypot(lane.x-this.place.x,lane.z-this.place.z)
                if(Math.max(Math.abs(this.place.x),Math.abs(this.place.z))>worldLimit||offRoad>23){
                    this.rejoin();this.returning=this.joinU!==null
                }
            }
        }
        const horizontal=Math.hypot(this.place.x-previousX,this.place.z-previousZ)
        this.travelled+=horizontal
        const target=loop&&!this.auto?this.stopInReach():this.nextCity
        const threshold=target===null?null:this.stops[target].threshold
        let remaining=Infinity
        if(this.auto){
            const join=this.joinU
            remaining=THREE.MathUtils.euclideanModulo(end-(join??this.u),1)*this.track.length
            if(join!==null)remaining+=this.joinLength-this.joinDistance
        }else if(threshold){
            remaining=manualApproachDistance(threshold.x-this.place.x,threshold.z-this.place.z,this.heading)
        }
        const ground=this.groundAt(this.place)
        const level=this.flightLevel(ground,flightLift(this.travelled,remaining))
        const rise=clamp(level-this.place.y,-horizontal*.9,horizontal*.91)
        this.place.y+=rise
        this.clearance=Math.max(0,this.place.y-ground-parkedHeight)
        const pitch=horizontal>.0001?clamp(.46*Math.atan2(rise,horizontal),-.16,.19):0
        this.attitude.tilt(this.attitude.turnRate,Math.min(1,this.clearance/cruiseHeight),pitch,dt)
        this.commitPose(this.attitude.bank,this.attitude.pitch)
        if(!loop)this.collect(dt)
        if(threshold&&this.cruiseAge>1.65&&this.joinU===null&&remaining<3.4&&
            Math.hypot(threshold.x-this.place.x,threshold.z-this.place.z)<2.45&&this.clearance<1.8){
            this.nextCity=target;this.mode='landing';this.landFrom=this.place.clone();this.landTo=threshold.clone()
            this.landTo.y+=parkedHeight;this.landAge=0;this.landYaw=this.heading
            this.landClearance=this.clearance;this.landBank=this.attitude.bank;this.landPitch=this.attitude.pitch
            const t=this.track.getTangentAt(this.stops[target].u);this.landTargetYaw=Math.atan2(t.z,t.x)
            this.clearStars()
        }
        this.refreshStrip()
    }
    commitPose(bank,pitch){
        this.rotation.setFromEuler(this.euler.set(bank,-this.heading,pitch,'YXZ'))
        this.body.setNextKinematicTranslation(this.place)
        this.body.setNextKinematicRotation(this.rotation)
    }
    quiz(){
        this.mode='quiz'
        const list=questions[this.city],q=list[Math.floor(Math.random()*list.length)]
        const indices=[1,2,3]
        for(let i=2;i;i--){const j=Math.floor(Math.random()*(i+1));[indices[i],indices[j]]=[indices[j],indices[i]]}
        const answers=indices.map(i=>button(q[i],event=>{
            if(i!==1){event.currentTarget.disabled=true;$('mail-feedback').textContent=q[5]+' Prueba otra vez.';return}
            this.mode='reward'
            const final=this.city===5
            const next=final?button('Ver resultado',()=>this.finish()):button('Despegar hacia '+this.stops[this.city+1].name,()=>this.depart(true))
            this.panel(this.stops[this.city].name.toUpperCase(),'¡Embarque abierto!',q[4],[next])
        }))
        this.panel(this.stops[this.city].name.toUpperCase()+' · TORRE DE CONTROL','Pregunta de la torre',q[0],answers)
    }
    finish(){
        this.mode='result'
        const won=this.flightTime<oneMinute,awards=1+Number(won)+Number(won&&this.collected>=29)
        if(!this.record||this.flightTime<this.record){this.record=this.flightTime;save('ayushi-hangar-palabras-record',this.record)}
        this.game.world.confetti.pop(this.words.items[5].center,5,7)
        this.panel('UA 2911 · '+(won?'CONTRARRELOJ SUPERADA':'RUTA COMPLETADA')+' · '+'★'.repeat(awards)+'☆'.repeat(3-awards),phrase,
            'Tiempo '+formatTime(this.flightTime)+' · Tu récord '+formatTime(this.record)+' · '+this.collected+'/36 estrellas.',
            [button('Intentar otra vez',()=>this.launchChallenge()),button('Vuelo libre',()=>this.visit(this.city)),button('Tablón de récords',()=>openScores())])
        finishScore('flight',Math.round(this.flightTime*1000),this.collected,this.raceTicket)
    }
    nextStopAhead(u){
        const ahead=this.stops.findIndex(stop=>stop.u>u+1e-8)
        return ahead<0?0:ahead
    }
    startLoop(auto){
        const index=this.city
        const departureAim=this.aim
        const fromSite=this.mode==='site'
        const destination=fromSite?this.nextStopAhead(this.u):(index+1)%this.stops.length
        this.kind='free';this.clearStars()
        if(fromSite){
            this.place.copy(this.body.translation())
            this.attitude.reset(this.heading);this.returning=false
            this.body.setBodyType(this.game.RAPIER.RigidBodyType.KinematicPositionBased,true)
            this.body.setEnabledRotations(true,true,true,true)
            this.body.setNextKinematicTranslation(this.place)
        }else this.setDocked(index)
        this.mode='loop';this.nextCity=destination
        prepareCard(destination)
        this.speed=0;this.cruiseAge=0;this.travelled=0;this.leftDeparture=fromSite
        this.dockFocus=null
        if(this.navigation.following)this.setViewAngle(25)
        this.choosePilot(auto)
        if(!auto)this.aim=departureAim
        this.showStrip()
    }
    nearestStop(){
        let nearest=0,minimum=Infinity
        for(const [index,stop] of this.stops.entries()){
            const gap=Math.abs(this.u-stop.u),distance=Math.min(gap,1-gap)
            if(distance<minimum){minimum=distance;nearest=index}
        }
        return nearest
    }
    stopInReach(){
        const origin=this.stops[this.city].threshold
        if(Math.hypot(origin.x-this.place.x,origin.z-this.place.z)>approachLength+5)this.leftDeparture=true
        let nearest=null,min=approachLength
        for(const [index,stop] of this.stops.entries()){
            if(index===this.city&&!this.leftDeparture)continue
            const distance=Math.hypot(stop.threshold.x-this.place.x,stop.threshold.z-this.place.z)
            if(distance<min){min=distance;nearest=index}
        }
        return nearest
    }
}
