# Backend y operación compartida

Decisión: PostgreSQL será el primer motor. El proveedor puede ser Supabase u
otro servicio de PostgreSQL administrado. MongoDB queda como una implementación
futura, sujeta a un adaptador propio y pruebas de consistencia equivalentes.

## Estado real

El frontend funciona con Zustand y almacenamiento local. No existe todavía
una API, autenticación real ni sincronización entre dispositivos. La migración
SQL es la base inicial para implementar ese servicio; no se aplica desde React
ni desde Vercel y no se ha probado contra una instancia PostgreSQL en esta sesión.

La administración de usuarios/roles, insumos, proveedores, compras, recetas,
costos, mermas y conteos ya tiene flujos locales descritos en
[administracion.md](administracion.md). El esquema SQL inicial es anterior a
estos flujos: debe ampliarse antes de conectar el backend. La selección de
perfiles local no representa autenticación ni una barrera de seguridad.

## Arquitectura prevista

React → API del POS → casos de uso → repositorios → PostgreSQL.

La selección del motor se hace en el servidor, por despliegue del cliente. No
se pasan consultas, credenciales ni nombres de proveedores a las pantallas.
Un adaptador futuro para MongoDB implementará los mismos casos de uso, usando
transacciones y control de concurrencia. Cambiar de motor requerirá migrar los
datos; cambiar el proveedor de PostgreSQL no requiere cambiar el dominio.

Supabase puede aportar PostgreSQL y verificación de identidad. La API propia
sigue siendo responsable de los permisos y de las transacciones de cobro.
No exponer el esquema operativo mediante la Data API sin políticas RLS y
permisos explícitos. No colocar DATABASE_URL ni claves privadas en VITE_*.

## Base de datos inicial

El esquema inicial local incluye sucursales, usuarios y roles,
catálogo, mesas, consecutivos, órdenes y productos con snapshots, cuentas,
pagos, cortes y auditoría. Los identificadores locales de catálogo/órdenes se
conservan como texto para permitir una importación explícita posterior.
Los archivos SQL están excluidos de Git y deben gestionarse fuera del repositorio.

Los importes se guardan en centavos enteros; fechas en timestamptz. Las claves
compuestas impiden asociar entidades operativas de distintas sucursales.
La cuenta solo admite un pago completo en esta primera versión. Los cortes
asignan cada pago a un único corte. Los índices únicos protegen folios,
ocupación de mesa, asignaciones de comensales y pagos duplicados.

La API debe recalcular importes a partir de los productos vigentes, verificar
la pertenencia del usuario a la sucursal y aplicar las reglas del flujo.
Las restricciones SQL son una protección adicional; no implementan por sí
solas todos los permisos ni todas las transiciones de estado.

## Contrato de la API por implementar

Todas las rutas operativas llevan `/api/sucursales/:sucursalId`. La sucursal
debe validarse contra la identidad autenticada; no confiar solo en el URL.

| Operación | Ruta relativa | Roles |
| --- | --- | --- |
| Consultar sesión y sucursales | `GET /api/sesion` (fuera del prefijo) | Autenticado |
| Consultar/editar catálogo | `GET /catalogo`, `PUT /productos/:id`, `PUT /categorias/:id`, `PUT /modificadores/:id` | Lectura: personal; edición: administrador |
| Consultar mesas | `GET /mesas` | Personal de sucursal |
| Abrir orden | `POST /ordenes` | Mesero, cajero, administrador |
| Agregar/editar/cancelar producto | `POST /ordenes/:id/productos`, `PATCH /ordenes/:id/productos/:productoId`, `POST /ordenes/:id/productos/:productoId/cancelacion` | Mesero, cajero, administrador |
| Enviar pendientes | `POST /ordenes/:id/envios-cocina` | Mesero, cajero, administrador |
| Consultar/avanzar cocina | `GET /cocina`, `POST /ordenes/:id/productos/:productoId/estado-cocina` | Cocina y administrador; mesero puede entregar |
| Generar cuenta | `POST /ordenes/:id/cuentas` | Mesero, cajero, administrador |
| Registrar pago | `POST /cuentas/:id/pagos` | Cajero, administrador |
| Cerrar corte | `POST /cortes` | Cajero, administrador |

Las mutaciones llevarán versión esperada para detectar ediciones concurrentes.
Los pagos y las operaciones reintentables llevarán Idempotency-Key: UUID. Una
misma clave con un payload distinto debe rechazarse. Responder 409 para un
conflicto de versión/estado, 422 para datos inválidos y 403 para falta de permiso.

## Transacciones indispensables

1. Abrir orden: bloquear mesa y consecutivo, verificar disponibilidad, incrementar
   folio, crear orden/comensales y ocupar mesa en una sola transacción.
2. Generar cuenta: bloquear orden, recalcular consumo y verificar asignaciones.
3. Cobrar: bloquear orden y cuenta, resolver idempotencia, validar saldo y medios,
   registrar pago, cerrar cuenta y, si era la última, cerrar orden y liberar mesa.
4. Cerrar corte: serializar cierres por sucursal y asignar pagos sin corte en una
   transacción; calcular el resumen desde esos pagos y conservar el efectivo contado.
5. Cambiar cocina: validar transición y versión; una orden pagada puede seguir
   preparándose. Una cancelación debe propagarse con su motivo.

Auditar las mutaciones en la misma transacción. Publicar eventos para otras
terminales después de confirmar, preferentemente con outbox transaccional.
Una notificación de tiempo real no reemplaza una lectura autoritativa de la API.

## Antes de operar con varias terminales

- Implementar API y adaptador PostgreSQL con pool de conexiones y consultas parametrizadas.
- Integrar autenticación y verificar cada rol/sucursal en servidor.
- Sustituir las escrituras locales por comandos a la API, manejando conflictos.
- Probar con PostgreSQL real cobros simultáneos, reintentos, cortes concurrentes
  y aislamiento entre sucursales. Los tests locales actuales no prueban esto.
- Configurar respaldos, recuperación a un momento específico según proveedor,
  monitoreo y restauraciones de prueba.
- Definir funcionamiento sin internet: el modo local actual no es una cola
  offline sincronizable y no debe mezclarse automáticamente con datos remotos.
- Verificar impresoras físicas y operación táctil con el hardware del restaurante.

No se han creado recursos externos ni contratado planes de infraestructura.
