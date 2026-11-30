import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flightSpeed } from '../sources/Game/FlightSpeed.js'

const manual = {automatic:false, race:false, throttle:false, brake:false, boost:false}

for (const hz of [30,60,120]) {
    test('El acelerador, el freno y el reposo responden a '+hz+' Hz', () => {
        const run = (initial, seconds, inputs) => {
            let speed = initial
            for (let frame=0; frame<hz*seconds; frame++)
                speed = flightSpeed(speed, {...manual,...inputs}, 1/hz)
            return speed
        }
        assert.equal(run(0,3,{}),0)
        assert.ok(Math.abs(run(0,1,{throttle:true})-2.6)<1e-8)
        assert.equal(run(0,6,{throttle:true}),7)
        assert.equal(run(7,2,{}),0)
        assert.equal(run(7,1,{throttle:true,brake:true}),0)
        assert.equal(run(0,8,{automatic:true,boost:true}),6.2)
    })
}
