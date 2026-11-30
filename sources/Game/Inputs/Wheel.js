import normalizeWheel from 'normalize-wheel'
import { Events } from '../Events.js'

export class Wheel
{
    constructor(element)
    {
        this.events = new Events()

        element.addEventListener('wheel', (_event) =>
        {
            const normalized = normalizeWheel(_event)

            this.events.trigger('roll', [ _event.shiftKey ? normalized.spinX : normalized.spinY ])
        }, { passive: true })
    }
}
