import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { BirthdayPlane } from './BirthdayPlane.js'
import { gearExtension } from '../FlightProfile.js'

// The original foliage shader uses the vehicle's projected centre to part leaves.
export class VisualVehicle {
    constructor() {
        this.game = Game.getInstance()
        this.aircraft = new BirthdayPlane(this.game.materials)
        this.model = this.aircraft.group
        this.screenPosition = new THREE.Vector2()
        this.projected = new THREE.Vector3()
        this.game.scene.add(this.model)
        this.tickCallback = () => this.update()
        this.game.ticker.events.on('tick',this.tickCallback,8)
        this.update()
    }
    update() {
        const physical = this.game.physicalVehicle
        this.model.position.copy(physical.position)
        this.model.quaternion.copy(physical.quaternion)
        this.projected.copy(physical.position).project(this.game.view.camera)
        this.screenPosition.set(this.projected.x*.5+.5,.5-this.projected.y*.5)
        this.aircraft.update(this.game.ticker.delta,this.game.ticker.elapsed,physical.xzSpeed,this.game.reveal.step>=1,
            gearExtension(this.game.birthday?.clearance ?? 0))
    }
    destroy() {
        this.game.ticker.events.off('tick',this.tickCallback)
        this.aircraft.dispose()
    }
}
