import * as THREE from 'three/webgpu'
import { Font } from 'three/addons/loaders/FontLoader.js'
import { InteractivePoints } from '../InteractivePoints.js'
import outlines from '../../data/birthday-type.json'

// Pally Bold from Folio, drawn at the depth and with the palette of its landing-area letters.
const font = new Font(outlines)
const facing = .57

export class BirthdayWords {
    constructor(game, runway, activate) {
        this.game = game
        this.activate = activate
        const originals = game.world.areas.landing.references.items.get('letters')
        const original = originals[0].userData.object.visual.object3D
        const atlas = original.geometry.getAttribute('uv')
        const geometries = new Map()
        const glyph = letter => {
            if(geometries.has(letter)) return geometries.get(letter)
            const geometry = new THREE.ExtrudeGeometry(font.generateShapes(letter, 1.85), {
                depth: .34, bevelEnabled: true, bevelSegments: 2, bevelSize: .038, bevelThickness: .038, curveSegments: 4
            })
            geometry.computeBoundingBox()
            const center = geometry.boundingBox.getCenter(new THREE.Vector3())
            const size = geometry.boundingBox.getSize(new THREE.Vector3())
            geometry.translate(-center.x, -center.y, -center.z)
            const uv = geometry.getAttribute('uv')
            for(let i=0; i<uv.count; i++) uv.setXY(i, atlas.getX(0), atlas.getY(0))
            const item = { geometry, size, baseline: center.y }
            geometries.set(letter, item)
            return item
        }
        const R = game.RAPIER, world = game.physics.world
        const boards = runway.stops.map((stop,index) => {
            const lane = runway.curve.getPointAt(stop.u)
            const center = lane.clone().lerp(stop.landmarkPosition,.47)
            // Fit the departure name between the parked aircraft and the welcome lettering.
            if(index===0)center.set(lane.x+.9,lane.y,lane.z+3.55)
            center.y = Math.max(lane.y,stop.landmarkPosition.y)+.10
            return {data:{word:stop.name.toUpperCase(),action:stop.name},center,angle:facing,maxWidth:index===0?5.15:7.15}
        })
        const nameCenter=originals[0].position.clone().lerp(originals.at(-1).position,.5)
        nameCenter.y=.06
        this.welcomeIndex=boards.length
        boards.push({data:{word:'AYUSHI KANDA',action:'Tocar'},center:nameCenter,angle:original.rotation.y,maxWidth:13})
        boards.push({data:{word:'25 AÑOS',action:'Tocar'},center:nameCenter,angle:original.rotation.y,maxWidth:11})
        this.scattering=new Set()
        for(const item of originals){
            item.userData.object.visual.object3D.removeFromParent()
            item.userData.object.physical.body.setEnabled(false)
        }
        this.items = boards.map(({data,center,angle,maxWidth},index) => {
            const ageSign = index > this.welcomeIndex
            const orientation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),angle)
            const shapes = [...data.word].map(ch=>ch===' '?null:glyph(ch))
            const width = shapes.reduce((w,shape)=>w+(shape?shape.size.x+.13:.64),-.13)
            const scale = Math.min(1.17,maxWidth/width)
            let cursor = -width/2
            const letters = shapes.flatMap(shape => {
                if(!shape){cursor+=.64;return []}
                const {geometry,size,baseline}=shape
                const offset = (cursor+size.x/2)*scale
                cursor += size.x+.13
                const home = new THREE.Vector3(offset,0,0).applyQuaternion(orientation).add(center)
                home.y += Math.max(size.y/2,baseline)*scale
                const mesh = new THREE.Mesh(geometry,original.material)
                mesh.userData.destinationIndex=Math.min(index,this.welcomeIndex)
                mesh.visible=!ageSign
                mesh.scale.setScalar(scale); mesh.position.copy(home); mesh.quaternion.copy(orientation)
                mesh.castShadow = mesh.receiveShadow = true
                game.scene.add(mesh)
                if(index<this.welcomeIndex)return [{mesh,home,orientation}]
                const body = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(home.x,home.y,home.z).setRotation(orientation))
                world.createCollider(R.ColliderDesc.cuboid(size.x*scale*.47,size.y*scale*.48,size.z*scale*.48)
                    .setCollisionGroups(game.physics.categories.object).setFriction(.62).setRestitution(.23).setMass(.18),body)
                if(ageSign)body.setEnabled(false)
                return [{ mesh, body, home, orientation }]
            })
            let point=null
            if(index===this.welcomeIndex){
                const peg=center.clone();peg.y+=2.05
                point=game.interactivePoints.create(peg,data.action,InteractivePoints.ALIGN_RIGHT,
                    InteractivePoints.STATE_CONCEALED,()=>activate(index))
                point.radius=6.7
                point.intersect.shape.radius=1.2
            }
            const axis=new THREE.Vector3(width*scale/2,0,0).applyQuaternion(orientation)
            const mid=center.clone()
            mid.y+=Math.max(...shapes.filter(Boolean).map(shape=>shape.size.y))*scale*.5
            const ends=[mid.clone().sub(axis),mid.clone().add(axis)]
            return { data, center, point, letters, ends, footprint:{center,halfX:width*scale/2+.31,halfZ:.63,angle}, age: -1, brushed: false }
        })
        this.pickable=this.items.flatMap(word=>word.letters.map(letter=>letter.mesh))
        this.ageLetters=this.items.pop().letters
        game.ticker.events.on('tick',()=>this.update(game.ticker.delta),8)
    }
    cityNearTap(x,y,rect,camera,radius) {
        let nearest=null, best=radius*radius
        const screen=p=>{
            const v=p.clone().project(camera)
            return v.set((v.x+1)*rect.width*.5+rect.left,(1-v.y)*rect.height*.5+rect.top,v.z)
        }
        for(let index=0;index<this.welcomeIndex;index++){
            const [a,b]=this.items[index].ends.map(screen)
            if(Math.abs(a.z)>1||Math.abs(b.z)>1)continue
            const dx=b.x-a.x,dy=b.y-a.y
            const t=THREE.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1)
            const distance=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2
            if(distance<best){best=distance;nearest=index}
        }
        return nearest
    }
    scatter(index) {
        const word=this.items[index]
        if(word.age>=0)return
        word.age=0
        word.startedAt=performance.now()
        this.scattering.add(word)
    }
    bounceWelcome() {
        const word = this.items[this.welcomeIndex]
        if(word.age>=0) return
        if(!word.celebrated) this.celebrate(word)
        else this.game.world.confetti.pop(word.center,2.8,3.6)
        word.age=0
        word.letters.forEach(({body},i)=>{
            body.setBodyType(this.game.RAPIER.RigidBodyType.Dynamic,true)
            body.setLinvel({x:Math.sin(i*2.14)*.74,y:2.8+(i%3)*.47,z:Math.cos(i*1.8)*.58},true)
            body.setAngvel({x:Math.cos(i)*1.1,y:Math.sin(i*2)*1.3,z:Math.cos(i*2.2)*1.2},true)
        })
    }
    celebrate(word) {
        word.celebrated=true
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
        const origin=word.center.clone().lerp(this.game.birthday.place,.43)
        for(let i=0;i<(reduced?1:5);i++){
            const position=origin.clone()
            position.x+=(i-2)*1.8; position.z+=Math.sin(i*1.7)*2
            if(reduced)position.copy(origin)
            setTimeout(()=>this.game.world.confetti.pop(position,reduced?1.7:3.3,reduced?2:4.8+i%2),i*120)
        }
    }
    update(dt) {
        if(this.game.reveal.step<2) return
        for(const city of this.scattering){
            city.age=(performance.now()-city.startedAt)/1000
            city.letters.forEach(({mesh,home,orientation},i)=>{
                const t=THREE.MathUtils.clamp((city.age-i*.025)/1.15,0,1)
                const arc=4*t*(1-t)
                mesh.position.copy(home)
                mesh.position.x+=arc*Math.sin(2.37*i+.8)*.76
                mesh.position.z+=arc*Math.cos(2.37*i+.8)*.54
                mesh.position.y+=arc*(.8+(i%3)*.36)
                mesh.quaternion.copy(orientation)
                mesh.rotateZ(arc*Math.cos(2.37*i+.8)*.79)
                mesh.rotateX(arc*Math.sin(i+.4)*.52)
            })
            if(city.age>=1.15+(city.letters.length-1)*.025){city.age=-1;this.scattering.delete(city)}
        }
        const player=this.game.player.position, R=this.game.RAPIER
        const word=this.items[this.welcomeIndex]
        if(!word.celebrated && this.game.birthday.kind) {
            this.welcomeTime=(this.welcomeTime??0)+dt
            if(this.welcomeTime>=.45)this.bounceWelcome()
        }
        const near=word.letters.some(({home})=>Math.abs(home.y-player.y)<3.5 && (home.x-player.x)**2+(home.z-player.z)**2<1.55**2)
        if(near&&!word.brushed)this.activate(this.welcomeIndex,false)
        word.brushed=near
        if(word.age>=0){
            word.age+=dt
            if(!word.showingAge && word.age>=.82) {
                for(const {body,mesh} of word.letters){body.setEnabled(false);mesh.visible=false}
                word.letters=this.ageLetters;word.data.word='25 AÑOS';word.showingAge=true
                for(const [i,letter] of word.letters.entries()){
                    const {mesh,body,home}=letter
                    mesh.visible=true;mesh.position.copy(home);mesh.position.y+=.35+(i%3)*.12
                    body.setTranslation(mesh.position,true);body.setEnabled(true)
                    body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
                }
            }
            for(const letter of word.letters){
                const {body,mesh,home,orientation}=letter
                if(word.age<1.18){
                    mesh.position.copy(body.translation());mesh.quaternion.copy(body.rotation())
                }else{
                    if(!letter.returnFrom){
                        letter.returnFrom=mesh.position.clone();letter.returnRotation=mesh.quaternion.clone()
                        body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
                    }
                    const f=THREE.MathUtils.smoothstep(word.age,1.18,2.05)
                    mesh.position.lerpVectors(letter.returnFrom,home,f)
                    mesh.quaternion.slerpQuaternions(letter.returnRotation,orientation,f)
                    body.setNextKinematicTranslation(mesh.position);body.setNextKinematicRotation(mesh.quaternion)
                    if(f===1){
                        body.setTranslation(home,true);body.setRotation(orientation,true)
                        body.setBodyType(R.RigidBodyType.Fixed,false);letter.returnFrom=null;letter.returnRotation=null
                    }
                }
            }
            if(word.age>=2.05)word.age=-1
        }
    }
}
