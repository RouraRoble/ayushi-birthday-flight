import * as THREE from 'three/webgpu'
import { angleDifference } from './FlightAttitude.js'

// A second finger does not always generate a click while the first is dragging or steering.
export function enableSecondFinger(button) {
    let handledTouch = null
    button.addEventListener('pointerdown', () => { handledTouch = null })
    button.addEventListener('pointerup', event => {
        if (event.pointerType !== 'touch' || event.isPrimary || button.disabled) return
        if (!button.contains(document.elementFromPoint(event.clientX, event.clientY))) return
        handledTouch = event.pointerId
        button.click()
    })
    button.addEventListener('click', event => {
        if (handledTouch !== null && event.detail && (event.pointerId === handledTouch || event.sourceCapabilities?.firesTouchEvents)) {
            event.preventDefault()
            event.stopImmediatePropagation()
        }
    }, true)
}

// The camera can explore the island while flight simulation continues underneath it.
export class FlightNavigation {
    get following() { return this.mode !== 'explore' }
    get planeCentered() { return this.mode === 'aircraft' }

    constructor(flight, pick, tap) {
        this.flight = flight
        this.view = flight.game.view
        this.canvas = flight.game.canvasElement
        this.button = document.getElementById('center-flight')
        this.mode = 'overview'
        this.centering = false
        this.bearing = null
        this.ray = new THREE.Raycaster()
        this.ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
        this.ndc = new THREE.Vector2()
        this.from = new THREE.Vector3()
        this.to = new THREE.Vector3()
        this.centerOffset = new THREE.Vector3()
        this.button.onclick = () => this.center()
        const toolbar = this.button.parentElement
        const pilot = document.getElementById('pilot-toggle')
        const positionButton = () => {
            const host = pilot.getClientRects().length ? pilot.parentElement : toolbar
            if (this.button.parentElement !== host) {
                host.prepend(this.button)
                this.flight.postLayout = null
            }
        }
        new ResizeObserver(positionButton).observe(pilot)

        const pointers = new Map()
        const bowling = flight.game.world.areas.bowling.match
        let candidate = null
        const span = () => {
            const [a, b] = pointers.values()
            return Math.hypot(a.x-b.x, a.y-b.y)
        }
        const down = e => {
            if (!flight.kind || flight.paused() || e.button !== 0 || pointers.size >= 2) return
            if(document.activeElement!==this.canvas)this.canvas.focus({preventScroll:true})
            const ball=!pointers.size && bowling.grab(e)
            if(bowling.active&&!ball)return
            if(e.pointerType!=='mouse')this.canvas.setPointerCapture(e.pointerId)
            if(ball)return
            const p = {x:e.clientX, y:e.clientY, threshold:e.pointerType === 'touch' ? 10 : 5}
            pointers.set(e.pointerId, p)
            candidate = pointers.size === 1 ? {...p, target:pick(e), canTap:true} : null
            if (pointers.size === 2) this.canvas.classList.remove('is-panning')
        }
        const move = e => {
            if(e.pointerType==='mouse'&&!(e.buttons&1)){
                if(pointers.delete(e.pointerId)){candidate=null;this.canvas.classList.remove('is-panning')}
                if(bowling.pointer?.id===e.pointerId)bowling.cancelGrab()
                return
            }
            if ((pointers.size || bowling.pointer) && flight.paused()) { this.cancelGesture(); return }
            if(bowling.drag(e))return
            if (!pointers.has(e.pointerId)) return
            const previous = pointers.get(e.pointerId)
            const oldSpan = pointers.size === 2 ? span() : null
            const current = {x:e.clientX, y:e.clientY, threshold:previous.threshold}
            pointers.set(e.pointerId, current)
            // Two fingers zoom in the current view. A single finger explores the island.
            if (oldSpan !== null) {
                this.view.zoom.baseRatio = THREE.MathUtils.clamp(this.view.zoom.baseRatio + (span()-oldSpan)*.005, 0, 1)
                return
            }
            if (candidate && Math.hypot(current.x-candidate.x, current.y-candidate.y) < candidate.threshold) return
            this.pan(candidate || previous, current)
            candidate = null
        }
        const end = e => {
            if ((pointers.size || bowling.pointer) && flight.paused()) { this.cancelGesture(); return }
            if(bowling.release(e))return
            if (!pointers.has(e.pointerId)) return
            const press = candidate
            pointers.delete(e.pointerId)
            const [other] = pointers.values()
            if (!other) this.canvas.classList.remove('is-panning')
            candidate = other ? {...other, canTap:false} : null
            if (e.type === 'pointerup' && press?.canTap && Math.hypot(e.clientX-press.x, e.clientY-press.y) < press.threshold)
                tap(e, press.target)
        }
        this.canvas.addEventListener('pointerdown', down)
        // A desktop browser can release capture while the mouse button is still held.
        // Track drags begun on the canvas through to release, including over the HUD.
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', end)
        window.addEventListener('pointercancel', end)
        this.canvas.addEventListener('lostpointercapture', e => {if(e.pointerType!=='mouse')end(e)})
        this.cancelGesture = () => {
            pointers.clear()
            candidate = null
            this.canvas.classList.remove('is-panning')
            bowling.cancelGrab()
        }
        window.addEventListener('blur', this.cancelGesture)
        document.addEventListener('visibilitychange', () => {if(document.hidden)this.cancelGesture()})
    }

    pan(previous, current) {
        const rect = this.canvas.getBoundingClientRect()
        const onGround = (p, target) => {
            this.ndc.set((p.x-rect.left)*2/rect.width-1, 1-(p.y-rect.top)*2/rect.height)
            this.ray.setFromCamera(this.ndc, this.view.camera)
            return this.ray.ray.intersectPlane(this.ground, target)
        }
        if (!onGround(previous, this.from) || !onGround(current, this.to)) return
        this.canvas.classList.add('is-panning')
        const focus = this.view.focusPoint
        if (this.following) {
            focus.position.copy(focus.smoothedPosition)
            this.button.classList.add('away')
            this.mode = 'explore'
            this.flight.refreshStrip()
        }
        this.centering = false
        this.bearing = null
        focus.isTracking = false
        const edge = this.flight.game.terrain.size / 2
        focus.position.x = THREE.MathUtils.clamp(focus.position.x + this.from.x-this.to.x, -edge, edge)
        focus.position.z = THREE.MathUtils.clamp(focus.position.z + this.from.z-this.to.z, -edge, edge)
    }

    center() {
        this.cancelGesture()
        this.flight.game.world.areas.bowling.match.leave(true)
        this.centerOffset.copy(this.view.focusPoint.smoothedPosition).sub(this.flight.game.physicalVehicle.position)
        this.button.classList.remove('away')
        this.mode = 'aircraft'
        this.centering = true
        this.bearing = -Math.PI/2 - this.flight.heading
        this.flight.setViewAngle(25)
        this.view.zoom.baseRatio = .5
        this.flight.refreshStrip()
    }

    overview() {
        this.cancelGesture()
        this.button.classList.remove('away')
        this.mode = 'overview'
        this.centering = false
        this.bearing = null
        this.view.spherical.theta = Math.PI/4
        this.view.optimalArea.needsUpdate = true
    }

    update(dt) {
        const focus = this.view.focusPoint
        focus.isTracking = this.following
        const target = (!this.planeCentered && this.flight.dockFocus) || this.flight.game.physicalVehicle.position
        focus.trackedPosition.copy(target)
        const lift = this.flight.clearance
        if (!this.flight.dockFocus && !this.planeCentered) focus.trackedPosition.y -= lift * .22
        const blur = this.flight.game.rendering.cheapDOFPass
        if (blur) blur.amount.value = .003 * (1 - THREE.MathUtils.smoothstep(lift, .4, 4))
        if (this.centering) {
            // Ease the initial separation, so a moving aircraft can still be caught exactly.
            this.centerOffset.multiplyScalar(Math.exp(-12*dt))
            if (this.centerOffset.lengthSq() < .001) this.centering = false
            else focus.trackedPosition.add(this.centerOffset)
        }
        if (this.planeCentered) {
            this.bearing = -Math.PI/2 - this.flight.heading
            const delta = angleDifference(this.bearing-this.view.spherical.theta)
            this.view.spherical.theta += delta * (Math.abs(delta) < .015 ? 1 : 1-Math.exp(-12*dt))
            if (Math.abs(delta) > .0001) this.view.optimalArea.needsUpdate = true
            if (Math.abs(delta) < .015) this.bearing = null
        }
    }
}
