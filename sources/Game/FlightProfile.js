export const parkedHeight = 1.04
export const cruiseHeight = 7.2
export const approachLength = 29

function easeDistance(distance, start, end) {
    const t = Math.max(0, Math.min(1, (distance - start) / (end - start)))
    return t * t * (3 - 2 * t)
}

// Distances are horizontal metres. Stars and both pilots fly this same vertical profile.
export function flightLift(fromTakeoff, toTouchdown) {
    const climb = easeDistance(fromTakeoff, .65, 20)
    const descent = easeDistance(toTouchdown, .8, approachLength)
    return cruiseHeight * Math.min(climb, descent)
}

export function gearExtension(clearance) {
    return 1 - easeDistance(clearance, 1.3, 5.6)
}

export function manualApproachDistance(dx, dz, heading) {
    const forward = dx * Math.cos(heading) + dz * Math.sin(heading)
    const crossTrack = dx * Math.sin(heading) - dz * Math.cos(heading)
    return Math.hypot(dx, dz) + Math.abs(crossTrack) * 2 + Math.max(0, -forward) * 2
}
