import { buildDocument } from './ingest'
import { addDocument } from './store'

export interface SampleDoc {
  title: string
  fileName: string
  text: string
}

export const SAMPLE_DOCS: SampleDoc[] = [
  {
    title: 'Contrato de servicios profesionales',
    fileName: 'contrato-estudio-aurora.txt',
    text: `CONTRATO DE PRESTACIÓN DE SERVICIOS PROFESIONALES

Entre ESTUDIO AURORA, C.A., RIF J-40123456-7, domiciliada en Caracas, representada por Ana Torres, en lo sucesivo EL PRESTADOR, y DELTA LOGÍSTICA, C.A., RIF J-40987654-1, representada por Luis Mendoza, en lo sucesivo EL CLIENTE, se celebra el presente contrato.

PRIMERA. Objeto. EL PRESTADOR se obliga a diseñar, desarrollar e implantar un sistema de gestión documental con búsqueda indexada, control de versiones y operación sin conexión. El alcance incluye análisis de requerimientos, prototipo navegable, desarrollo, pruebas y despliegue.

SEGUNDA. Plazo. El proyecto tendrá una duración de 16 semanas contadas desde el 03/11/2026. La entrega final está prevista para el 15/03/2027. Los retrasos imputables al cliente extienden el plazo en igual medida.

TERCERA. Monto. El precio total es de USD 12.400,00 (doce mil cuatrocientos dólares) más IVA. Se pagará así: 40 % como anticipo a la firma, 40 % contra la entrega de la versión beta y 20 % restante a la aceptación final.

CUARTA. Forma de pago. El cliente dispone de 15 días calendario, contados desde la recepción de la factura, para transferir el monto a la cuenta indicada. Pasado ese plazo se aplica un recargo por mora del 2 % mensual sobre el saldo pendiente.

QUINTA. Entregables. Informe de análisis y diseño, prototipo navegable, código fuente documentado, manual técnico, manual de usuario y una capacitación de 8 horas para el equipo del cliente.

SEXTA. Confidencialidad. Ambas partes se obligan a mantener reserva sobre la información intercambiada durante tres años después de finalizado el contrato.

SÉPTIMA. Propiedad intelectual. Una vez cancelado el monto total, el cliente adquiere la titularidad del software entregado. EL PRESTADOR conserva los derechos sobre componentes genéricos reutilizables y sobre su metodología de trabajo.

OCTAVA. Garantía. Durante 90 días posteriores a la aceptación, EL PRESTADOR corregirá sin costo los defectos reproducibles que se deriven de la implementación.

NOVENA. Resolución. Cualquiera de las partes puede terminar el contrato si la otra incumple y no subsana el incumplimiento en 15 días hábiles tras una notificación escrita.

DÉCIMA. Ley aplicable. El contrato se rige por las leyes de la República Bolivariana de Venezuela y cualquier controversia se someterá a los tribunales de Caracas.

Firmado en Caracas el 03/11/2026. Contacto del prestador: ana.torres@estudioaurora.com, +58 212 555 0134.`,
  },
  {
    title: 'Política de facturación y cobranza',
    fileName: 'politica-facturacion.txt',
    text: `POLÍTICA DE FACTURACIÓN Y COBRANZA — ESTUDIO AURORA, C.A.

Vigente desde el 01/10/2026. Aprobada por la gerencia general.

1. Emisión de facturas. Las facturas se emiten el último día hábil de cada mes. Toda factura debe incluir el RIF del cliente, la razón social, el número de control, el concepto, el monto y la fecha de emisión.

2. Plazo de pago. El cliente dispone de 15 días calendario para pagar desde la fecha de emisión. Los pagos recibidos después de las 4:00 p. m. se registran al día hábil siguiente.

3. Recargo por mora. Sobre el saldo vencido se aplica un recargo del 2 % mensual, calculado desde el día 16 y hasta la cancelación total. El recargo se factura en el siguiente corte.

4. Suspensión del servicio. A los 30 días de mora se suspende el servicio y se notifica por correo certificado. La reactivación requiere el pago total del saldo más los recargos.

5. Notas de crédito. El cliente debe solicitarlas dentro de los 5 días hábiles siguientes a la emisión. Gerencia aprueba o rechaza en un plazo de 3 días hábiles.

6. Retenciones. Cuando el cliente sea agente de retención, debe enviar el comprobante correspondiente en un plazo máximo de 10 días hábiles.

7. Descuentos. Se ofrece 5 % de descuento por pago anual anticipado. El descuento no es acumulable con otras promociones.

8. Facturación electrónica. El XML firmado se envía a facturacion@estudioaurora.com y se conserva por 10 años.

9. Conciliación. Cada trimestre se realiza un cierre con estado de cuenta y confirmación del cliente.

Dudas: cobranzas@estudioaurora.com, +58 212 555 0180.`,
  },
  {
    title: 'Acta de reunión del comité de producto',
    fileName: 'acta-comite-producto.txt',
    text: `ACTA DE REUNIÓN — COMITÉ DE PRODUCTO

Fecha: 18/11/2026, 09:30. Lugar: sala 3 y videollamada.
Asistentes: Ana Torres (presidenta), Luis Mendoza (operaciones), Carla Ríos (producto), José Paredes (tecnología) y Marta Silva (finanzas).

1. Aprobación del acta anterior. Se aprueba sin observaciones.

2. Lanzamiento del módulo de reportes. Se fija el 15/01/2027 como fecha de lanzamiento. La responsable es Carla Ríos, con apoyo de tecnología para la exportación a PDF y Excel.

3. Presupuesto. Se aprueba un presupuesto de USD 8.500,00 para infraestructura y licencias durante el primer trimestre de 2027. Marta Silva verificará la ejecución mensual.

4. Repositorio. Se acuerda migrar el código a un monorepo y congelar los cambios el 20/12/2026 para estabilizar la versión candidata.

5. Riesgo identificado. Existe dependencia de un único proveedor de correo transaccional. José Paredes propone integrar un segundo proveedor antes del 10/12/2026 y documentar el plan de contingencia.

6. Métricas de éxito. Reducir el tiempo de conciliación de 3 horas a 30 minutos y disminuir en 40 % los reclamos por facturación.

7. Próxima reunión. 16/12/2026 a las 09:30, con revisión del avance del módulo de reportes.

Sin otros puntos, se cierra la sesión a las 11:05.`,
  },
  {
    title: 'Manual de operaciones del almacén',
    fileName: 'manual-almacen.txt',
    text: `MANUAL DE OPERACIONES DEL ALMACÉN — DELTA LOGÍSTICA

Versión 4.2, actualizada el 05/11/2026.

1. Recepción. Verificar la orden de compra, contar los bultos, revisar daños visibles y registrar la entrada en el sistema en un máximo de 2 horas.

2. Codificación. Cada referencia usa un código interno de 8 dígitos: 2 de categoría, 4 del proveedor y 2 de secuencia. La etiqueta incluye código de barras y fecha de vencimiento cuando aplique.

3. Almacenaje. Zona seca entre 18 y 24 °C; productos refrigerados entre 2 y 8 °C; productos químicos aislados y con bandeja de contención.

4. Inventario. Conteo cíclico semanal del 25 % de las referencias y conteo total el último viernes de cada mes. Las diferencias se investigan en 5 días hábiles.

5. Mermas. La tolerancia máxima es de 1,5 % mensual sobre las unidades despachadas. Si se supera, se envía un informe a gerencia en 48 horas con causas y plan de acción.

6. Despacho. El pedido debe estar validado, el picking se hace con escáner, se aplica doble verificación y se toma una foto del pallet antes de cerrar.

7. Devoluciones. Se aceptan productos sin abrir dentro de 7 días. Los errores de despacho se corrigen en 48 horas sin costo para el cliente.

8. Seguridad. Los extintores se revisan cada 6 meses y se realiza un simulacro anual. Los montacargas se inspeccionan al inicio de cada turno.

9. Horario. Lunes a viernes de 07:00 a 17:00 y sábados de 07:00 a 12:00.

Contacto: operaciones@deltalogistica.com, +58 212 555 0246.`,
  },
]

export const SAMPLE_QUESTIONS = [
  '¿Cuál es el plazo de pago de las facturas?',
  '¿Qué recargo se aplica por mora?',
  '¿Cuándo se lanza el módulo de reportes?',
  '¿Cuál es la tolerancia máxima de mermas?',
]

export async function seedSamples(
  onProgress?: (done: number, total: number, title: string) => void,
): Promise<number> {
  let done = 0
  for (const sample of SAMPLE_DOCS) {
    const result = await buildDocument({
      title: sample.title,
      fileName: sample.fileName,
      mime: 'text/plain',
      size: new Blob([sample.text]).size,
      pages: 1,
      text: sample.text,
    })
    addDocument(result.document, result.chunks)
    done += 1
    onProgress?.(done, SAMPLE_DOCS.length, sample.title)
  }
  return done
}

export function isDemoMode(): boolean {
  return import.meta.env.VITE_DEMO === '1'
}
