import Fastify from 'fastify'
import cors from '@fastify/cors'
import { healthRoutes } from './modules/health.js'
import { matchRoutes } from './modules/matches.js'
import { subscriptionRoutes } from './modules/subscriptions.js'
import { verificationRoutes } from './modules/verifications.js'

export function buildApp() {
  const app = Fastify({
    logger: true,
  })

  app.register(cors, {
    origin: true,
    credentials: true,
  })

  app.register(healthRoutes)
  app.register(matchRoutes)
  app.register(subscriptionRoutes)
  app.register(verificationRoutes)

  return app
}
