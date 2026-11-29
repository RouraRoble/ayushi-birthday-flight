import * as THREE from 'three/webgpu'
import { Game } from '../Game.js'
import { BirthdayPlane } from './BirthdayPlane.js'

// The original foliage shader uses the vehicle's projected centre to part leaves.
export class VisualVehicle {
    constructor() {
        this.game = Game.getInstance()
        this.aircraft = new BirthdayPlane(this.game.materials)
        this.model = this.aircraft.group
        this.screenPosition = new THREE.Vector2()
        this.projected = new THREE.Vector3()
        this.taxiRotation = new THREE.Euler(0, 0, 0, 'YXZ')
        this.game.scene.add(this.model)
        this.tickCallback = () => this.update()
        this.game.ticker.events.on('tick',this.tickCallback,8)
        this.update()
    }
    update() {
        const physical = this.game.physicalVehicle
        this.model.position.copy(physical.position)
        const flight = this.game.birthday
        if (flight?.mode === 'ground') {
            const attitude = flight.attitude
            const heading = Math.atan2(physical.forward.z, physical.forward.x)
            const dt = this.game.ticker.delta
            attitude.turn(attitude.rateTowards(heading, 3), dt)
            const [frontRight,frontLeft,rearRight,rearLeft] = physical.wheels.items
            let pitch = 0
            if (physical.wheels.inContactCount === 4) {
                const rise = (frontRight.contactPoint.y + frontLeft.contactPoint.y - rearRight.contactPoint.y - rearLeft.contactPoint.y) * .5
                pitch = THREE.MathUtils.clamp(Math.atan2(rise, 2 * physical.wheels.settings.offset.x), -.18, .18)
            }
            attitude.tilt(attitude.turnRate, 0, pitch, dt)
            this.taxiRotation.set(attitude.bank, -attitude.heading, attitude.pitch, 'YXZ')
            this.model.quaternion.setFromEuler(this.taxiRotation)
        } else this.model.quaternion.copy(physical.quaternion)
        this.projected.copy(physical.position).project(this.game.view.camera)
        this.screenPosition.set(this.projected.x*.5+.5,.5-this.projected.y*.5)
        this.aircraft.update(this.game.ticker.delta,this.game.ticker.elapsed,physical.xzSpeed,this.game.reveal.step>=1)
    }
    destroy() {
        this.game.ticker.events.off('tick',this.tickCallback)
        this.aircraft.dispose()
    }
}
