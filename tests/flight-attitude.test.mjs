import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FlightAttitude, angleDifference } from '../sources/Game/FlightAttitude.js'

const degrees = Math.PI / 180

for (const hz of [30, 60, 120]) {
    test(`Las alas cambian de lado sin saltos a ${hz} Hz`, () => {
        const dt = 1 / hz
        for (const airborne of [0, 1]) {
            const attitude = new FlightAttitude()
            attitude.reset(Math.PI - .03)
            for (const direction of [-1, 1, -1, 1]) {
                for (let frame = 0; frame < hz; frame++) {
                    const previous = attitude.bank
                    attitude.turn(direction * 2.45, dt)
                    attitude.tilt(attitude.turnRate, airborne, 0, dt)
                    const limit = airborne ? 4.8 : 1.15
                    const maxChange = (airborne ? 14 : 4) * dt
                    assert.ok(Math.abs(attitude.bank) <= limit * degrees + 1e-9)
                    assert.ok(Math.abs(attitude.bank - previous) <= maxChange * degrees + 1e-9)
                }
                assert.equal(Math.sign(attitude.bank), direction)
            }
            for (let frame = 0; frame < 2 * hz; frame++) {
                attitude.turn(0, dt)
                attitude.tilt(attitude.turnRate, airborne, 0, dt)
            }
            assert.ok(Math.abs(attitude.bank) < .01 * degrees)
        }
    })
}

test('El rumbo cruza el norte sin invertir el giro y mantiene el sentido hacia un dedo situado detrás', () => {
    const attitude = new FlightAttitude()
    attitude.reset(Math.PI - .04)
    assert.ok(attitude.rateTowards(-Math.PI + .04, 2) > 0)
    for (let i = 0; i < 30; i++) attitude.turn(1, 1 / 60)
    for (const offset of [-.02, .02, -.01, .01]) {
        const behind = angleDifference(attitude.heading + Math.PI + offset)
        assert.ok(attitude.rateTowards(behind, 2) > 0)
    }
})
