import scores from '../../worker.js'

export const onRequest = context => scores.fetch(context.request,context.env)
