# NEXO Restaurant POS

POS para restaurante construido con React, TypeScript, Vite y Zustand.

## Desarrollo

```sh
npm ci
npm run dev
```

```sh
npm test
npm run lint
npm run build
```

## Funcionalidad disponible

- Mesas y pedidos para llevar, folios y captura por comensal.
- Productos con modificadores, observaciones, duplicación y cancelación con motivo.
- Solicitud de cuenta desde la orden: completa o por comensal, con navegación a Caja.
- Cocina por estación, envío de productos nuevos y estados de preparación y entrega.
- Cobros en efectivo, tarjeta y mixtos, propinas, cambio y liberación de mesas.
- Ticket de pago con vista previa e impresión desde el cobro o su historial.
- Cortes con efectivo neto, tarjeta, propinas, efectivo contado y diferencia.
- Catálogo editable de productos, categorías y modificadores.
- Administración de usuarios y roles con permisos locales configurables.
- Insumos, proveedores, compras y costo promedio ponderado.
- Recetas y preparaciones intermedias, carga JSON y precios sugeridos de venta.
- Consumo de ingredientes desde Cocina o Caja, mermas y conteos con ajustes auditables.
- Ajustes de áreas: crear, renombrar, ordenar, desactivar y reactivar.
- Editor de plano con mesas que se pueden arrastrar, posición por teclado,
  configuración de forma/tamaño/capacidad y vista operativa desde Mesas.

## Configurar áreas y plano

En **Ajustes → Áreas**, crea o edita las áreas del restaurante. Las flechas
cambian el orden en que aparecen durante el servicio. Desactivar un área
conserva sus mesas y distribución, y la oculta de Mesas. No se permite si
hay mesas ocupadas, reservadas o con órdenes abiertas.

En **Ajustes → Plano de mesas**, selecciona un área activa y pulsa **Agregar
mesa**. Configura número, nombre, capacidad, forma, tamaño y posición y guarda.
Puedes arrastrar las mesas libres para acomodarlas; también moverlas con las
flechas del teclado (Shift para un paso mayor) o escribir X/Y en el formulario.
Las mesas deben quedar dentro del plano sin superponerse. La cuadrícula es
una referencia de distribución; no representa medidas físicas del local.

Los movimientos se guardan al soltar; los cambios del formulario se aplican
con **Guardar mesa**. Solo las mesas libres y sin órdenes abiertas se pueden
reconfigurar o eliminar. El número es único dentro de cada área.

En **Mesas**, el plano guardado se muestra por defecto; **Lista** queda como
vista alternativa. Al seleccionar una mesa del
plano se abre el mismo flujo de servicio y cobro. La actualización conserva las
mesas y saldos ya guardados; vaciar un plano no recrea las mesas de ejemplo.

Las áreas y el plano se guardan en este navegador. La configuración por
sucursal y la sincronización entre terminales dependen del backend pendiente.

## Recorrido de verificación manual

1. Abrir una mesa, agregar productos y observaciones y pulsar **Enviar Cocina**.
2. Entrar a **Cocina**, filtrar una estación y avanzar el producto desde pendiente
   hasta entregado. Agregar otro producto a la orden y enviarlo: el anterior no
   debe reenviarse. Los productos enviados no se editan; se cancelan y se agregan
   nuevamente cuando cambia la preparación. Cocina conserva las cancelaciones
   con motivo en su historial.
3. En la orden, pulsar **Solicitar Cuenta** y elegir completa o por comensal.
   Caja muestra la orden solicitada; **Ver todas las órdenes** quita ese filtro.
   Entregar productos desde Cocina mantiene la mesa en servicio y permite
   agregar otra ronda. La captura se bloquea al solicitar la cuenta. Si el
   cliente pide más antes de pagar, **Agregar más productos**, en la mesa,
   anula la cuenta pendiente y permite seguir capturando sin ir a Caja.
4. Cobrar. Para cuentas por comensal, la mesa se libera al liquidar la última.
   La preparación puede continuar después del pago, por ejemplo para llevar.
5. Ver e imprimir el ticket. También se puede reimprimir en **Historial de pagos**.
6. En **Reportes**, contar el efectivo neto de los cobros sin incluir el fondo de
   caja, preparar y confirmar el corte. Verificar que esos pagos ya no aparezcan
   en el siguiente corte y que el anterior pueda reimprimirse.
7. En **Menú**, editar un precio, disponibilidad, categoría o modificador. Las
   órdenes existentes mantienen los productos e importes ya capturados.
8. Recargar y comprobar que se conserva el estado en ese navegador.

La impresión usa el diálogo del navegador y un documento de hasta 80 mm; debe
validarse con la impresora y el tamaño de papel reales. No se envían comandos
ESC/POS ni se abre el cajón de dinero desde el navegador.

## Persistencia y siguiente etapa

Esta versión guarda información en localStorage del navegador. No comparte
datos entre dispositivos ni tiene autenticación segura. Los perfiles y permisos
se pueden probar desde el selector local de la barra lateral; no representan
un inicio de sesión y no se guardan contraseñas. Las pruebas automatizadas validan
las reglas locales; no sustituyen pruebas con varias terminales o impresoras.

El recorrido administrativo está documentado en
[docs/administracion.md](docs/administracion.md), incluyendo compras, recetas,
vinos por copa, mermas, conteos y límites del modo local.

PostgreSQL será el primer backend, con una API propia y acceso a datos separado
del dominio. Supabase puede utilizarse como proveedor de PostgreSQL e identidad;
MongoDB requerirá su adaptador posterior. La arquitectura y los pasos pendientes
están en [docs/backend.md](docs/backend.md). Los archivos SQL se conservan
localmente y están excluidos de Git; no se distribuyen con el repositorio.

La API, la autenticación, la conexión a PostgreSQL y la sincronización siguen
pendientes de implementación. La migración es una base de trabajo, no una
integración activa con la aplicación.

## Despliegue del frontend

`npm run build` genera `dist`. `vercel.json` permite abrir directamente las rutas
de la aplicación. Desplegar el frontend no crea una base de datos ni un backend.
