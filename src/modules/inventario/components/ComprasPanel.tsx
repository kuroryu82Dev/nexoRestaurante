import { useState } from 'react';
import { useInventarioStore } from '../store/inventario.store';
import { contenidoBase } from '../utils/costos';
import type { Proveedor } from '../types/inventario.types';
import { boton, campo, moneda, numero, secundario } from '../../administracion/utils/presentacion';
import { Numero } from '../../administracion/components/Numero';
import { Avisos } from '../../administracion/components/Avisos';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';

export function ComprasPanel({ insumoInicialId = '' }: { insumoInicialId?: string }) {
    const { insumos, proveedores, compras, guardarProveedor, registrarCompra } = useInventarioStore();
    const [proveedor, setProveedor] = useState<Proveedor | null>(null);
    const [proveedorId, setProveedorId] = useState('');
    const [documento, setDocumento] = useState('');
    const [lineas, setLineas] = useState<{ insumoId: string; presentaciones: number; costoTotal: number }[]>(() => {
        const insumo = insumos.find((i) => i.id === insumoInicialId && i.activo);
        return insumo ? [{ insumoId: insumo.id, presentaciones: 1, costoTotal: insumo.costoReferencia }] : [];
    });
    const accion = useAccionAdmin();
    const activos = insumos.filter((i) => i.activo);
    return <div className="space-y-5"><Avisos {...accion} />
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Compras y proveedores</h2><button className={secundario} onClick={() => setProveedor({ id: crypto.randomUUID(), nombre: '', contacto: '', telefono: '', activo: true })}>Nuevo proveedor</button></div>
        {proveedor && <form className="grid max-w-3xl gap-4 rounded-2xl bg-white p-5 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { guardarProveedor(proveedor); setProveedorId(proveedor.id); setProveedor(null); }); }}>
            <label>Nombre del proveedor<input autoFocus required maxLength={100} className={campo} value={proveedor.nombre} onChange={(e) => setProveedor({ ...proveedor, nombre: e.target.value })} /></label>
            <label>Contacto<input maxLength={100} className={campo} value={proveedor.contacto} onChange={(e) => setProveedor({ ...proveedor, contacto: e.target.value })} /></label>
            <label>Teléfono<input maxLength={30} className={campo} value={proveedor.telefono} onChange={(e) => setProveedor({ ...proveedor, telefono: e.target.value })} /></label>
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={proveedor.activo} onChange={(e) => setProveedor({ ...proveedor, activo: e.target.checked })} />Activo</label>
            <div className="flex gap-3 md:col-span-2"><button className={boton}>Guardar proveedor</button><button type="button" className={secundario} onClick={() => setProveedor(null)}>Cancelar</button></div>
        </form>}
        <details className="rounded-xl bg-white p-4"><summary className="cursor-pointer font-semibold">Proveedores ({proveedores.length})</summary>{proveedores.map((p) => <div key={p.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3"><p>{p.nombre} · {p.activo ? 'Activo' : 'Inactivo'} · {p.telefono}</p><button className={secundario} onClick={() => setProveedor({ ...p })}>Editar proveedor</button></div>)}</details>
        <form className="space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { registrarCompra({ proveedorId, documento, lineas }); setLineas([]); setDocumento(''); }, 'Compra registrada. Existencias y costos actualizados.'); }}>
            <h3 className="text-lg font-bold">Registrar entrada por compra</h3>
            <div className="grid gap-4 md:grid-cols-2"><label>Proveedor<select required className={campo} value={proveedorId} onChange={(e) => setProveedorId(e.target.value)}><option value="">Selecciona proveedor</option>{proveedores.filter((p) => p.activo).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>
                <label>Factura o referencia (opcional)<input maxLength={100} className={campo} value={documento} onChange={(e) => setDocumento(e.target.value)} /></label></div>
            {lineas.map((linea, index) => {
                const insumo = insumos.find((i) => i.id === linea.insumoId);
                const actualizar = (cambio: Partial<typeof linea>) => setLineas(lineas.map((l, i) => i === index ? { ...l, ...cambio } : l));
                return <fieldset key={index} className="grid items-end gap-3 rounded-xl bg-slate-50 p-3 lg:grid-cols-[2fr_1fr_1fr_auto]"><label>Insumo<select required className={campo} value={linea.insumoId} onChange={(e) => actualizar({ insumoId: e.target.value, costoTotal: (insumos.find((i) => i.id === e.target.value)?.costoReferencia ?? 0) * linea.presentaciones })}>{activos.map((i) => <option key={i.id} value={i.id}>{i.nombre} · {i.presentacionCompra}</option>)}</select></label>
                    <Numero label="Presentaciones recibidas" min={0.001} value={linea.presentaciones} onChange={(n) => actualizar({ presentaciones: n })} />
                    <Numero label="Importe total ($)" step="0.01" value={linea.costoTotal} onChange={(n) => actualizar({ costoTotal: n })} />
                    <button type="button" className={secundario} onClick={() => setLineas(lineas.filter((_, i) => i !== index))}>Quitar</button>
                    {insumo && <p className="text-sm text-slate-500 lg:col-span-4">Entrada: {numero(contenidoBase(insumo) * linea.presentaciones)} {insumo.unidadBase}. Captura el importe total pagado por este renglón.</p>}
                </fieldset>;
            })}
            <div className="flex flex-wrap gap-3"><button type="button" className={secundario} disabled={!activos.length} onClick={() => { const i = activos[0]; if (i) setLineas([...lineas, { insumoId: i.id, presentaciones: 1, costoTotal: i.costoReferencia }]); }}>Agregar insumo a compra</button><button className={boton} disabled={!lineas.length}>Registrar compra</button></div>
            <p className="font-bold">Total: {moneda(lineas.reduce((s, l) => s + (Number.isFinite(l.costoTotal) ? l.costoTotal : 0), 0))}</p>
        </form>
        <h3 className="text-xl font-bold">Compras registradas</h3>{!compras.length && <p>No hay compras registradas.</p>}
        {compras.slice().reverse().map((c) => <details key={c.id} className="rounded-2xl bg-white p-5"><summary className="cursor-pointer font-semibold">{new Date(c.fecha).toLocaleString('es-MX')} · {c.proveedorNombre} · {moneda(c.total)}</summary><p className="mt-2 text-sm">Documento: {c.documento || 'Sin referencia'} · Registró: {c.usuarioNombre}</p>{c.lineas.map((l, i) => <p key={i} className="mt-2">{l.nombre}: {numero(l.cantidadBase)} {insumos.find((s) => s.id === l.insumoId)?.unidadBase} · {moneda(l.costoTotal)}</p>)}</details>)}
    </div>;
}
