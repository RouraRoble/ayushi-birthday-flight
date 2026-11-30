import * as THREE from 'three/webgpu'
import sections from '../../data/runway-center.json'

// Ground reference used to place the six airfields in the existing scenery.
export class AirfieldCurve extends THREE.Curve {
    constructor(spawn, roadHeight) {
        super()
        const circuit=sections.map(([x,,z])=>new THREE.Vector3(x,roadHeight,z))
        const originalDistances=[0]
        for(let i=0;i<circuit.length;i++)
            originalDistances.push(originalDistances[i]+circuit[i].distanceTo(circuit[(i+1)%circuit.length]))
        const indexAt=fraction=>originalDistances.findIndex(distance=>distance>=fraction*originalDistances.at(-1))
        const entrance=indexAt(.154),exit=indexAt(.943)
        const origin=spawn.position.clone().setY(roadHeight)
        const forward=new THREE.Vector3(Math.cos(spawn.rotation),0,-Math.sin(spawn.rotation))
        const fromOrigin=(distance,height=0)=>origin.clone().addScaledVector(forward,distance).setY(roadHeight+height)
        const tangentAt=i=>circuit[i+1].clone().sub(circuit[i-1]).normalize()
        const east=(x,y,z)=>new THREE.Vector3(x,y+roadHeight,z)
        const sample=points=>{
            const curve=new THREE.CatmullRomCurve3(points)
            return curve.getSpacedPoints(Math.ceil(curve.getLength()/.9))
        }
        // Leave the original welcome circle nose first, then climb over the eastern village.
        const outbound=sample([origin,fromOrigin(6),fromOrigin(14,2.4),
            east(64,7,38),east(69,9.5,22),east(66,9,1),east(60,7,-23),
            east(54,2.6,-43),circuit[entrance].clone().addScaledVector(tangentAt(entrance),-6),circuit[entrance]])
        const inbound=sample([circuit[exit],circuit[exit].clone().addScaledVector(tangentAt(exit),5),
            east(-2,4,32),east(12,7,29),fromOrigin(-15,3),fromOrigin(-6),origin])
        this.setPoints(
            [...outbound.slice(0,-1),...circuit.slice(entrance,exit+1),...inbound.slice(1)],
            [0,...[.165,.345,.52,.745,.87].map(fraction=>outbound.length-1+indexAt(fraction)-entrance)]
        )
    }
    setPoints(points, stops) {
        this.points=points
        this.distances=[0]
        for(let i=1;i<points.length;i++)
            this.distances.push(this.distances[i-1]+points[i].distanceTo(points[i-1]))
        this.length=this.distances.at(-1)
        this.stopUs=stops.map(i=>this.distances[i]/this.length)
    }
    setAirRoutes() {
        // Only the short runway thresholds follow the road. The airways cross the landscape.
        const flyovers=[
            [[67,36],[77,8],[69,-26]],
            [[47,-83],[17,-74],[-10,-60]],
            [[-34,-21],[-62,-38],[-86,-59]],
            [[-58,-87],[-47,-56],[-33,-16],[-40,12]],
            [[-82,25],[-86,46],[-76,63]],
            [[-24,75],[2,62],[18,39]]
        ]
        const groundY=this.points[0].y
        const threshold=(u,offset)=>this.getPointAt(u+offset/this.length).setY(groundY)
        const points=[],indices=[]
        for(const [i,via] of flyovers.entries()){
            const start=this.stopUs[i],end=this.stopUs[(i+1)%this.stopUs.length]
            const knots=[threshold(start,0),threshold(start,4),threshold(start,9),
                ...via.map(([x,z])=>new THREE.Vector3(x,groundY,z)),
                threshold(end,-10),threshold(end,-4),threshold(end,0)]
            const arc=new THREE.CatmullRomCurve3(knots)
            const leg=arc.getSpacedPoints(Math.ceil(arc.getLength()/.8))
            indices.push(points.length)
            points.push(...leg.slice(0,-1))
        }
        points.push(points[0].clone())
        this.setPoints(points,indices)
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
    closest(position,lo=0,hi=1) {
        let best=Infinity, result=lo
        const d=this.distances,p=this.points
        for(let i=0;i<p.length-1;i++){
            if(d[i+1]<lo*this.length || d[i]>hi*this.length)continue
            const a=p[i],b=p[i+1],dx=b.x-a.x,dz=b.z-a.z,s=dx*dx+dz*dz
            const f=THREE.MathUtils.clamp(((position.x-a.x)*dx+(position.z-a.z)*dz)/(s||1),0,1)
            const x=position.x-a.x-dx*f,z=position.z-a.z-dz*f
            const score=x*x+z*z
            if(score<best){best=score;result=(d[i]+f*(d[i+1]-d[i]))/this.length}
        }
        return THREE.MathUtils.clamp(result,lo,hi)
    }
}

export class BirthdayRunway {
    constructor(game) {
        this.game=game
        const road=game.world.scenery.references.items.get('road')[0]
        this.curve=new AirfieldCurve(game.respawns.getDefault(),road.position.y)
        this.stops=[
            ['BCN','Barcelona'],['LHR','Londres'],['BIO','Bilbao'],
            ['AGR','Agra'],['NYC','Nueva York'],['TFS','Tenerife']
        ].map(([code,name],i)=>{
            const u=this.curve.stopUs[i]
            return {code,name,u,landmarkPosition:this.findPad(u)}
        })
        this.curve.setAirRoutes()
        this.stops.forEach((stop,i)=>{
            stop.u=this.curve.stopUs[i]
            stop.threshold=this.curve.getPointAt(stop.u)
        })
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
    initTraffic(){
        const player=this.game.world.visualVehicle.aircraft
        // All visitors share the same aircraft geometry and livery; they never own a physics body.
        this.traffic=[0,1,2].map((k)=>{
            const visitor=player.group.clone(true)
            visitor.name='Tráfico aéreo '+(k+1);visitor.scale.setScalar([.73,.82,.67][k])
            visitor.getObjectByName('Landing gear').visible=false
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
            visitor.position.set(x,19+i*2.6+Math.sin(a*2.8),z)
            visitor.rotation.order='YXZ';visitor.rotation.y=-Math.atan2(2*(32+i*5)*Math.cos(a*2+i),(53+i*6)*Math.cos(a))
            visitor.rotation.x=Math.sin(a+i)*.22
            visitor.visible=Math.hypot(x-focus.x,z-focus.z)<84
            rotors.forEach((r,k)=>{if(r)r.rotation.x=elapsed*(k? -24:24)})
        })
    }
}
