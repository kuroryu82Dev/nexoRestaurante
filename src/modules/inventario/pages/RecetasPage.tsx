import { useState } from 'react';
import { Link } from 'react-router-dom';
import { costearReceta, useInventarioStore } from '../store/inventario.store';
import { useAdminStore } from '../../administracion/store/admin.store';
import { useCatalogoStore } from '../../catalogo/store/catalogo.store';
import { RecetaForm } from '../components/RecetaForm';
import { VerRecetaModal } from '../components/VerRecetaModal';
import type { Receta } from '../types/inventario.types';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';
import { Avisos } from '../../administracion/components/Avisos';
import { Numero } from '../../administracion/components/Numero';
import { boton, campo, moneda, secundario } from '../../administracion/utils/presentacion';

function descargar(nombre: string, datos: unknown) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
    const enlace = document.createElement('a'); enlace.href = url; enlace.download = nombre; enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function RecetasPage() {
    const inventario = useInventarioStore();
    const { recetas, insumos, guardarReceta, importarRecetas, producir } = inventario;
    const catalogo = useCatalogoStore();
    const admin = useAdminStore();
    const [receta, setReceta] = useState<Receta | null>(null);
    const [recetaVistaId, setRecetaVistaId] = useState<string | null>(null);
    const [importadas, setImportadas] = useState<Receta[] | null>(null);
    const [produccion, setProduccion] = useState({ recetaId: '', cantidad: 1 });
    const accion = useAccionAdmin();
    const usuario = admin.usuarios.find((u) => u.id === admin.usuarioActivoId);
    const puedeMenu = admin.roles.find((r) => r.id === usuario?.rolId)?.permisos.includes('MENU');
    const nueva = () => setReceta({ id: crypto.randomUUID(), nombre: '', destino: 'PRODUCTO', destinoId: '', rendimiento: 1, unidadRendimiento: 'PZA', ingredientes: [], instrucciones: '', costoObjetivoPorcentaje: admin.configuracion.costoObjetivoPorcentaje, activa: true, version: 1 });
    return <section className="space-y-5 p-4 md:p-6"><Link to="/administracion" className="text-blue-700">← Administración</Link><h1 className="text-3xl font-bold">Recetas y costos</h1>
        <p className="text-slate-500">Costo de ingredientes y empaques con promedio de compra y rendimientos. Los insumos sin movimientos usan su costo de referencia. Los precios sugeridos no incorporan automáticamente impuestos, mano de obra ni gastos fijos.</p>
        <Avisos {...accion} />
        <div className="flex flex-wrap items-center gap-3"><button className={boton} onClick={nueva}>Nueva receta</button>
            <button className={secundario} onClick={() => descargar('recetas-nexo.json', recetas)}>Exportar recetas JSON</button>
            <button className={secundario} onClick={() => descargar('referencias-recetas-nexo.json', {
                insumos: insumos.map((i) => ({ id: i.id, nombre: i.nombre, unidadBase: i.unidadBase })),
                productos: catalogo.productos.map((p) => ({ id: p.id, nombre: p.nombre })),
                modificadores: catalogo.modificadores.map((m) => ({ id: m.id, nombre: m.nombre })),
            })}>Descargar IDs de catálogo</button>
            <button className={secundario} onClick={() => descargar('formato-receta-nexo.json', [{ id: crypto.randomUUID(), nombre: 'Receta de ejemplo', destino: 'PRODUCTO', destinoId: catalogo.productos[0]?.id ?? 'ID_PRODUCTO', rendimiento: 1, unidadRendimiento: 'PZA', ingredientes: [{ tipo: 'INSUMO', referenciaId: insumos[0]?.id ?? 'ID_INSUMO', cantidad: 100, unidad: insumos[0]?.unidadBase ?? 'G' }], instrucciones: '', costoObjetivoPorcentaje: 30, activa: true, version: 1 }])}>Descargar formato</button>
            <label className="min-h-11 cursor-pointer rounded-xl border border-blue-300 bg-white px-4 py-2 font-semibold text-blue-800">Subir recetas JSON<input type="file" accept=".json,application/json" className="mt-2 block max-w-xs text-sm" onChange={async (e) => {
                const archivo = e.target.files?.[0]; if (!archivo) return;
                setImportadas(null); accion.setError('');
                try { if (archivo.size > 1024 * 1024) throw new Error('El archivo debe pesar hasta 1 MB.'); const datos: unknown = JSON.parse(await archivo.text()); if (!Array.isArray(datos) || !datos.length || datos.length > 200) throw new Error('El archivo debe ser una lista de 1 a 200 recetas.'); setImportadas(datos as Receta[]); }
                catch (error) { accion.setError(error instanceof Error ? error.message : 'No se pudo leer el archivo.'); }
                e.target.value = '';
            }} /></label>
        </div>
        {importadas && <div className="space-y-3 rounded-xl bg-amber-50 p-4"><p>Se revisarán {importadas.length} recetas. Los IDs existentes se actualizarán; los demás se crearán. Si alguna no es válida, no se importará ninguna.</p><p className="text-sm">Usa IDs del catálogo exportado y de los insumos registrados. La importación JSON carga ingredientes y cantidades; no interpreta fotografías ni documentos PDF.</p><button className={boton} onClick={() => accion.ejecutar(() => { importarRecetas(importadas); setImportadas(null); }, 'Recetas importadas.')}>Validar e importar</button><button className={`${secundario} ml-3`} onClick={() => setImportadas(null)}>Cancelar importación</button></div>}
        {receta && <RecetaForm key={receta.id} inicial={receta} onGuardar={(datos) => accion.ejecutar(() => { guardarReceta(datos); setReceta(null); })} onCancelar={() => setReceta(null)} />}
        {!recetas.length && <p className="rounded-xl bg-white p-6">Registra insumos y crea tu primera receta para calcular su costo.</p>}
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{recetas.map((r) => {
            let calculo = null; let aviso = '';
            try { if (r.activa) calculo = costearReceta(r); } catch (e) { aviso = e instanceof Error ? e.message : 'No se pudo costear.'; }
            const producto = r.destino === 'PRODUCTO' ? catalogo.productos.find((p) => p.id === r.destinoId) : null;
            return <article key={r.id} className="space-y-3 rounded-2xl bg-white p-5 shadow-sm"><h2 className="text-xl font-bold">{r.nombre}</h2><p className="text-sm text-slate-500">{r.destino} · Versión {r.version} · {r.activa ? 'Activa' : 'Inactiva'}</p><p>Rinde {r.rendimiento} {r.unidadRendimiento}</p>
                {calculo && <><p>Costo de receta: <strong>{moneda(calculo.costoLote)}</strong></p>{r.destino !== 'PREPARACION' && <><p>Costo por porción: {moneda(calculo.costoUnidad)}</p><p className="font-semibold text-green-800">Precio sugerido: {moneda(calculo.precioSugerido)}</p><p className="text-sm">Costo objetivo: {r.costoObjetivoPorcentaje}%</p></>}
                    {producto && <p>Precio actual: {moneda(producto.precio)} · Costo: {producto.precio > 0 ? `${(calculo.costoUnidad / producto.precio * 100).toFixed(1)}%` : 'Sin precio'}</p>}
                    {producto && puedeMenu && <button className={boton} onClick={() => accion.ejecutar(() => catalogo.guardarProducto({ ...producto, precio: calculo!.precioSugerido }), 'Precio sugerido aplicado al menú. Los consumos existentes conservan su precio.')}>Aplicar precio al menú</button>}
                </>}
                {aviso && <p className="text-sm text-amber-800">{aviso}</p>}
                <div className="flex flex-wrap gap-3"><button type="button" className={boton} onClick={() => setRecetaVistaId(r.id)}>Ver receta</button><button type="button" className={secundario} onClick={() => setReceta(structuredClone(r))}>Editar receta</button></div><p className="break-all text-xs text-slate-400">ID: {r.id}</p>
            </article>;
        })}</div>
        {recetaVistaId && <VerRecetaModal recetaId={recetaVistaId} onCerrar={() => setRecetaVistaId(null)} />}
        <details className="rounded-2xl bg-white p-5"><summary className="cursor-pointer font-bold">Registrar producción fuera de comandas</summary><p className="my-3 text-sm text-slate-500">Descuenta ingredientes de platillos producidos fuera del servicio. Las comandas con receta descuentan automáticamente al marcar Preparar; no las registres nuevamente aquí. Las preparaciones intermedias se desglosan al producir el platillo y no generan existencias independientes.</p>
            <form className="grid max-w-2xl items-end gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { producir(produccion.recetaId, produccion.cantidad, `manual-${crypto.randomUUID()}`); setProduccion({ ...produccion, cantidad: 1 }); }, 'Producción registrada. Ingredientes descontados.'); }}>
                <label>Receta<select required className={campo} value={produccion.recetaId} onChange={(e) => setProduccion({ ...produccion, recetaId: e.target.value })}><option value="">Selecciona receta</option>{recetas.filter((r) => r.activa && r.destino !== 'PREPARACION').map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</select></label>
                <Numero label="Porciones producidas" min={0.001} value={produccion.cantidad} onChange={(n) => setProduccion({ ...produccion, cantidad: n })} /><button className={boton}>Registrar producción</button>
            </form>
        </details>
        <details className="rounded-2xl bg-white p-5"><summary className="cursor-pointer font-bold">IDs de insumos para importar recetas</summary>{insumos.map((i) => <p key={i.id} className="mt-2 break-all text-sm">{i.nombre}: {i.id} ({i.unidadBase})</p>)}</details>
    </section>;
}
