import dotenv from 'dotenv'
import { spawn, spawnSync } from 'node:child_process'
import { createConnection } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: path.join(root, '.env') })
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
let parsedUri
try {
  parsedUri = new URL(mongoUri)
} catch {
  console.error('MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string.')
  process.exit(1)
}
const localHost = ['127.0.0.1', 'localhost', '::1'].includes(parsedUri.hostname)

function canReachMongo(host, port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port })
    const finish = (reachable) => {
      socket.destroy()
      resolve(reachable)
    }
    socket.setTimeout(900, () => finish(false))
    socket.once('connect', () => finish(true))
    socket.once('error', () => finish(false))
  })
}

if (localHost && !(await canReachMongo(parsedUri.hostname, Number(parsedUri.port || 27017)))) {
  console.log('Starting the local MongoDB service…')
  const docker = spawnSync('docker', ['compose', 'up', '-d', '--wait', 'mongodb'], {
    cwd: root,
    stdio: 'inherit',
  })
  if (docker.error || docker.status !== 0) {
    console.error(
      'Could not start MongoDB. Install Docker Desktop, start the Docker engine, or set MONGODB_URI to a reachable MongoDB deployment.',
    )
    process.exit(docker.status || 1)
  }
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = ['dev:api', 'dev:web'].map((script) =>
  spawn(npm, ['run', script], { cwd: root, stdio: 'inherit' }),
)
let stopping = false
function stop(exitCode = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM')
  process.exitCode = exitCode
}
for (const child of children) {
  child.once('error', (error) => {
    console.error('Could not start a ViralLens development server:', error.message)
    stop(1)
  })
  child.once('exit', (code, signal) => {
    if (!stopping) stop(signal ? 1 : code ?? 1)
  })
}
process.once('SIGINT', () => stop(0))
process.once('SIGTERM', () => stop(0))
