import { expect, test } from '@playwright/test'

test.describe('DocuMind', () => {
  test('carga los documentos de ejemplo y muestra métricas', async ({ page }) => {
    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Tus documentos, con memoria.' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Contrato de servicios profesionales' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Política de facturación y cobranza' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Acta de reunión del comité de producto' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Manual de operaciones del almacén' })).toBeVisible()
    await expect(page.getByText('en este navegador')).toBeVisible()
  })

  test('responde una pregunta con citas del documento correcto', async ({ page }) => {
    await page.goto('/chat')

    await expect(page.getByText('Hola. Tengo 4 documentos indexados.')).toBeVisible()
    await page.getByRole('button', { name: '¿Cuál es el plazo de pago de las facturas?' }).click()

    const answer = page.locator('main')
    await expect(answer.getByText(/15 días calendario/).first()).toBeVisible({ timeout: 15_000 })
    await expect(answer.getByText(/cobertura/)).toBeVisible()
    await expect(answer.getByText('Fuentes de la última respuesta')).toBeVisible()
    await expect(answer.getByText('Política de facturación y cobranza').last()).toBeVisible()
  })

  test('abre el detalle con resumen, entidades y fragmentos', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Contrato de servicios profesionales' }).click()

    await expect(page.getByRole('heading', { name: 'Contrato de servicios profesionales' })).toBeVisible()
    await expect(page.getByText('Resumen extractivo')).toBeVisible()
    await expect(page.getByText('Entidades detectadas')).toBeVisible()
    await expect(page.getByText('ana.torres@estudioaurora.com', { exact: true })).toBeVisible()
    await expect(page.getByText(/Fragmentos \(\d+\)/)).toBeVisible()
    await expect(page.getByRole('main').getByRole('link', { name: 'Preguntar', exact: true })).toBeVisible()
  })

  test('indexa un archivo de texto nuevo', async ({ page }) => {
    await page.goto('/')

    const content = `POLÍTICA DE VACACIONES
El personal tiene derecho a 15 días hábiles de vacaciones al cumplir un año de servicio.
Las solicitudes deben enviarse a talento@empresa-demo.com con 30 días de anticipación.
El disfrute se aprueba por escrito y no es acumulable por más de dos períodos.
El saldo se consulta en el portal interno cada mes.`

    await page.locator('input[type="file"]').setInputFiles({
      name: 'politica-vacaciones.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(content, 'utf8'),
    })

    await expect(page.getByText('Politica vacaciones', { exact: true })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByText('«Politica vacaciones» quedó listo para consultar.')).toBeVisible()
  })
})
