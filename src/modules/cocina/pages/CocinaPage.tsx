import { useState } from 'react';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { useMesaStore } from '../../mesas/store/mesa.store';
import type { ProductoOrdenEstado } from '../../ordenes/types/orden.types';

const pasos: Partial<Record<ProductoOrdenEstado, { siguiente: ProductoOrdenEstado; accion: string; etiqueta: string }>> = {
    ENVIADO_COCINA: { siguiente: 'PREPARANDO', accion: 'Preparar', etiqueta: 'Pendiente' },
    PREPARANDO: { siguiente: 'LISTO', accion: 'Marcar listo', etiqueta: 'Preparando' },
    LISTO: { siguiente: 'ENTREGADO', accion: 'Entregar', etiqueta: 'Listo' },
};

export function CocinaPage() {
    const { ordenes, avanzarProductoCocina } = useOrdenStore();
    const mesas = useMesaStore((s) => s.mesas);
    const [estacion, setEstacion] = useState('TODAS');
    const [error, setError] = useState('');
    const productos = ordenes.filter((o) => o.estado !== 'CANCELADA').flatMap((orden) => orden.comensales.flatMap((comensal) =>
        comensal.productos.filter((p) => p.enviadoACocina && (estacion === 'TODAS' || (p.estacionDestino ?? 'COCINA') === estacion))
            .map((producto) => ({ orden, comensal, producto }))));
    const pendientes = productos.filter(({ producto }) => pasos[producto.estado]);
    const historial = productos.filter(({ producto }) => ['CANCELADO', 'ENTREGADO'].includes(producto.estado));
    return <section className="space-y-5 p-4 md:p-6">
        <div><h1 className="text-3xl font-bold">Cocina</h1><p className="text-slate-500">Comandas pendientes, preparación y entrega</p></div>
        <label className="flex items-center gap-3">Estación
            <select value={estacion} onChange={(e) => setEstacion(e.target.value)} className="min-h-11 rounded-xl border bg-white p-3">
                {['TODAS', 'COCINA', 'BARRA', 'POSTRES', 'CAFETERIA'].map((e) => <option key={e}>{e}</option>)}
            </select>
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
        {!pendientes.length && <p className="rounded-2xl bg-white p-8 text-slate-500">No hay productos pendientes en esta estación.</p>}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pendientes.sort((a, b) => (a.producto.fechaEnvioCocina ?? '').localeCompare(b.producto.fechaEnvioCocina ?? '')).map(({ orden, comensal, producto }) => {
                const paso = pasos[producto.estado]!;
                return <article key={producto.id} className={`space-y-3 rounded-2xl border-l-4 bg-white p-5 shadow ${producto.estado === 'LISTO' ? 'border-green-600' : producto.estado === 'PREPARANDO' ? 'border-amber-500' : 'border-blue-600'}`}>
                    <p className="font-bold">{orden.folio} · {mesas.find((m) => m.id === orden.mesaId)?.nombreVisual ?? orden.clienteNombre ?? orden.tipo}</p>
                    <p className="text-sm text-slate-500">{comensal.nombre} · {producto.estacionDestino ?? 'COCINA'} · {producto.fechaEnvioCocina ? new Date(producto.fechaEnvioCocina).toLocaleTimeString('es-MX') : ''}</p>
                    <h2 className="text-xl font-bold">{producto.cantidad} × {producto.nombre}</h2>
                    {producto.modificadores.map((m) => <p key={m.modificadorId}>{m.cantidad} × {m.nombre}</p>)}
                    {producto.observaciones && <p className="rounded-lg bg-amber-50 p-3 font-semibold">{producto.observaciones}</p>}
                    <p className="font-semibold">{paso.etiqueta}</p>
                    <button type="button" className="min-h-11 w-full rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white" onClick={() => {
                        try { avanzarProductoCocina(orden.id, producto.id, paso.siguiente); setError(''); }
                        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar la comanda.'); }
                    }}>{paso.accion}</button>
                </article>;
            })}
        </div>
        <details className="rounded-2xl bg-white p-5"><summary className="cursor-pointer font-bold">Entregados y cancelados ({historial.length})</summary>
            {historial.slice().reverse().map(({ orden, producto }) => <p key={producto.id} className={`mt-3 border-t pt-3 ${producto.estado === 'CANCELADO' ? 'font-semibold text-red-700' : ''}`}>
                {orden.folio} · {producto.cantidad} × {producto.nombre} · {producto.estado}{producto.motivoCancelacion ? `: ${producto.motivoCancelacion}` : ''}
            </p>)}
        </details>
    </section>;
}
