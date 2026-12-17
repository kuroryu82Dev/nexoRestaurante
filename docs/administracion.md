# Administración local de NEXO

Esta etapa permite revisar los flujos administrativos antes de construir el
backend. Los datos corresponden a la sucursal actual de este navegador. Cambiar
su nombre no crea otra base ni separa existencias. La operación compartida y la
separación real por sucursales se implementarán en el backend.

## Datos de muestra

En la pantalla principal de Administración, **Cargar datos de muestra** agrega
5 usuarios (incluido uno inactivo), 11 insumos, 3 proveedores, 3 compras,
4 productos de menú y 6 recetas. Incluye salsa como preparación intermedia,
hamburguesa con empaque, papas, vino por copa/botella y extra de queso.

También registra producciones, una elaboración perdida, mermas y ajustes de
conteo para explorar todas las pestañas del inventario. El vino tiene botellas
de 750 ml y copas de 150 ml; el conteo de muestra deja 7,500 ml. Hay existencias
bajas de lechuga y servilletas para revisar las alertas.

La carga es opcional y requiere un perfil con permisos administrativos completos.
Los ejemplos llevan “muestra” en sus nombres y se vinculan a productos de muestra,
no al menú previo. No cambia configuración ni registros existentes. Solo se carga
una vez por navegador: volver a entrar o recargar no duplica información ni
reemplaza ejemplos que hayas editado. Si hay un conflicto de datos, se cancela
la carga y se conservan los registros anteriores.

## Usuarios y roles

En Administración → Usuarios y roles se pueden crear/editar usuarios y roles,
asignar permisos y desactivar personal sin borrar su historial. Hay perfiles
iniciales de administrador, cajero, mesero, cocina y almacén. Los roles nuevos
permiten seleccionar permisos específicos. Compras y recetas requieren ver
costos; compras, mermas y ajustes requieren consultar inventario.

El selector Perfil local de prueba permite revisar la navegación de cada usuario.
No verifica identidad: no hay contraseñas, recuperación de acceso ni sesiones
seguras. No usarlo como control de acceso de una instalación productiva. El
backend deberá validar permisos en cada petición y proporcionar autenticación.

Los movimientos, compras, producciones y pagos conservan el identificador y
nombre del usuario local responsable. Se conserva al menos un administrador
activo y el perfil actual no puede quitarse su acceso administrativo.

## Datos del restaurante

Administración → Restaurante permite configurar nombre, sucursal actual,
teléfono, dirección y porcentaje de costo objetivo inicial para nuevas recetas.
Los datos comerciales se muestran en los tickets. Las recetas existentes
conservan su objetivo; cambiar el predeterminado no cambia sus precios.

## Insumos y compras

La pestaña Insumos usa una tabla operativa con búsqueda por nombre, código/SKU
o categoría (sin distinguir acentos), filtros de categoría, existencias y
actividad. Por defecto muestra activos; se pueden consultar también inactivos.
Los estados distinguen normal, existencia baja y agotado. Los encabezados permiten
ordenar por nombre, categoría y existencia; esta última agrupa primero por unidad
base para no mezclar magnitudes incompatibles. La paginación admite 25, 50 o 100
insumos y vuelve a la primera página al cambiar filtros u orden.

La tabla muestra gramos convertidos a kg y mililitros a L; la ficha conserva
también las cantidades en la unidad base. El costo promedio es una columna
opcional y solo se habilita con permiso Consultar costos. El resumen general
muestra cantidades de activos, bajos y agotados; su valor total no se limita al
filtro de búsqueda.

Pulsar el nombre o Ver detalle abre una ficha lateral con presentación,
rendimiento, equivalencias de botellas/copas y últimos cinco movimientos.
Desde ahí se puede editar (con permiso), registrar compra o merma, iniciar
conteo y abrir el historial completo filtrado. Los accesos de cada fila llevan
el insumo preseleccionado a la operación correspondiente. El formulario de
conteo sigue siendo independiente de la consulta del inventario.

El código/SKU es opcional, único y se guarda en mayúsculas. Acepta hasta 40
letras sin acentos, números, puntos y guiones; no necesita asignarse a insumos
que ya existían. La ficha se cierra con el botón, Escape o pulsando fuera.

En esta etapa la búsqueda y paginación se realizan en el navegador. El backend
deberá proporcionar consultas filtradas y paginadas para grandes inventarios.

1. Crear insumos en Administración → Inventario → Insumos.
2. Definir categoría, presentación, contenido, unidad, costo de referencia,
   rendimiento aprovechable y existencia mínima.
3. Crear proveedores y registrar entradas en Compras y proveedores.
4. Capturar cantidad de presentaciones e importe total de cada renglón.

La existencia se mide en gramos, mililitros o piezas. Una bolsa de 5 kg agrega
5,000 g por presentación. Una caja de 100 empaques agrega 100 piezas. No se
convierte masa a volumen sin una equivalencia específica.

Las compras recalculan el costo promedio ponderado del stock disponible.
El costo de referencia se utiliza hasta el primer movimiento; cambiarlo después
no revalúa inventario ni movimientos históricos. Una factura repetida para el
mismo proveedor se rechaza. Los movimientos no se editan ni borran: una
corrección física se registra como ajuste con motivo.

Esta etapa tiene un solo almacén lógico. No gestiona lotes, caducidades,
traspasos, cuentas por pagar ni contabilización fiscal de compras.

## Recetas y costos

Administración → Recetas y costos permite capturar recetas o subir un archivo
JSON estructurado. Exportar recetas JSON y Descargar formato proporcionan el
formato. Descargar IDs de catálogo proporciona las referencias de productos,
modificadores e insumos de esta instalación.
Se valida la lista completa antes de importarla; no se importan renglones de un
archivo inválido. Una importación actualiza recetas que tengan el mismo ID.
Se pueden cargar hasta 200 recetas y archivos de hasta 1 MB. No se interpretan
fotografías, PDFs ni hojas Excel en esta etapa.

Cada receta define su rendimiento completo y los ingredientes de ese lote.
El botón **Ver receta** de cada tarjeta abre una consulta con ingredientes,
cantidades y preparación. Puedes cerrarla con Cerrar, Escape o pulsando fuera
del popup. Si el producto vinculado tiene imagen, se muestra encima de los
ingredientes. La imagen se configura en Menú → Editar producto → Imagen del
producto (URL opcional), con una URL http/https o una ruta local que comience
con /. Si no hay imagen o no carga, el texto de la receta sigue disponible.

Las recetas de productos y modificadores rinden porciones/piezas. Una receta
intermedia puede rendir gramos, kilos, ml, litros o piezas y formar parte de
otra receta. Las referencias circulares se rechazan.

Las cantidades de los ingredientes son aprovechables. Si se necesitan 180 g
netos de carne con rendimiento de 80%, se consumen y costean 225 g brutos.
Los 45 g esperados de limpieza están incluidos en ese consumo: no se registran
otra vez como merma adicional. Una receta de salsa que rinde 2 L y aporta 50 ml
a un platillo consume 1/40 de sus ingredientes.

Las preparaciones intermedias se desglosan al producir el platillo. No existe
stock independiente de salsa ya preparada ni un proceso de transformación a
otro insumo: producir manualmente una preparación intermedia no está habilitado
para evitar descontarla dos veces después.

Precio sugerido = costo de ingredientes por porción / (costo objetivo / 100).
Ejemplo: $60 de ingredientes y 30% objetivo sugieren $200. El porcentaje es
costo sobre venta, no un recargo del 30% ni margen bruto del 30%. El cálculo
incluye ingredientes/empaques capturados; no agrega automáticamente mano de obra,
gastos fijos ni impuestos. Aplicar precio al menú es una acción explícita y
requiere permiso de menú. Los consumos anteriores mantienen su precio.

## Consumo teórico y mermas

- Una comanda con receta activa descuenta ingredientes al marcar Preparar.
- Si se cobra antes de preparar, o el producto no pasa por Cocina, se descuenta
  al cobrar. Una referencia por producto de la orden evita volver a descontarlo.
- Las recetas de modificadores agregan su consumo según la cantidad elegida.
- Un producto sin receta activa no descuenta inventario. Vincular recetas a todos
  los productos/extras controlados es necesario para un teórico completo.
- La existencia insuficiente impide registrar el consumo, avanzar a preparación
  o confirmar ese pago. Se debe revisar el conteo o registrar la compra faltante.
- Cancelar un producto ya elaborado registra su costo como pérdida. Los insumos
  ya salieron: no se descuentan otra vez. Cancelar antes de consumir no crea pérdida.
- Mermas registra pérdidas adicionales de insumos, como caducidad o derrames,
  y descuenta su cantidad. El motivo es obligatorio.

Registrar producción fuera de comandas descuenta porciones elaboradas fuera
del servicio. No utilizarlo de nuevo para una venta que ya pasó por Cocina/Caja.
El historial conserva cantidades, costos, recetas y versiones utilizadas.

## Vino por copa

Registrar un insumo con base ML, presentación Botella de 750 ML y copa de 150 ml
muestra cinco copas teóricas por botella. Una receta de Copa consume 150 ml;
una receta de Botella completa consume 750 ml del mismo insumo. Configurar la
medida de copa en el insumo es informativo; las recetas determinan el consumo.

La existencia se muestra como ml, botellas equivalentes y copas completas. Una
botella abierta no se descuenta adicionalmente: el líquido sale al servir las
copas. Los derrames, cortesías fuera de recetas y degustaciones deben registrarse
con un movimiento identificable, no ignorarse en el conteo.

## Conteo físico y ajustes

1. Seleccionar insumo e iniciar nuevo conteo: se toma la existencia teórica y la
   referencia del último movimiento.
2. Capturar el físico en la unidad base. En líquidos se pueden capturar
   presentaciones cerradas más los ml totales de las abiertas.
3. Escribir el motivo y revisar el teórico, físico y diferencia.
4. Aplicar ajuste. Se registra la diferencia, no se borra el historial.

Si hubo un movimiento posterior al inicio del conteo, el ajuste se rechaza y hay
que iniciar uno nuevo. El historial muestra teórico previo, saldo físico nuevo,
diferencia, costo, motivo, fecha y responsable. Un conteo sin diferencia también
deja evidencia. Los ajustes positivos utilizan el costo promedio vigente o el
costo de referencia si no había movimientos.

## Alcance de la validación

Hay pruebas automatizadas de permisos locales, conversiones, costos, compras,
importación, recetas anidadas, idempotencia, mermas y conteos. Se verifica también
el recorrido administrativo en navegador con un perfil aislado de pruebas.

LocalStorage no aporta transacciones entre stores, autenticación ni coordinación
entre dispositivos/pestañas. El backend deberá confirmar inventario, cocina y
cobro en transacciones, además de validar permisos y sucursal. El esquema SQL
inicial es anterior a este módulo y tendrá que ampliarse antes de conectarlo.
Los archivos SQL continúan fuera de Git.
