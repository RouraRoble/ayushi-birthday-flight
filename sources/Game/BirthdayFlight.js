import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { MeshDefaultMaterial } from './Materials/MeshDefaultMaterial.js'
import { BirthdayRunway } from './World/BirthdayRunway.js'
import { createBirthdayLandmark, addDestinationCard } from './World/BirthdayLandmarks.js'
import { BirthdayWords } from './World/BirthdayWords.js'
import { birthdayStops } from '../data/airfieldPlaces.js'
import { openBirthdayCard } from './BirthdayCards.js'
import { DestinationAlbum } from './DestinationAlbum.js'
import { FlightAttitude, angleDifference } from './FlightAttitude.js'

const $=id=>document.getElementById(id)
const clamp=THREE.MathUtils.clamp
const starsPerLeg=[7,8,7,7,7]
const oneMinute=60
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
            return model
        })
        this.body=game.physicalVehicle.chassis.physical.body
        this.place=new THREE.Vector3();this.rotation=new THREE.Quaternion()
        this.euler=new THREE.Euler(0,0,0,'YXZ')
        this.attitude=new FlightAttitude()
        this.attitude.reset(0)
        this.kind=null;this.boosting=false;this.nearStop=null
        this.mode='intro';this.auto=true;this.joinU=null;this.u=0;this.heading=0
        this.city=0;this.collected=0;this.flightTime=0;this.cruiseAge=0
        const album=readSaved('ayushi-hangar-palabras',[])
        this.saved=new Set(Array.isArray(album)?album.filter(n=>Number.isInteger(n)&&n>=0&&n<6):[])
        this.album=new DestinationAlbum()
        this.postcards=new Map();this.activePost=null;this.postProjection=new THREE.Vector3()
        for(const index of this.album.visited)
            this.postcards.set(index,addDestinationCard(this.landmarks[index],index))
        this.record=Number(readSaved('ayushi-hangar-palabras-record',0))||0
        this.words=new BirthdayWords(game,this.runway,(index,park)=>this.touchWord(index,park))
        game.world.grass.clearFootprints([
            ...this.stops.map(s=>({center:s.landmarkPosition,halfX:4.07,halfZ:3.09})),
            ...this.words.items.map(word=>word.footprint)
        ])
        this.prepareStars();this.controls()
        this.setDocked(0);this.mode='intro'
        // Player intent is available after priority 1, before Rapier steps at priority 3.
        game.ticker.events.on('tick',()=>this.step(game.ticker.delta),2)
        game.ticker.events.on('tick',()=>{
            if(this.dockFocus)game.view.focusPoint.trackedPosition.copy(this.dockFocus)
        },6)
        game.ticker.events.on('tick',()=>{this.updateNearby();this.updatePostcard()},10)
        game.viewport.events.on('throttleChange',()=>{if(this.dockFocus)this.frameParked()},3)
    }
    controls() {
        $('pilot-toggle').onclick=()=>{
            if(this.mode==='ready')this.depart(true)
            else if(this.mode==='visit'||this.mode==='ground'||this.mode==='site')this.startLoop(this.mode==='ground'?(this.nearStop??this.nearestStop()):this.city)
            else if(this.mode==='arrived')this.quiz()
            else if(this.mode==='flying'||this.mode==='loop'){
                this.choosePilot(!this.auto)
                if(!this.auto)this.tell(matchMedia('(pointer: coarse)').matches?'Mantén un dedo donde quieras volar.':'Gira con ← y → o haz clic donde quieras volar.')
            }
        }
        $('read-card').onclick=()=>this.readCard(this.activePost)
        const boost=$('race-boost')
        const setBoost=on=>{
            this.boosting=on
            boost.setAttribute('aria-pressed',String(on))
            boost.textContent=on?'Aflojar':'Acelerar'
        }
        boost.onclick=()=>setBoost(!this.boosting)
        window.addEventListener('blur',()=>setBoost(false))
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
        const canvas=this.game.canvasElement,ray=new THREE.Raycaster()
        let anchor=null
        canvas.addEventListener('pointerdown',e=>{anchor=e.isPrimary?[e.clientX,e.clientY,e.pointerId,e.timeStamp]:null})
        canvas.addEventListener('pointercancel',()=>{anchor=null})
        canvas.addEventListener('pointerup',e=>{
            if(!anchor||anchor[2]!==e.pointerId||this.mode==='intro')return
            const moved=Math.hypot(e.clientX-anchor[0],e.clientY-anchor[1]),held=e.timeStamp-anchor[3]
            anchor=null
            if(moved>7||document.querySelector('dialog[open]')||(held>530&&this.activePost===null))return
            const rect=canvas.getBoundingClientRect()
            ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),this.game.view.camera)
            const glyph=ray.intersectObjects(this.words.pickable,false)[0]
            if(this.activePost!==null){
                const city=ray.intersectObject(this.landmarks[this.activePost],true)[0]
                if(city&&(!glyph||city.distance<glyph.distance)){this.readCard(this.activePost);return}
            }
            if(glyph){this.touchWord(glyph.object.userData.wordIndex);return}
            if(e.pointerType!=='mouse'||!['flying','loop'].includes(this.mode)||this.game.rayCursor.isAnyIntersecting)return
            const hit=new THREE.Vector3()
            if(ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-this.place.y),hit)){
                if(Math.hypot(hit.x-this.place.x,hit.z-this.place.z)<.4)return
                this.choosePilot(false);this.aim=yawBetween(this.place,hit)
            }
        })
    }
    openDispatch(){
        this.kind=null;this.city=0;this.collected=0;this.flightTime=0;this.clearStars()
        $('flight-options').hidden=$('mailbox').hidden=true
        document.documentElement.classList.add('birthday-mission')
        this.mode='dispatch'
        const choice=(name,hint,action)=>{
            const node=button(name,action),detail=document.createElement('small')
            detail.textContent=hint;node.append(detail);return node
        }
        this.panel('','¡Feliz cumpleaños, Ayushi!','',[
            choice('Vuelo libre','Busca tus cinco cartas',()=>{
                this.visit(0);this.tell('Se han volado cinco cartas. Despega de Barcelona. La primera te espera en Londres.')
            }),
            choice('Contrarreloj','Recoge estrellas en 1 min',()=>this.launchChallenge())
        ])
    }
    readCard(index){
        if(index===null||index!==this.currentPost()||!this.album.visited.has(index))return
        openBirthdayCard(index)
        this.album.markRead(index)
    }
    currentPost(){
        const index=this.mode==='ground'?this.nearStop:
            ['visit','arrived','reward'].includes(this.mode)?this.city:null
        return this.album.visited.has(index)?index:null
    }
    updatePostcard(){
        const index=this.currentPost(),control=$('read-card')
        if(index!==this.activePost){
            this.activePost=index
            if(index!==null){
                if(!this.postcards.has(index))this.postcards.set(index,addDestinationCard(this.landmarks[index],index))
                control.textContent='✉  Abrir carta'
                control.setAttribute('aria-label','Abrir la carta de '+this.stops[index].name)
            }
        }
        if(index===null||document.querySelector('dialog[open]')){control.hidden=true;return}
        const p=this.postProjection.set(0,2.18,0)
        this.postcards.get(index).localToWorld(p);p.project(this.game.view.camera)
        control.hidden=Math.abs(p.x)>1.05||Math.abs(p.y)>.96||Math.abs(p.z)>1
        if(!control.hidden){
            const x=(p.x+1)*.5*innerWidth
            const half=control.offsetWidth*.5+5
            control.style.left=clamp(x,half,innerWidth-half)+'px'
            control.style.top=(1-p.y)*.5*innerHeight+'px'
        }
    }
    selectStop(index){
        if(this.kind!=='free')return
        if(index===0||this.album.visited.has(index)){this.visit(index);return}
        if(this.mode!=='loop')this.startLoop(this.mode==='ground'?(this.nearStop??this.nearestStop()):this.city)
        this.nextCity=index;this.choosePilot(true);this.showStrip()
    }
    openAtlas(){
        const dialog=$('mail-album'),rows=$('album-items')
        if(!this.kind||dialog.open||this.mode==='landing')return
        const racing=this.kind==='race'
        $('atlas-note').textContent=racing?'Reloj en pausa. La pista lleva a la siguiente ciudad.':'Elige una ciudad para volar hasta ella. Al aterrizar, toca el destino y abre su carta.'
        rows.replaceChildren()
        this.drawMap()
        this.stops.forEach((s,i)=>{
            const b=button('',()=>{dialog.close();this.selectStop(i)})
            b.disabled=racing
            const city=document.createElement('strong'),word=document.createElement('span')
            city.textContent=s.name;word.textContent=i===0?'Salida':this.album.read.has(i)?'✓ Carta leída':this.album.visited.has(i)?'Carta por leer':'Por descubrir'
            b.append(city,word);rows.append(b)
        })
        $('atlas-phrase').textContent='Cartas leídas · '+this.album.read.size+' de 5'
        const places=$('place-items');places.replaceChildren()
        places.closest('details').hidden=racing
        const facilities=[['Letras de bienvenida','Mover las letras de Ayushi'],['Horno de galletas','Sacar una galleta'],['Bolera','Mover las barreras'],['Laboratorio','Ensayar el confeti'],['Máquina del tiempo','Adelantar el cielo'],['Gramola','Tocar la gramola']]
        for(const [name,caption] of facilities){
            const item=this.game.interactivePoints.items.find(p=>p.caption===caption)
            if(item)places.append(button(name,()=>{dialog.close();this.visitBuilding(item,name)}))
        }
        dialog.showModal()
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
        const pins=$('sector-pins');pins.replaceChildren()
        this.stops.forEach((s,i)=>{
            const pin=button(s.code,()=>{$('mail-album').close();this.selectStop(i)})
            const {x,y}=map.worldToMap(this.track.getPointAt(s.u))
            pin.style.left=(x*100)+'%';pin.style.top=(y*100)+'%'
            pin.disabled=this.kind==='race'
            pin.setAttribute('aria-label',s.name);pins.append(pin)
        })
        const p=map.worldToMap(this.mode==='ground'?game.player.position:this.place)
        pen.beginPath();pen.arc(p.x*size,p.y*size,10,0,Math.PI*2);pen.strokeStyle='#fff6de';pen.lineWidth=3;pen.stroke()
    }
    visitBuilding(item,name){
        const pos=item.position
        const ray=new this.game.RAPIER.Ray({x:pos.x,y:24,z:pos.y},{x:0,y:-1,z:0})
        const hit=this.game.world.floor.physical.colliders[0].castRay(ray,50,true)
        this.kind='free';this.site=item;this.siteName=name
        this.clearStars();this.mode='site';this.place.set(pos.x,Math.max(0,hit>=0?24-hit:0)+1.04,pos.y+1.35)
        this.u=this.track.closest(this.place);this.returning=false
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
        this.kind='free';this.clearStars();this.setDocked(index);this.mode='visit'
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
        if(!target&&this.city===0){focus.isTracking=true;this.setViewAngle(25);return}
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
    touchWord(index,park=true){
        if(!this.kind||document.querySelector('dialog[open]'))return
        const now=performance.now()
        if(this.mode!=='arrived'&&this.lastWord===index&&now-this.lastTouch<220)return
        this.lastWord=index;this.lastTouch=now
        if(park&&this.mode==='loop'&&index===6)this.visitBuilding(this.words.items[6].point,'Letras de bienvenida')
        if(index===6){
            this.words.bounce(index)
            this.tell('Ayushi Kanda, comandante de este aeropuerto. Si las letras vuelven a caerse, esta vez le toca recogerlas a la torre.')
            return
        }
        const first=!this.saved.has(index)
        this.saved.add(index);save('ayushi-hangar-palabras',[...this.saved])
        this.words.bounce(index)
        this.landmarks[index].userData.activate()
        this.tell((first&&this.saved.size===6?phrase+' ':'')+birthdayStops[index].line)
    }
    tell(text){
        const toast=$('tower-message');toast.textContent=text;toast.hidden=false
        clearTimeout(this.messageTimeout);this.messageTimeout=setTimeout(()=>{toast.hidden=true},4000)
    }
    updateNearby(){
        if(!this.kind||$('flight-strip').hidden)return
        if(!['site','ground'].includes(this.mode)){this.nearWord=null;return}
        const position=this.mode==='ground'?this.game.player.position:this.place
        let distance=6.7
        this.nearWord=null
        this.words.items.forEach((w,i)=>{
            const d=Math.hypot(w.center.x-position.x,w.center.z-position.z)
            if(d<distance){distance=d;this.nearWord=i}
        })
        const native=this.mode==='site'?this.site:this.game.interactivePoints.activeItem
        const caption=this.nearWord!==null?'Tocar '+this.words.items[this.nearWord].data.word:native?.caption
        if(this.mode==='ground'){
            const index=this.stops.findIndex((s,i)=>{
                const p=this.track.getPointAt(s.u)
                const onApron=Math.hypot(p.x-position.x,p.z-position.z)<8&&Math.abs(p.y+1.04-position.y)<3.2
                return onApron||this.nearWord===i
            })
            this.nearStop=index<0?null:index
            this.album.arrive(this.nearStop)
            this.refreshStrip()
        }
        const node=$('use-nearby')
        if(this.mode==='ground'&&this.nearStop!==null){node.hidden=true;return}
        if(node.hidden!==!caption)node.hidden=!caption
        if(caption&&node.textContent!==caption)node.textContent=caption
    }
    usePlace(place,original,position){
        if(!this.kind||document.querySelector('dialog[open]'))return
        const [,action,line]=place
        if(action==='atlas')this.openAtlas()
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
        if(this.kind==='free'&&['visit','site'].includes(this.mode))
            actions.push(option('Rodar por tierra',()=>this.freeTaxi()))
        if(this.mode==='flying'||this.mode==='loop')
            actions.push(option('Volver a la pista',()=>this.rejoin()))
        if(this.kind==='race')actions.push(option(this.mode==='result'?'Pasar a vuelo libre':'Salir de la carrera',()=>this.visit(this.city)))
        else actions.push(option('Empezar contrarreloj',()=>this.launchChallenge()))
        rows.replaceChildren(...actions)
        if(!menu.open)menu.showModal()
    }
    setDocked(index){
        this.mode='boarding';this.city=index
        this.dockFocus=null;this.setViewAngle(25)
        this.u=this.stops[index].u;this.joinU=null;this.returning=false
        const p=this.track.getPointAt(this.u),t=this.track.getTangentAt(this.u)
        this.heading=index===0?-this.game.respawns.getDefault().rotation:Math.atan2(t.z,t.x)
        this.place.copy(p);this.place.y+=1.04
        this.attitude.reset(this.heading);this.boosting=false;this.aim=null;this.nearStop=null
        $('race-boost').setAttribute('aria-pressed','false')
        $('race-boost').textContent='Acelerar'
        this.body.setBodyType(this.game.RAPIER.RigidBodyType.KinematicPositionBased,true)
        this.body.setEnabledRotations(true,true,true,true)
        this.game.physicalVehicle.moveTo(this.place,-this.heading)
        this.body.setNextKinematicTranslation(this.place)
        this.rotation.setFromAxisAngle(new THREE.Vector3(0,1,0),-this.heading)
        this.body.setNextKinematicRotation(this.rotation)
        this.game.view.focusPoint.isTracking=true
    }
    panel(tag,title,text,actions) {
        $('flight-strip').hidden=true;$('mail-panel').hidden=false
        $('mail-panel').dataset.screen=this.mode
        $('tower-message').hidden=true
        $('mail-tag').textContent=tag;$('mail-title').textContent=title;$('mail-copy').textContent=text
        $('mail-feedback').textContent='';$('mail-actions').replaceChildren(...actions)
        $('mail-title').focus({preventScroll:true})
    }
    launchChallenge(){
        this.kind='race';this.clearStars();this.setDocked(0);this.mode='ready';this.flightTime=0;this.collected=0
        this.frameParked()
        this.showStrip()
        this.tell('Llega a Tenerife en un minuto. Sigue las estrellas y pulsa «Acelerar» para ganar tiempo.')
    }
    choosePilot(auto) {
        if(this.returning&&!auto)return
        this.auto=auto;this.aim=null;this.joinU=null
        if(auto){
            const lo=this.mode==='loop'?0:this.stops[this.city].u
            const hi=this.mode==='loop'?1:this.stops[this.city+1].u
            const nearest=this.track.closest(this.place,lo,hi,1.04+1.75*THREE.MathUtils.smoothstep(this.cruiseAge,.45,2.05))
            const point=this.track.getPointAt(nearest)
            if(Math.hypot(point.x-this.place.x,point.z-this.place.z)>.9)this.joinU=nearest
            else this.u=nearest
        }
        this.refreshStrip()
    }
    rejoin(){
        if(this.mode==='ground'||this.mode==='site'){
            this.startLoop(this.city)
        }else if(this.mode==='flying'||this.mode==='loop'){
            this.choosePilot(true);this.game.view.focusPoint.isTracking=true
        }
    }
    depart(auto){
        this.setDocked(this.city)
        this.mode='flying';this.nextCity=this.city+1;this.cruiseAge=0;this.speed=3;this.choosePilot(auto)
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
        const key=[this.kind,this.mode,this.city,this.nextCity,this.nearStop,this.auto,this.returning,Math.floor(this.flightTime),this.collected,this.siteName].join('/')
        if(this.stripKey===key)return
        this.stripKey=key
        $('flight-options').hidden=$('mailbox').hidden=!this.kind
        $('mailbox').disabled=this.mode==='landing'
        const moving=this.mode==='loop'||this.mode==='flying'
        const atCity=['visit','ready','arrived'].includes(this.mode)
        const taxi=this.mode==='ground'
        const label=racing?'Contrarreloj':'Vuelo libre'
        let name=this.stops[this.city].name, status=label, action='Despegar'
        if(moving){
            name=(this.returning?'Volviendo a pista':'A '+this.stops[this.nextCity].name)
            status=racing?formatTime(this.flightTime)+' / 1:00 · ★ '+this.collected:label
            action=this.auto?'Pilotar':'Seguir pista'
        }else if(this.mode==='landing'){
            name='Aterrizando';status=this.stops[this.nextCity].name
        }else if(this.mode==='arrived'){
            action='Responder'
        }else if(taxi){
            name=this.nearStop===null?'En tierra':this.stops[this.nearStop].name
        }else if(this.mode==='site')name=this.siteName
        $('destination').textContent=name
        $('instruments').textContent=status
        $('pilot-toggle').hidden=!(moving||atCity||taxi||this.mode==='site')
        $('pilot-toggle').textContent=action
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
            s.group.position.copy(this.track.getPointAt(u));s.floor=s.group.position.y;s.group.position.y+=2.55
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
            s.group.position.y=s.floor+2.6+Math.sin(elapsed*2.1+s.phase)*.13
            s.star.rotation.y=.68+Math.sin(elapsed*1.4+s.phase)*.68
            s.group.children[1].rotation.z=elapsed*.7+s.phase
            if(this.place.distanceToSquared(s.group.position)<4.8){s.taken=true;s.age=0;this.collected++}
        }
    }
    paused(){
        return document.hidden||document.querySelector('dialog[open]')||this.game.menu.state!==3||this.game.modals.state!==3
    }
    step(dt){
        if(!this.kind||dt<=0||this.paused())return
        if(this.mode==='ground'){
            if(Math.hypot(this.game.player.position.x,this.game.player.position.z)>116)this.visit(this.city)
            return
        }
        if(this.mode==='landing'){
            this.landAge+=dt
            if(this.kind==='race')this.flightTime+=dt
            const t=clamp(this.landAge/1.4,0,1),ease=t*t*(3-2*t)
            this.place.lerpVectors(this.landFrom,this.landTo,ease)
            this.heading=this.landYaw+angleDifference(this.landTargetYaw-this.landYaw)*ease
            this.commitPose(this.landBank*(1-ease),this.landPitch*(1-ease))
            if(t>=1){
                this.setDocked(this.nextCity);this.clearStars()
                this.album.arrive(this.city)
                this.mode=this.kind==='race'?'arrived':'visit'
                this.updatePostcard();this.frameParked();this.showStrip()
                if(this.city>0&&!this.album.read.has(this.city))this.tell('Has llegado a '+this.stops[this.city].name+'. Toca el monumento o la carta para leerla.')
            }
            return
        }
        if(this.mode!=='flying'&&this.mode!=='loop')return
        const loop=this.mode==='loop'
        if(!loop)this.flightTime+=dt
        this.cruiseAge+=dt
        const inputs=this.game.inputs,action=n=>inputs.actions.get(n)?.active
        const steering=(action('right')?1:0)-(action('left')?1:0)
        const touch=inputs.nipple.active&&inputs.pointer.touches.length===1&&inputs.nipple.progress>.075
        if(this.auto&&!this.returning&&(touch||steering))this.choosePilot(false)
        const fast=(this.boosting&&!loop)||action('boost')||action('forward')
        const targetSpeed=action('backward')?5:fast?18:this.auto?10.5:14.1
        this.speed=THREE.MathUtils.damp(this.speed,targetSpeed,2.3,dt)
        const speed=this.speed
        const airborne=THREE.MathUtils.smoothstep(this.cruiseAge,.45,2.05)
        const maxRate=1.1+1.35*airborne
        const advance=dt*speed/this.track.length
        const end=this.stops[this.nextCity].u,begin=loop?0:this.stops[this.city].u
        if(this.auto&&this.joinU===null){
            const nextU=this.u+advance
            const remaining=THREE.MathUtils.euclideanModulo(end-this.u,1)
            this.u=remaining<=advance?end:nextU%1
            const p=this.track.getPointAt(this.u),t=this.track.getTangentAt(this.u)
            this.place.x=p.x;this.place.z=p.z
            this.heading=this.attitude.turn(this.attitude.rateTowards(Math.atan2(t.z,t.x),3.2),dt)
        }else{
            let rate=0,joinPoint=null
            if(this.auto){
                joinPoint=this.track.getPointAt(this.joinU)
                rate=this.attitude.rateTowards(yawBetween(this.place,joinPoint),maxRate)
            }else if(touch){
                rate=this.attitude.rateTowards(inputs.nipple.targetAngle,maxRate)
                this.aim=null;this.game.view.focusPoint.isTracking=true
            }else if(steering){
                rate=steering*maxRate;this.aim=null;this.game.view.focusPoint.isTracking=true
            }else if(this.aim!==null)rate=this.attitude.rateTowards(this.aim,maxRate)
            this.heading=this.attitude.turn(rate,dt)
            if(joinPoint){
                // Ease back onto the centreline even when it lies behind the nose.
                const distance=Math.hypot(joinPoint.x-this.place.x,joinPoint.z-this.place.z)
                const fraction=Math.min(1,speed*dt/Math.max(.001,distance))
                this.place.x+=(joinPoint.x-this.place.x)*fraction
                this.place.z+=(joinPoint.z-this.place.z)*fraction
            }else{
                this.place.x+=Math.cos(this.heading)*speed*dt
                this.place.z+=Math.sin(this.heading)*speed*dt
            }
            this.u=this.track.closest(this.place,begin,loop?1:end,1.04+1.75*airborne)
            const lane=this.track.getPointAt(this.u),offRoad=Math.hypot(lane.x-this.place.x,lane.z-this.place.z)
            if(this.auto&&this.joinU!==null){
                const p=this.track.getPointAt(this.joinU)
                if(Math.hypot(p.x-this.place.x,p.z-this.place.z)<1.05){this.u=this.joinU;this.joinU=null;this.returning=false}
            }else if(Math.max(Math.abs(this.place.x),Math.abs(this.place.z))>96||(!loop&&offRoad>23)){
                this.rejoin();this.returning=this.joinU!==null
            }
        }
        const lane=this.track.getPointAt(this.u)
        const offRoad=Math.hypot(lane.x-this.place.x,lane.z-this.place.z)
        let ground=lane.y
        if(offRoad>5.2){
            const ray=new this.game.RAPIER.Ray({x:this.place.x,y:24,z:this.place.z},{x:0,y:-1,z:0})
            const hit=this.game.world.floor.physical.colliders[0].castRay(ray,50,true)
            ground=Math.max(-.18,hit>=0?24-hit:0)
        }
        const lift=1.04+1.75*airborne
        this.place.y=THREE.MathUtils.damp(this.place.y,ground+lift,7,dt)
        this.attitude.tilt(this.attitude.turnRate,airborne,.033*Math.sin(Math.PI*airborne),dt)
        this.commitPose(this.attitude.bank,this.attitude.pitch)
        if(!loop)this.collect(dt)
        if(this.cruiseAge>1.65&&!this.returning){
            const target=loop&&!this.auto?this.stopInReach():this.nextCity
            if(target!==null){
                const s=this.stops[target],p=this.track.getPointAt(s.u)
                if(Math.hypot(p.x-this.place.x,p.z-this.place.z)<2.45&&Math.abs(p.y+lift-this.place.y)<2){
                    this.nextCity=target;this.mode='landing';this.landFrom=this.place.clone();this.landTo=p.clone()
                    this.landTo.y+=1.04;this.landAge=0;this.landYaw=this.heading
                    this.landBank=this.attitude.bank;this.landPitch=this.attitude.pitch
                    const t=this.track.getTangentAt(s.u);this.landTargetYaw=Math.atan2(t.z,t.x)
                    this.clearStars()
                }
            }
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
            'Tiempo '+formatTime(this.flightTime)+' · Récord '+formatTime(this.record)+' · '+this.collected+'/36 estrellas. Tu pandilla te espera a la salida de Tenerife. Han aparcado en llegadas y ya les están pitando.',
            [button('Intentar otra vez',()=>this.launchChallenge()),button('Vuelo libre',()=>this.visit(this.city))])
    }
    startLoop(index=this.city){
        const rolling=this.mode==='ground',fromSite=this.mode==='site'
        this.kind='free';this.clearStars()
        if(rolling||fromSite){
            this.place.copy(this.body.translation())
            this.heading=rolling?this.attitude.heading:this.heading
            if(!rolling)this.attitude.reset(this.heading)
            this.city=index;this.returning=false
            this.body.setBodyType(this.game.RAPIER.RigidBodyType.KinematicPositionBased,true)
            this.body.setEnabledRotations(true,true,true,true)
            this.body.setNextKinematicTranslation(this.place)
        }else this.setDocked(index)
        this.mode='loop';this.nextCity=(index+1)%this.stops.length
        this.speed=rolling?Math.max(2,Math.min(10,this.game.physicalVehicle.xzSpeed)):3
        this.cruiseAge=0;this.leftDeparture=false
        this.dockFocus=null;this.setViewAngle(25);this.game.view.focusPoint.isTracking=true
        this.choosePilot(!rolling)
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
        const origin=this.track.getPointAt(this.stops[this.city].u)
        if(!this.leftDeparture&&Math.hypot(origin.x-this.place.x,origin.z-this.place.z)>8)this.leftDeparture=true
        const index=this.nearestStop()
        return index!==this.city||this.leftDeparture?index:null
    }
    freeTaxi(){
        if(this.kind!=='free')return
        if(this.mode==='loop'){
            this.setDocked(this.nearestStop())
        }
        this.attitude.reset(this.heading);this.nearStop=null;this.dockFocus=null
        this.setViewAngle(25);this.game.view.focusPoint.isTracking=true
        // Keep the chassis upright on its landing gear while retaining yaw and collisions.
        this.body.setBodyType(this.game.RAPIER.RigidBodyType.Dynamic,true)
        this.body.setEnabledRotations(false,true,false,true)
        this.body.setLinvel({x:0,y:0,z:0},true)
        this.body.setAngvel({x:0,y:0,z:0},true)
        this.mode='ground';this.showStrip();this.updateNearby()
    }
}
