import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three/webgpu'
import {FlightNavigation,enableSecondFinger} from '../sources/Game/FlightNavigation.js'
import {angleDifference} from '../sources/Game/FlightAttitude.js'

function cameraInFlight(auto) {
    const position = new Vector3(8, 3, -12)
    const focusPoint = {smoothedPosition:new Vector3(-35, 0, 42), trackedPosition:new Vector3()}
    const navigation = Object.create(FlightNavigation.prototype)
    navigation.view = {focusPoint, spherical:{theta:Math.PI}, zoom:{baseRatio:.2}, optimalArea:{}}
    navigation.flight = {
        auto, heading:Math.PI/2-.04, speed:4, clearance:3, dockFocus:null,
        game:{physicalVehicle:{position}, rendering:{}, world:{areas:{bowling:{match:{leave(){}}}}}},
        setViewAngle(){}, refreshStrip(){}
    }
    navigation.centerOffset = new Vector3()
    navigation.button = {classList:{remove(){}}}
    navigation.cancelGesture = () => {}
    return navigation
}

for(const auto of [false,true]) {
    test('Centrar sigue los giros y la posición en '+(auto?'automático':'manual'), () => {
        const nav = cameraInFlight(auto)
        nav.center()
        // The first orientation crosses the ±π seam. The second turn follows after centring settles.
        for(let frame=0;frame<120;frame++) nav.update(1/60)
        assert.equal(nav.centering,false)
        const first = nav.view.spherical.theta
        assert.ok(Math.abs(first-Math.PI)<.1)
        nav.flight.heading += 1.4
        for(let frame=0;frame<100;frame++){
            nav.flight.game.physicalVehicle.position.x += .03
            nav.update(1/60)
        }
        assert.ok(Math.abs(angleDifference(nav.view.spherical.theta+Math.PI/2+nav.flight.heading))<.002)
        assert.deepEqual(nav.view.focusPoint.trackedPosition,nav.flight.game.physicalVehicle.position)
        assert.equal(nav.flight.auto,auto)
        assert.equal(nav.flight.speed,4)
    })
}

test('Explorar deja fija la vista mientras el avión sigue girando', () => {
    const nav = cameraInFlight(true)
    nav.mode = 'explore'
    nav.centering = false
    for(let frame=0;frame<60;frame++){
        nav.flight.heading += .04
        nav.update(1/60)
    }
    assert.equal(nav.view.focusPoint.isTracking,false)
    assert.equal(nav.view.spherical.theta,Math.PI)
    assert.equal(nav.view.zoom.baseRatio,.2)
    nav.overview()
    assert.equal(nav.following,true)
    assert.equal(nav.planeCentered,false)
})

test('El segundo dedo acciona el mando una sola vez y el teclado sigue funcionando', t => {
    const button = new EventTarget()
    const fire = (type,properties) => button.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),properties))
    button.click = () => fire('click',{detail:0})
    button.contains = target => target===button
    const previousDocument = Object.getOwnPropertyDescriptor(globalThis,'document')
    Object.defineProperty(globalThis,'document',{configurable:true,value:{elementFromPoint:()=>button}})
    t.after(()=>{
        if(previousDocument) Object.defineProperty(globalThis,'document',previousDocument)
        else delete globalThis.document
    })
    let count = 0
    enableSecondFinger(button)
    button.addEventListener('click',()=>{count++})
    fire('pointerdown',{pointerId:2,pointerType:'touch',isPrimary:false})
    fire('pointerup',{pointerId:2,pointerType:'touch',isPrimary:false,clientX:20,clientY:20})
    assert.equal(count,1)
    fire('click',{pointerId:2,detail:1})
    assert.equal(count,1)
    fire('click',{detail:0})
    assert.equal(count,2)
    fire('pointerdown',{pointerId:3,pointerType:'touch',isPrimary:true})
    fire('pointerup',{pointerId:3,pointerType:'touch',isPrimary:true})
    fire('click',{pointerId:3,detail:1})
    assert.equal(count,3)
})
