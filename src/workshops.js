import { scheduleLessons } from './schedule.js'
import { identityLessons } from './identity.js'
import { remoteLessons } from './remote.js'
import { gatewayLessons } from './gateway.js'
import { databaseLessons } from './database.js'

export const workshopLessons = [
  ...scheduleLessons, ...identityLessons, ...remoteLessons, ...gatewayLessons, ...databaseLessons
]

export const workshopFiles = Object.fromEntries(workshopLessons.flatMap(l =>
  Object.keys(l.practice.files).map(path => [path, ''])))

export const workshopSummaries = Object.fromEntries(workshopLessons.map(l => [l.id, l.summary]))
