import * as THREE from 'three/webgpu'
import { uniform } from 'three/tsl'
import { Game } from '../Game.js'
import { BirthdayPlane } from './BirthdayPlane.js'
import { gearExtension } from '../FlightProfile.js'

export class VisualVehicle {
    constructor() {
        this.game = Game.getInstance()
        this.aircraft = new BirthdayPlane(this.game.materials)
        this.model = this.aircraft.group
        this.worldToAircraft = uniform(new THREE.Matrix4())
        this.game.scene.add(this.model)
        this.tickCallback = () => this.update()
        this.game.ticker.events.on('tick',this.tickCallback,8)
        this.update()
    }
    update() {
        const physical = this.game.physicalVehicle
        this.model.position.copy(physical.position)
        this.model.quaternion.copy(physical.quaternion)
        this.model.updateWorldMatrix(true,false)
        this.worldToAircraft.value.copy(this.model.matrixWorld).invert()
        this.aircraft.update(this.game.ticker.delta,this.game.ticker.elapsed,physical.xzSpeed,this.game.reveal.step>=1,
            gearExtension(this.game.birthday?.clearance ?? 0))
    }
    destroy() {
        this.game.ticker.events.off('tick',this.tickCallback)
        this.aircraft.dispose()
    }
}
