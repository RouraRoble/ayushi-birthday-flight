import * as THREE from 'three/webgpu'
import { color } from 'three/tsl'
import { MeshDefaultMaterial } from '../Materials/MeshDefaultMaterial.js'
import sections from '../../data/runway-center.json'

// Centre pairs from refRoad's UV cross-sections, ordered from the original circuit gantry.
// The two branches meet in plan; the north/south branch passes above the east/west lane.
export class AirfieldCurve extends THREE.Curve {
    constructor() {
        super()
        this.points = sections.map(([x,y,z]) => new THREE.Vector3(x,y,z))
        this.points.push(this.points[0].clone())
        this.distances = [0]
        for(let i=1;i<this.points.length;i++)
            this.distances.push(this.distances[i-1]+this.points[i].distanceTo(this.points[i-1]))
        this.length = this.distances.at(-1)
    }
    getLength() { return this.length }
    getPoint(t,target=new THREE.Vector3()) { return this.getPointAt(t,target) }
    getPointAt(u,target=new THREE.Vector3()) {
        const distance = THREE.MathUtils.euclideanModulo(u,1)*this.length
        let low=0, high=this.points.length-1
        while(high-low>1) {
            const mid=(low+high)>>1
            if(this.distances[mid]<=distance) low=mid
            else high=mid
        }
        const f=(distance-this.distances[low])/(this.distances[high]-this.distances[low])
        return target.lerpVectors(this.points[low],this.points[high],f)
    }
    getTangentAt(u,target=new THREE.Vector3()) {
        const h=.7/this.length
        return target.subVectors(this.getPointAt(u+h),this.getPointAt(u-h)).normalize()
    }
    closest(position,lo=0,hi=1,clearance=0) {
        let best=Infinity, result=lo
        const d=this.distances,p=this.points
        for(let i=0;i<p.length-1;i++){
            if(d[i+1]<lo*this.length || d[i]>hi*this.length)continue
            const a=p[i],b=p[i+1],dx=b.x-a.x,dz=b.z-a.z,s=dx*dx+dz*dz
            const f=THREE.MathUtils.clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/(s||1),0,1)
            const x=position.x-a.x-dx*f,z=position.z-a.z-dz*f
            const y=position.y-clearance-(a.y+(b.y-a.y)*f)
            const score=x*x+z*z+.08*y*y
            if(score<best){best=score;result=(d[i]+f*(d[i+1]-d[i]))/this.length}
        }
        return THREE.MathUtils.clamp(result,lo,hi)
    }
}

export class BirthdayRunway {
    constructor(game) {
        this.game=game;this.curve=new AirfieldCurve()
        this.group=new THREE.Group();this.group.name='Pista 29 · circuito perimetral'
        game.scene.add(this.group)
        this.drawSurface()
        this.stops=[
            ['BCN','Barcelona',0],['LHR','Londres',.165],['BIO','Bilbao',.345],
            ['AGR','Agra',.52],['NYC','Nueva York',.745],['TFS','Tenerife',.87]
        ].map(([code,name,u])=>({code,name,u,landmarkPosition:this.findPad(u)}))
        this.drawMarkings()
        this.initTraffic()
        game.ticker.events.on('tick',()=>this.flyTraffic(),10)
    }
    lane(u,lateral=0,above=0) {
        const p=this.curve.getPointAt(u),t=this.curve.getTangentAt(u)
        return p.add(new THREE.Vector3(-t.z,0,t.x).normalize().multiplyScalar(lateral)).add(new THREE.Vector3(0,above,0))
    }
    findPad(u) {
        const floors=this.game.world.floor.physical.body
        const canopy=['birchTrees','cherryTrees','oakTrees'].flatMap(k=>this.game.world[k].references||[])
        const shrubs=this.game.resources.bushesReferences.scene.children
        const sample=(x,z)=>{
            const ray=new this.game.RAPIER.Ray({x,y:25,z},{x:0,y:-1,z:0})
            const hit=this.game.physics.world.castRay(ray,45,true,undefined,undefined,undefined,this.game.physicalVehicle.chassis.physical.body)
            return {y:hit?25-hit.timeOfImpact:0,clear:hit?.collider.parent()?.handle===floors.handle}
        }
        let best=null,lowest=Infinity
        for(const shift of [0,-.005,.005,-.009,.009,-.014,.014]) for(const side of [-1,1]) for(const setback of [9.3,10.7]){
            const p=this.lane(u+shift,side*setback)
            const samples=[[-3,-2],[-3,2],[3,-2],[3,2],[0,0]].map(([x,z])=>sample(p.x+x,p.z+z))
            const heights=samples.map(s=>s.y),median=[...heights].sort((a,b)=>a-b)[2]
            const trees=canopy.filter(o=>o.position&&Math.hypot(o.position.x-p.x,o.position.z-p.z)<6).length
            const bushes=shrubs.filter(o=>Math.abs(o.position.x-p.x)<4.8 && Math.abs(o.position.z-p.z)<4.1).length
            const score=samples.filter(v=>!v.clear).length*5+Math.abs(Math.max(...heights)-Math.min(...heights))*2+
                Math.max(0,-.25-median)*16+trees*14+bushes*14+Math.abs(shift)*210+(setback-9.3)*.7+
                (p.x+p.z>this.curve.getPointAt(u).x+this.curve.getPointAt(u).z?1:0)
            if(score<lowest){lowest=score;best=p.clone();best.y=Math.max(-.05,median)+.065}
        }
        return best
    }
    drawSurface() {
        const ref=this.game.world.scenery.references.items.get('road')[0]
        const n=560,points=[],uv=[],indices=[]
        for(let i=0;i<=n;i++){
            const u=i/n
            for(const side of [-1,1]){
                points.push(...this.lane(u,side*4.93,.018).toArray());uv.push(u*60,(side+1)*.5)
            }
            if(i<n){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
        }
        const geom=new THREE.BufferGeometry()
        geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
        geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals()
        const mesh=new THREE.Mesh(geom,ref.material)
        mesh.receiveShadow=true;mesh.name='Pavimento · material original del circuito'
        this.group.add(mesh);ref.visible=false
        const R=this.game.RAPIER,world=this.game.physics.world
        const pavement=world.createRigidBody(R.RigidBodyDesc.fixed())
        world.createCollider(R.ColliderDesc.trimesh(new Float32Array(points),new Uint32Array(indices))
            .setCollisionGroups(this.game.physics.categories.floor).setFriction(.72),pavement)
        const bridgeY=this.curve.getPointAt(.646).y
        if(bridgeY>1){
            const concrete=new MeshDefaultMaterial({colorNode:color('#ab907f')})
            for(const x of [-42.8,-33.6])for(const z of [-35,-20]){
                const height=this.curve.points.reduce((q,p)=>Math.abs(p.x+38.197)<.25&&Math.abs(p.z-z)<1.0?Math.max(q,p.y):q,1)
                const pier=new THREE.Mesh(new THREE.BoxGeometry(.56,height,.64),concrete);pier.position.set(x,height*.5,z)
                pier.castShadow=true;this.group.add(pier)
            }
        }
    }
    drawMarkings(){
        const matrices={white:[],yellow:[],blue:[],amber:[]},dummy=new THREE.Object3D()
        const mark=(kind,u,offset,elevation,length,width,height)=>{
            dummy.position.copy(this.lane(u,offset,elevation))
            const t=this.curve.getTangentAt(u)
            dummy.rotation.set(0,-Math.atan2(t.z,t.x),0,'YXZ')
            dummy.rotation.z=Math.asin(THREE.MathUtils.clamp(t.y,-1,1))
            dummy.scale.set(length,height,width);dummy.updateMatrix();matrices[kind].push(dummy.matrix.clone())
        }
        const len=this.curve.length
        for(let i=0;i<Math.floor(len/5);i++)mark('white',i/Math.floor(len/5),0,.070,2.6,.18,.02)
        const n=470
        for(let i=0;i<n;i++)for(const side of [-1,1])mark('white',i/n,side*4.52,.060,len/n*1.035,.095,.02)
        for(let i=0;i<90;i++)for(const side of [-1,1])mark(i%5===0?'amber':'blue',i/90,side*4.78,.12,.17,.17,.14)
        for(const {u} of this.stops){
            for(const offset of [-3.42,-2.76,-2.10,-1.44,1.44,2.10,2.76,3.42])mark('white',u-.004,offset,.079,2.3,.32,.02)
            for(const side of [-1,1])mark('yellow',u+.007,side*3,.073,1.0,.24,.02)
        }
        const materials={white:new MeshDefaultMaterial({colorNode:color('#f4e2cd')}),yellow:new MeshDefaultMaterial({colorNode:color('#f7c777')}),
            blue:new THREE.MeshBasicNodeMaterial({color:new THREE.Color('#81d7ff').multiplyScalar(1.5)}),
            amber:new THREE.MeshBasicNodeMaterial({color:new THREE.Color('#ffd397').multiplyScalar(1.6)})}
        for(const [kind,list] of Object.entries(matrices)){
            const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(),materials[kind],list.length)
            list.forEach((m,i)=>batch.setMatrixAt(i,m));batch.receiveShadow=true;batch.computeBoundingSphere();this.group.add(batch)
        }
        const c=document.createElement('canvas');c.width=256;c.height=256
        const ctx=c.getContext('2d');ctx.font='bold 156px Arial';ctx.fillStyle='#fff2dc';ctx.textAlign='center';ctx.fillText('29',128,180)
        const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace
        const number=new THREE.Mesh(new THREE.PlaneGeometry(3.2,4.3),new THREE.MeshBasicNodeMaterial({map:texture,transparent:true,depthWrite:false}))
        number.position.copy(this.lane(.005,0,.10));number.rotation.x=-Math.PI/2;this.group.add(number)
    }
    initTraffic(){
        const player=this.game.world.visualVehicle.aircraft
        // All visitors share the same aircraft geometry and livery; they never own a physics body.
        this.traffic=[0,1,2].map((k)=>{
            const visitor=player.group.clone(true)
            visitor.name='Tráfico aéreo '+(k+1);visitor.scale.setScalar([.73,.82,.67][k])
            this.game.scene.add(visitor)
            const rotors=player.propellers.map(r=>visitor.children[player.group.children.indexOf(r)])
            return {visitor,rotors}
        })
    }
    flyTraffic(){
        const elapsed=this.game.ticker.elapsed,focus=this.game.view.focusPoint.position
        this.traffic.forEach(({visitor,rotors},i)=>{
            const a=elapsed*(.057+i*.008)+i*2.094
            const x=(i===2?15:-11)+Math.sin(a)*(53+i*6), z=-9+Math.sin(a*2+i)*(32+i*5)
            visitor.position.set(x,10.8+i*2.6+Math.sin(a*2.8),z)
            visitor.rotation.order='YXZ';visitor.rotation.y=-Math.atan2(2*(32+i*5)*Math.cos(a*2+i),(53+i*6)*Math.cos(a))
            visitor.rotation.x=Math.sin(a+i)*.22
            visitor.visible=Math.hypot(x-focus.x,z-focus.z)<84
            rotors.forEach((r,k)=>{if(r)r.rotation.x=elapsed*(k? -24:24)})
        })
    }
}
