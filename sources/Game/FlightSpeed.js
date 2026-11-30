// Speeds are world metres per second. Releasing the throttle lets the plane roll to a stop.
export function flightSpeed(speed, {automatic, race, throttle, brake, boost}, dt) {
    const touringSpeed = 6.2
    const target = brake ? 0 : automatic ? (race ? (boost ? 18 : 10.5) : touringSpeed)
        : throttle ? (race && boost ? 18 : 7) : 0
    const rate = target > speed ? (race && automatic ? 13 : 2.6) : brake ? 10 : 4.8
    const increment = rate * dt
    return speed < target ? Math.min(target, speed + increment) : Math.max(target, speed - increment)
}
