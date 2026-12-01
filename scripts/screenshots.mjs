import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { chromium, devices } from '@playwright/test'

const PORT = 5188
const BASE = `http://127.0.0.1:${PORT}`
const OUT = 'docs/screenshots'

function run(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      shell: true,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} exit ${code}`))))
  })
}

async function waitForServer(timeoutMs = 60_000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(BASE)
      if (response.ok) return
    } catch {
      // reintentar
    }
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  throw new Error('El servidor de preview no respondió.')
}

async function main() {
  const external = process.env.SHOTS_EXTERNAL === '1'
  await mkdir(OUT, { recursive: true })
  if (!external) {
    console.log('› Compilando con documentos de ejemplo…')
    await run('npm', ['run', 'build'], { VITE_DEMO: '1', VITE_BASE: '/' })
  }

  let preview
  if (!external) {
    console.log('› Levantando preview…')
    preview = spawn(
      'npm',
      ['run', 'preview', '--', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      {
        shell: true,
        stdio: 'ignore',
      },
    )
  }

  let browser
  try {
    await waitForServer()
    browser = await chromium.launch()

    const desktop = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      deviceScaleFactor: 1,
      locale: 'es-VE',
    })
    const page = await desktop.newPage()
    await page.goto(BASE)
    await page.getByRole('heading', { name: 'Tus documentos, con memoria.' }).waitFor()
    await page.waitForTimeout(600)
    await page.screenshot({ path: `${OUT}/01-biblioteca.png` })
    await page.screenshot({ path: `${OUT}/02-biblioteca-completa.png`, fullPage: true })

    await page.getByRole('link', { name: 'Contrato de servicios profesionales' }).click()
    await page.getByText('Resumen extractivo').waitFor()
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${OUT}/03-detalle.png` })

    await page.goto(`${BASE}/chat`)
    await page.getByRole('button', { name: '¿Cuál es el plazo de pago de las facturas?' }).click()
    await page.getByText(/15 días calendario/).first().waitFor()
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${OUT}/04-chat.png` })

    await page.goto(`${BASE}/settings`)
    await page.getByRole('heading', { name: 'Ajustes del espacio' }).waitFor()
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${OUT}/05-ajustes.png` })

    const mobile = await browser.newContext({
      ...devices['Pixel 7'],
      locale: 'es-VE',
    })
    const phone = await mobile.newPage()
    await phone.goto(BASE)
    await phone.getByRole('heading', { name: 'Tus documentos, con memoria.' }).waitFor()
    await phone.waitForTimeout(500)
    await phone.screenshot({ path: `${OUT}/06-movil-biblioteca.png` })

    await phone.goto(`${BASE}/chat`)
    await phone.getByRole('button', { name: '¿Qué recargo se aplica por mora?' }).click()
    await phone.getByText(/2 % mensual/).waitFor()
    await phone.waitForTimeout(400)
    await phone.screenshot({ path: `${OUT}/07-movil-chat.png` })

    await browser.close()
    console.log(`✓ Capturas guardadas en ${OUT}`)
  } finally {
    await browser?.close()
    if (preview?.pid) {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(preview.pid), '/T', '/F'], { stdio: 'ignore' })
      } else {
        preview.kill('SIGTERM')
      }
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
