import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdminStore } from '../../administracion/store/admin.store';
import { useInventarioStore } from '../store/inventario.store';
import { InsumosPanel } from '../components/InsumosPanel';
import { ComprasPanel } from '../components/ComprasPanel';
import { ConteosPanel } from '../components/ConteosPanel';
import { Avisos } from '../../administracion/components/Avisos';
import { Numero } from '../../administracion/components/Numero';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';
import { boton, campo, moneda, numero } from '../../administracion/utils/presentacion';
import type { OperacionInsumo, Unidad } from '../types/inventario.types';

export function InventarioPage() {
    const admin = useAdminStore();
    const usuario = admin.usuarios.find((u) => u.id === admin.usuarioActivoId && u.activo);
    const permisos = admin.roles.find((r) => r.id === usuario?.rolId)?.permisos ?? [];
    const { insumos, movimientos, perdidas, consumos, registrarMerma } = useInventarioStore();
    const tabs = ['Insumos', ...(permisos.includes('COMPRAS') ? ['Compras y proveedores'] : []), ...(permisos.includes('MERMA') ? ['Mermas'] : []), ...(permisos.includes('AJUSTAR_INVENTARIO') ? ['Conteos'] : []), 'Historial'];
    const [tab, setTab] = useState('Insumos');
    const actual = tabs.includes(tab) ? tab : 'Insumos';
    const [merma, setMerma] = useState({ insumoId: '', cantidad: 0, unidad: 'G' as Unidad, motivo: '' });
    const [filtro, setFiltro] = useState('');
    const [insumoOperacionId, setInsumoOperacionId] = useState('');
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(10);
    const movimientosFiltrados = useMemo(() => movimientos.filter((m) => !filtro || m.insumoId === filtro).reverse(), [movimientos, filtro]);
    const totalPaginas = Math.max(1, Math.ceil(movimientosFiltrados.length / porPagina));
    const paginaActual = Math.min(pagina, totalPaginas);
    const inicio = (paginaActual - 1) * porPagina;
    const movimientosPagina = movimientosFiltrados.slice(inicio, inicio + porPagina);
    const accion = useAccionAdmin();
    const verCostos = permisos.includes('VER_COSTOS');
    const operaciones: OperacionInsumo[] = ['HISTORIAL'];
    if (permisos.includes('COMPRAS')) operaciones.push('COMPRA');
    if (permisos.includes('MERMA')) operaciones.push('MERMA');
    if (permisos.includes('AJUSTAR_INVENTARIO')) operaciones.push('CONTEO');
    const operarInsumo = (operacion: OperacionInsumo, id: string) => {
        if (!operaciones.includes(operacion)) return;
        setInsumoOperacionId(id);
        if (operacion === 'COMPRA') setTab('Compras y proveedores');
        if (operacion === 'CONTEO') setTab('Conteos');
        if (operacion === 'MERMA') {
            setMerma({ insumoId: id, cantidad: 0, unidad: insumos.find((i) => i.id === id)?.unidadBase ?? 'G', motivo: '' });
            setTab('Mermas');
        }
        if (operacion === 'HISTORIAL') { setFiltro(id); setPagina(1); setTab('Historial'); }
    };
    return <section className="space-y-5 p-4 md:p-6"><Link to="/administracion" className="text-blue-700">← Administración</Link><h1 className="text-3xl font-bold">Inventario</h1><p className="text-slate-500">Insumos, existencias teóricas y movimientos de la sucursal actual.</p>
        <div className="flex flex-wrap gap-2">{tabs.map((t) => <button key={t} type="button" aria-pressed={actual === t} onClick={() => { setTab(t); setInsumoOperacionId(''); }} className={`min-h-11 rounded-xl px-4 py-2 font-semibold ${actual === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-700'}`}>{t}</button>)}</div>
        {actual === 'Insumos' && <InsumosPanel puedeEditar={permisos.includes('CONFIGURACION') && verCostos} verCostos={verCostos} operaciones={operaciones} onOperacion={operarInsumo} />}
        {actual === 'Compras y proveedores' && <ComprasPanel insumoInicialId={insumoOperacionId} />}
        {actual === 'Conteos' && <ConteosPanel insumoInicialId={insumoOperacionId} />}
        {actual === 'Mermas' && <div className="space-y-4"><Avisos {...accion} /><h2 className="text-xl font-bold">Registrar merma de insumos</h2><p className="text-sm text-slate-500">Caducidad, derrames o pérdidas adicionales. No vuelvas a capturar la limpieza ya contemplada en el rendimiento de la receta.</p>
            <form className="max-w-2xl space-y-4 rounded-2xl bg-white p-5" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { registrarMerma(merma); setMerma({ ...merma, cantidad: 0, motivo: '' }); }, 'Merma registrada y descontada del inventario.'); }}>
                <label className="block">Insumo<select required className={campo} value={merma.insumoId} onChange={(e) => setMerma({ ...merma, insumoId: e.target.value, unidad: insumos.find((i) => i.id === e.target.value)?.unidadBase ?? 'G' })}><option value="">Selecciona insumo</option>{insumos.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}</select></label>
                <Numero label={`Cantidad perdida (${merma.unidad})`} min={0.001} value={merma.cantidad} onChange={(n) => setMerma({ ...merma, cantidad: n })} />
                <label className="block">Motivo<textarea required maxLength={500} className={campo} value={merma.motivo} onChange={(e) => setMerma({ ...merma, motivo: e.target.value })} /></label><button className={boton}>Registrar merma</button>
            </form>
            <h3 className="text-xl font-bold">Elaboraciones canceladas después de preparar</h3><p className="text-sm text-slate-500">Los ingredientes ya fueron descontados al preparar. Aquí se registra la pérdida, sin descontarlos nuevamente.</p>
            {!perdidas.length && <p>No hay elaboraciones perdidas registradas.</p>}{perdidas.slice().reverse().map((p) => <article key={p.id} className="rounded-xl bg-white p-4"><p>{new Date(p.fecha).toLocaleString('es-MX')} · {p.usuarioNombre}</p><p className="font-semibold">{p.motivo}</p>{verCostos && <p>Costo perdido: {moneda(p.costo)}</p>}</article>)}
        </div>}
        {actual === 'Historial' && <div className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-4">
            <label className="block w-full max-w-md">Filtrar por insumo<select className={campo} value={filtro} onChange={(e) => { setFiltro(e.target.value); setPagina(1); }}><option value="">Todos</option>{insumos.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}</select></label>
            <label className="block">Movimientos por página<select className={campo} value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }}>{[10, 25, 50].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            </div>
            <div className="overflow-x-auto rounded-2xl bg-white p-4"><table className="w-full min-w-[800px] text-left text-sm"><thead><tr className="border-b"><th className="p-3">Fecha / responsable</th><th className="p-3">Insumo / tipo</th><th className="p-3">Cantidad</th><th className="p-3">Saldo</th>{verCostos && <th className="p-3">Costo</th>}<th className="p-3">Motivo</th></tr></thead><tbody>
                {movimientosPagina.map((m) => { const insumo = insumos.find((i) => i.id === m.insumoId); return <tr key={m.id} className="border-b align-top"><td className="p-3">{new Date(m.fecha).toLocaleString('es-MX')}<br />{m.usuarioNombre}</td><td className="p-3 font-semibold">{insumo?.nombre}<br />{m.tipo}</td><td className="p-3">{m.cantidad > 0 ? '+' : ''}{numero(m.cantidad)} {insumo?.unidadBase}</td><td className="p-3">{numero(m.saldoPosterior)} {insumo?.unidadBase}{m.tipo === 'AJUSTE' && <p className="text-xs text-slate-500">Teórico previo: {numero(m.saldoPosterior - m.cantidad)}</p>}</td>{verCostos && <td className="p-3">{moneda(m.costoMovimiento)}</td>}<td className="max-w-xs break-words p-3">{m.motivo}</td></tr>; })}
                {!movimientosPagina.length && <tr><td colSpan={verCostos ? 6 : 5} className="p-6 text-center text-slate-500">{filtro ? 'No hay movimientos para este insumo.' : 'No hay movimientos registrados.'}</td></tr>}
            </tbody></table></div>
            <nav aria-label="Paginación del historial de inventario" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4">
                <p role="status" className="text-sm text-slate-600">Mostrando {movimientosFiltrados.length ? inicio + 1 : 0}–{Math.min(inicio + porPagina, movimientosFiltrados.length)} de {movimientosFiltrados.length} movimientos</p>
                <div className="flex flex-wrap items-center gap-2">
                    <button type="button" disabled={paginaActual === 1} onClick={() => setPagina(1)} className={`${boton} disabled:cursor-not-allowed`}>Primera</button>
                    <button type="button" disabled={paginaActual === 1} onClick={() => setPagina(paginaActual - 1)} className={`${boton} disabled:cursor-not-allowed`}>Anterior</button>
                    <span className="px-2 text-sm">Página {paginaActual} de {totalPaginas}</span>
                    <button type="button" disabled={paginaActual === totalPaginas} onClick={() => setPagina(paginaActual + 1)} className={`${boton} disabled:cursor-not-allowed`}>Siguiente</button>
                    <button type="button" disabled={paginaActual === totalPaginas} onClick={() => setPagina(totalPaginas)} className={`${boton} disabled:cursor-not-allowed`}>Última</button>
                </div>
            </nav>
            <details className="rounded-2xl bg-white p-5"><summary className="cursor-pointer font-bold">Producciones y recetas utilizadas ({consumos.length})</summary>
                {consumos.slice().reverse().map((c) => <article key={c.id} className="mt-3 space-y-2 border-t pt-3"><p className="font-semibold">{c.descripcion}</p><p className="text-sm">{new Date(c.fecha).toLocaleString('es-MX')} · {c.usuarioNombre}{verCostos ? ` · ${moneda(c.costo)}` : ''}</p>
                    {c.recetas.map((r) => <p key={r.id} className="text-sm">{r.nombre} · Versión {r.version} · {numero(r.cantidad)} porciones</p>)}
                    {c.detalle.map((d) => <p key={d.insumoId} className="text-sm text-slate-500">{d.nombre}: {numero(d.cantidad)} {insumos.find((i) => i.id === d.insumoId)?.unidadBase}; incluye {numero(d.mermaEsperada)} de merma esperada.</p>)}
                </article>)}
            </details>
        </div>}
    </section>;
}
