import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { useCajaStore } from '../store/caja.store';
import { TicketPago } from '../components/TicketPago';
import { CuentasOrdenTable } from '../components/CuentasOrdenTable';
import { HistorialPagosTable } from '../components/HistorialPagosTable';
import { PagoModal } from '../components/PagoModal';
import { AgruparCuentasModal } from '../components/AgruparCuentasModal';
import type { Pago, RegistrarPagoParams } from '../types/pago.types';

const porPagina = 15;
const boton = 'min-h-9 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold';

export function CajaPage() {
    const [parametros, setParametros] = useSearchParams();
    const ordenSolicitada = parametros.get('orden');
    const [ticket, setTicket] = useState<Pago | null>(null);
    const ordenes = useOrdenStore((state) => state.ordenes);
    const { cuentas, generarCuentaCompleta, generarCuentasPorComensal, registrarPago,
        reemplazarCuentasPorCuentaCompleta, cancelarCuentasPendientesPorOrden } = useCajaStore();
    const [cuentaId, setCuentaId] = useState<string | null>(null);
    const [agrupandoOrdenId, setAgrupandoOrdenId] = useState<string | null>(null);
    const ordenAgrupando = ordenes.find((o) => o.id === agrupandoOrdenId);
    const [mensaje, setMensaje] = useState('');
    const [error, setError] = useState('');
    const [ultimoPago, setUltimoPago] = useState<Pago | null>(null);
    const [ordenExpandidaId, setOrdenExpandidaId] = useState<string | null>(null);
    const [busqueda, setBusqueda] = useState('');
    const [pagina, setPagina] = useState(1);
    useEffect(() => {
        if (!ultimoPago) return;
        const temporizador = window.setTimeout(() => {
            setMensaje('');
            setUltimoPago(null);
        }, 6000);
        return () => window.clearTimeout(temporizador);
    }, [ultimoPago]);
    const cuentaSeleccionada = cuentas.find((c) => c.id === cuentaId);
    const ordenesActivas = ordenes.filter((o) => o.estado !== 'PAGADA' && o.estado !== 'CANCELADA' && (!ordenSolicitada || o.id === ordenSolicitada));
    const termino = busqueda.trim().toLocaleLowerCase('es-MX');
    const filtradas = ordenesActivas.filter((o) => [o.folio, o.mesaId ?? '', o.clienteNombre ?? ''].join(' ').toLocaleLowerCase('es-MX').includes(termino));
    const paginas = Math.max(1, Math.ceil(filtradas.length / porPagina));
    const actual = Math.min(pagina, paginas);
    const expandida = ordenExpandidaId ?? ordenSolicitada;
    const ejecutar = (accion: () => unknown) => {
        setError(''); setMensaje(''); setUltimoPago(null);
        try { accion(); } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación.'); }
    };
    const confirmarPago = (params: RegistrarPagoParams) => {
        const pago = registrarPago(params);
        setUltimoPago(pago);
        setCuentaId(null);
        const orden = useOrdenStore.getState().ordenes.find((o) => o.id === cuentaSeleccionada?.ordenId);
        setMensaje(orden?.estado === 'PAGADA'
            ? `Orden ${orden.folio} liquidada.${orden.mesaId ? ' La mesa está disponible.' : ''}`
            : 'Pago registrado. La orden tiene cuentas pendientes.');
        setError('');
    };
    return <section className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h1 className="text-2xl font-bold">Caja</h1><p className="text-sm text-slate-500">Administración de cuentas y pagos</p></div>
            {ordenSolicitada && <button type="button" className={`${boton} bg-slate-200 text-slate-800`} onClick={() => { setParametros({}); setPagina(1); setBusqueda(''); }}>Ver todas las órdenes</button>}
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {mensaje && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-green-50 px-4 py-2 text-sm text-green-800">
            <p>{mensaje}{ultimoPago && <span className="ml-2 font-semibold">Total: ${ultimoPago.total.toFixed(2)} · Cambio: ${(ultimoPago.cambio ?? 0).toFixed(2)}</span>}</p>
            {ultimoPago && <button type="button" onClick={() => setTicket(ultimoPago)} className={`${boton} border border-green-700`}>Ver / imprimir ticket</button>}
        </div>}
        <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <div><h2 className="font-bold">Órdenes activas <span className="text-slate-500">({ordenesActivas.length})</span></h2><p className="text-xs text-slate-500">Abre las cuentas de una orden para cobrar. Propina opcional al cobrar.</p></div>
                <input type="search" aria-label="Buscar órdenes activas" placeholder="Buscar mesa, folio o cliente…" value={busqueda}
                    onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }} className="min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm sm:w-72" />
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left text-sm">
                    <caption className="sr-only">Órdenes activas y acciones de cobro</caption>
                    <thead className="bg-slate-50 text-xs text-slate-600"><tr>
                        {['Mesa / cliente', 'Folio', 'Comensales', 'Cuentas', 'Consumo', 'Saldo', 'Acciones'].map((titulo) =>
                            <th key={titulo} scope="col" className={`px-3 py-3 font-semibold ${titulo === 'Consumo' || titulo === 'Saldo' ? 'text-right' : ''}`}>{titulo}</th>)}
                    </tr></thead>
                    <tbody className="divide-y divide-slate-200">
                        {filtradas.slice((actual - 1) * porPagina, actual * porPagina).map((orden) => {
                            const activas = cuentas.filter((c) => c.ordenId === orden.id && c.estado !== 'REEMPLAZADA' && c.estado !== 'CANCELADA');
                            const pagadas = activas.filter((c) => c.estado === 'PAGADA');
                            const pendientes = activas.filter((c) => c.estado !== 'PAGADA');
                            const total = orden.comensales.reduce((s, c) => s + c.subtotal, 0);
                            const saldo = activas.length ? pendientes.reduce((s, c) => s + c.subtotal, 0) : total;
                            const abierta = expandida === orden.id;
                            return <Fragment key={orden.id}>
                                <tr className={abierta ? 'bg-blue-50/60' : 'hover:bg-slate-50'}>
                                    <th scope="row" className="px-3 py-3 font-semibold">{orden.mesaId ?? orden.clienteNombre ?? 'Para llevar'}</th>
                                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">{orden.folio}</td>
                                    <td className="px-3 py-3 tabular-nums">{orden.comensales.length}</td>
                                    <td className="whitespace-nowrap px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${activas.length ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>{activas.length ? `${pendientes.length}/${activas.length} pendientes` : 'Sin generar'}</span></td>
                                    <td className="px-3 py-3 text-right tabular-nums">${total.toFixed(2)}</td>
                                    <td className="px-3 py-3 text-right font-bold text-green-800 tabular-nums">${saldo.toFixed(2)}</td>
                                    <td className="px-3 py-2"><div className="flex flex-wrap items-center gap-2">
                                        {activas.length === 0 ? <>
                                            <button type="button" className={`${boton} bg-blue-700 text-white`} onClick={() => ejecutar(() => { generarCuentaCompleta(orden); setOrdenExpandidaId(orden.id); })}>Cuenta completa</button>
                                            <button type="button" className={`${boton} border border-slate-300 hover:bg-slate-100`} onClick={() => ejecutar(() => { generarCuentasPorComensal(orden); setOrdenExpandidaId(orden.id); })}>Por comensal</button>
                                            <button type="button" className={`${boton} border border-indigo-200 text-indigo-700 hover:bg-indigo-50`} onClick={() => setAgrupandoOrdenId(orden.id)}>Agrupar</button>
                                        </> : <>
                                            <button type="button" aria-expanded={abierta} aria-controls={`cuentas-${orden.id}`} className={`${boton} bg-blue-700 text-white`} onClick={() => setOrdenExpandidaId(abierta ? '' : orden.id)}>{abierta ? 'Ocultar cuentas' : 'Ver cuentas'}</button>
                                            {pendientes.length > 0 && <button type="button" className={`${boton} border border-indigo-200 text-indigo-700 hover:bg-indigo-50`} title="Agrupar comensales pendientes" onClick={() => setAgrupandoOrdenId(orden.id)}>Agrupar</button>}
                                            {pagadas.length === 0 && <>
                                                {activas.length > 1 && <button type="button" className={`${boton} border border-slate-300 hover:bg-slate-100`} onClick={() => {
                                                    if (window.confirm('¿Reemplazar las cuentas pendientes por una cuenta completa?')) ejecutar(() => { reemplazarCuentasPorCuentaCompleta(orden); setOrdenExpandidaId(orden.id); });
                                                }}>Unificar</button>}
                                                <button type="button" className={`${boton} border border-slate-300 hover:bg-slate-100`} onClick={() => ejecutar(() => {
                                                    cancelarCuentasPendientesPorOrden(orden.id);
                                                    setMensaje('Cuentas anuladas. Ya puedes volver a la orden para editar productos.');
                                                })}>Volver a captura</button>
                                            </>}
                                        </>}
                                    </div></td>
                                </tr>
                                {abierta && activas.length > 0 && <tr id={`cuentas-${orden.id}`}><td colSpan={7} className="bg-slate-50 px-4 py-3">
                                    <CuentasOrdenTable orden={orden} cuentas={activas} onCobrar={(cuenta) => { setCuentaId(cuenta.id); setUltimoPago(null); setError(''); setMensaje(''); }} />
                                </td></tr>}
                            </Fragment>;
                        })}
                        {!filtradas.length && <tr><td colSpan={7} className="p-8 text-center text-slate-500">{ordenesActivas.length ? 'No hay órdenes que coincidan con la búsqueda.' : 'No existen órdenes activas.'}</td></tr>}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-3 py-2 text-sm">
                <p className="text-slate-500">{filtradas.length} órdenes · Página {actual} de {paginas}</p>
                <div className="flex gap-2">
                    <button type="button" disabled={actual === 1} onClick={() => setPagina(actual - 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Anterior</button>
                    <button type="button" disabled={actual === paginas} onClick={() => setPagina(actual + 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Siguiente</button>
                </div>
            </div>
        </div>
        <HistorialPagosTable cuentas={cuentas} ordenes={ordenes} onVerTicket={setTicket} />
        {cuentaSeleccionada && <PagoModal key={cuentaSeleccionada.id} cuenta={cuentaSeleccionada} onClose={() => setCuentaId(null)} onConfirm={confirmarPago} />}
        {ordenAgrupando && <AgruparCuentasModal orden={ordenAgrupando}
            cuentas={cuentas.filter((c) => c.ordenId === ordenAgrupando.id && c.estado !== 'REEMPLAZADA' && c.estado !== 'CANCELADA')}
            onClose={() => setAgrupandoOrdenId(null)} onConfirm={() => {
                setOrdenExpandidaId(ordenAgrupando.id); setAgrupandoOrdenId(null); setError(''); setMensaje('Cuentas agrupadas listas para cobrar.');
            }} />}
        {ticket && <TicketPago pago={ticket} onClose={() => setTicket(null)} />}
    </section>;
}
