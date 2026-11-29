const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))
const damp = (from, to, rate, dt) => from + (to - from) * -Math.expm1(-rate * dt)
const degrees = Math.PI / 180
export const angleDifference = angle => Math.atan2(Math.sin(angle), Math.cos(angle))

// Local +X is the nose and +Z is the starboard wing. A right turn needs positive roll.
export class FlightAttitude {
    reset(heading) {
        this.heading = heading
        this.turnRate = 0
        this.bank = 0
        this.pitch = 0
    }

    rateTowards(target, maxRate) {
        let error = angleDifference(target - this.heading)
        // A finger held directly behind the plane can straddle the +/-pi seam.
        if (Math.abs(error) > Math.PI - .13 && Math.abs(this.turnRate) > .12)
            error = Math.abs(error) * Math.sign(this.turnRate)
        return clamp(error * 5.5, maxRate)
    }

    turn(rate, dt) {
        this.turnRate = damp(this.turnRate, rate, 6.5, dt)
        this.heading = angleDifference(this.heading + this.turnRate * dt)
        return this.heading
    }

    tilt(turnRate, airborne, pitch, dt) {
        const maxBank = (1.15 + 3.65 * airborne) * degrees
        const target = clamp(turnRate / 1.85, 1) * maxBank
        const change = damp(this.bank, target, 4.8, dt) - this.bank
        this.bank += clamp(change, (4 + 10 * airborne) * degrees * dt)
        this.pitch = damp(this.pitch, pitch, 5, dt)
    }
}
