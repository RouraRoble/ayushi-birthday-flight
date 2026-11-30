import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cruiseHeight, flightLift, gearExtension, manualApproachDistance } from '../sources/Game/FlightProfile.js'

test('Despega, vuela nivelado y baja antes del umbral en ambos sentidos', () => {
    for (const length of [72, 110, 155]) {
        const height = metres => flightLift(metres, length - metres)
        assert.equal(height(0), 0)
        assert.equal(height(length), 0)
        assert.ok(height(8) > 2 && height(8) < height(16))
        assert.equal(height(24), cruiseHeight)
        assert.equal(height(length - 30), cruiseHeight)
        assert.ok(height(length - 14) > height(length - 4))
        assert.ok(height(length - 4) < .5)
        for (let metres = .25; metres <= length; metres += .25)
            assert.ok(Math.abs(height(metres) - height(metres - .25)) < .22)
    }
})

test('El tren se recoge en el ascenso y vuelve a desplegarse en la aproximación', () => {
    assert.equal(gearExtension(0), 1)
    assert.ok(gearExtension(2) > gearExtension(4))
    assert.equal(gearExtension(cruiseHeight), 0)
    assert.equal(gearExtension(flightLift(100, 4)), 1)
})

test('Volar hacia una escala inicia la aproximación y pasar de lado mantiene el crucero', () => {
    const approach = heading => flightLift(100, manualApproachDistance(15, 0, heading))
    assert.ok(approach(0) < cruiseHeight * .6)
    assert.equal(approach(Math.PI / 2), cruiseHeight)
    assert.equal(approach(Math.PI), cruiseHeight)
    assert.equal(flightLift(36, Infinity), cruiseHeight)
})
