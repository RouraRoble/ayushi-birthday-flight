import * as THREE from 'three/webgpu'
import { Game } from './Game.js'

export class RayCursor
{
    constructor()
    {
        this.game = Game.getInstance()

        this.currentIntersect = null
        this.intersects = []
        this.isAnyIntersecting = false
        this.needsTest = false

        this.raycaster = new THREE.Raycaster()
        this.ndcPointer = new THREE.Vector2()
        this.hitPoint = new THREE.Vector3()

        this.setPointerTesting()
    }

    addIntersect(description)
    {
        const intersect = { ...description }
        intersect.isIntersecting = false
        intersect.isDown = false

        if(intersect.shape instanceof THREE.Mesh)
        {
            intersect.position = new THREE.Vector3()
            intersect.shape.getWorldPosition(intersect.position)
        }
        else
            intersect.position = intersect.shape.center

        this.intersects.push(intersect)
        this.needsTest = intersect.active

        if(this.needsTest)
        {
            this.game.ticker.wait(1, () =>
            {
                if(this.needsTest)
                {
                    this.testIntersects('change')
                    this.needsTest = false
                }
            })
        }

        return intersect
    }

    removeIntersect(intersect)
    {
        this.intersects = this.intersects.filter(_intersect => _intersect !== intersect)
        if(this.currentIntersect === intersect) this.setHover(null)
    }

    inView(intersect)
    {
        const focus = this.game.view.focusPoint.position
        return intersect.active && Math.hypot(focus.x - intersect.position.x, focus.z - intersect.position.z) <= this.game.view.optimalArea.radius
    }

    hitDistance(raycaster, shape)
    {
        if(shape instanceof THREE.Mesh)
            return raycaster.intersectObject(shape)[0]?.distance ?? Infinity

        let point
        if(shape instanceof THREE.Sphere) point = raycaster.ray.intersectSphere(shape, this.hitPoint)
        else if(shape instanceof THREE.Box3) point = raycaster.ray.intersectBox(shape, this.hitPoint)
        else if(shape instanceof THREE.Plane) point = raycaster.ray.intersectPlane(shape, this.hitPoint)
        return point ? point.distanceTo(raycaster.ray.origin) : Infinity
    }

    pick(raycaster, clickableOnly = true)
    {
        let closest = null, distance = Infinity
        for(const intersect of this.intersects)
        {
            if((clickableOnly && !intersect.onClick) || !this.inView(intersect)) continue
            const hit = this.hitDistance(raycaster, intersect.shape)
            if(hit < distance) { distance = hit; closest = intersect }
        }
        return closest
    }

    setHover(next)
    {
        if(next === this.currentIntersect) return
        const previous = this.currentIntersect
        this.currentIntersect = next
        if(previous) {
            previous.isIntersecting = false
            previous.onLeave?.()
        }
        if(next) {
            next.isIntersecting = true
            next.onEnter?.()
        }
        this.isAnyIntersecting = next !== null
        this.game.canvasElement.style.cursor = next ? 'pointer' : ''
    }

    testIntersects(actionTrigger)
    {
        // Start
        if(actionTrigger === 'start' || actionTrigger === 'change')
        {
            if(actionTrigger === 'start')
            {
                this.deltaCursor.y = 0
                this.deltaCursor.x = 0
            }
            else if(actionTrigger === 'change')
            {
                this.deltaCursor.x += Math.abs(this.game.inputs.pointer.delta.x)
                this.deltaCursor.y += Math.abs(this.game.inputs.pointer.delta.y)
            }

            const {x,y} = this.game.inputs.pointer.current
            this.ndcPointer.set(2*x/this.game.viewport.width-1, 1-2*y/this.game.viewport.height)
            this.raycaster.setFromCamera(this.ndcPointer, this.game.view.camera)
            this.setHover(this.pick(this.raycaster, false))

            if(actionTrigger === 'start')
            {
                if(this.currentIntersect)
                {
                    this.currentIntersect.isDown = true

                    if(typeof this.currentIntersect.onDown === 'function')
                        this.currentIntersect.onDown()
                }
            }
        }

        // End
        else if(actionTrigger === 'end')
        {
            const intersects = this.intersects.filter(intersect => intersect.active)

            const distance = Math.hypot(this.deltaCursor.x, this.deltaCursor.y)
            
            // Each intersect
            for(const intersect of intersects)
            {
                if(intersect.isIntersecting)
                {
                    if(typeof intersect.onUp === 'function')
                    {
                        intersect.onUp()
                    }
                    
                    if(intersect.isDown)
                    {
                        intersect.isDown = false

                        // FlightNavigation dispatches the flight's single tap after ruling out a drag or pinch.
                        if(!this.game.birthday?.kind && typeof intersect.onClick === 'function' && distance < 25)
                            intersect.onClick()
                    }
                }
                else
                {
                    if(intersect.isDown)
                    {
                        intersect.isDown = false

                        if(typeof intersect.onUp === 'function')
                            intersect.onUp()
                    }
                }
            }
        }
    }

    setPointerTesting()
    {
        this.game.inputs.addActions([
            { name: 'rayPointer', categories: [ 'intro', 'wandering', 'racing', 'cinematic' ], keys: [ 'Pointer.any' ] },
        ])

        this.deltaCursor = { x: 0, y: 0 }

        this.game.inputs.events.on('rayPointer', (action) =>
        {
            this.testIntersects(action.trigger)
        })
    }
}
