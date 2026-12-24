import { useEffect, useState } from 'react';
import { useOrdenStore } from '../../ordenes/store/orden.store';
import { useCajaStore } from '../store/caja.store';
import { useSearchParams } from 'react-router-dom';
import { TicketPago } from '../components/TicketPago';
import { CuentaCard } from '../components/CuentaCard';
import { PagoModal } from '../components/PagoModal';
import { ResumenPago } from '../components/ResumenPago';
import { AgruparCuentasModal } from '../components/AgruparCuentasModal';
import type { Pago, RegistrarPagoParams } from '../types/pago.types';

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
    const boton = 'min-h-11 rounded-xl px-4 py-2 font-semibold text-white';
    return (
        <section className="space-y-5 p-4 md:p-6">
            <div><h1 className="text-3xl font-bold">Caja</h1><p className="text-slate-500">Administración de cuentas y pagos</p></div>
            {ordenSolicitada && <button type="button" className="min-h-11 rounded-xl bg-slate-200 px-4 py-2 font-semibold" onClick={() => setParametros({})}>Ver todas las órdenes</button>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
            {mensaje && <p role="status" className="rounded-xl bg-green-50 p-4 text-green-800">{mensaje}</p>}
            {ultimoPago && <div className="max-w-lg"><ResumenPago pago={ultimoPago} onVerTicket={() => setTicket(ultimoPago)} /></div>}
            {ordenesActivas.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-500">No existen órdenes activas.</p>}
            {ordenesActivas.map((orden) => {
                const activas = cuentas.filter((c) => c.ordenId === orden.id && c.estado !== 'REEMPLAZADA' && c.estado !== 'CANCELADA');
                const pagadas = activas.filter((c) => c.estado === 'PAGADA');
                const pendientes = activas.filter((c) => c.estado !== 'PAGADA');
                const totalOrden = orden.comensales.reduce((s, c) => s + c.subtotal, 0);
                const saldo = activas.length ? pendientes.reduce((s, c) => s + c.subtotal, 0) : totalOrden;
                return (
                    <article key={orden.id} className="rounded-2xl bg-white p-5 shadow">
                        <div className="flex flex-wrap justify-between gap-4">
                            <div>
                                <h2 className="text-2xl font-bold">{orden.mesaId ?? orden.clienteNombre ?? 'Para llevar'}</h2>
                                <p className="text-sm text-slate-500">{orden.folio} · {orden.comensales.length} comensales</p>
                                {activas.length > 0 && <p className="mt-2 text-sm text-amber-700">{pendientes.length}/{activas.length} cuentas pendientes</p>}
                            </div>
                            <div className="text-right"><p>Consumo: ${totalOrden.toFixed(2)}</p><p className="text-xl font-bold text-green-700">Saldo: ${saldo.toFixed(2)}</p><p className="text-xs text-slate-500">Propina opcional al cobrar</p></div>
                        </div>
                        <div className="mt-4 border-t border-slate-200 pt-4">
                            {activas.length === 0 ? <div className="flex flex-wrap gap-3">
                                <button className={`${boton} bg-blue-700`} onClick={() => ejecutar(() => generarCuentaCompleta(orden))}>Cuenta completa</button>
                                <button className={`${boton} bg-green-700`} onClick={() => ejecutar(() => generarCuentasPorComensal(orden))}>Por comensal</button>
                                <button className={`${boton} bg-indigo-700`} onClick={() => setAgrupandoOrdenId(orden.id)}>Agrupar comensales</button>
                            </div> : <>
                                {pendientes.length > 0 && <button type="button" className={`${boton} mb-4 bg-indigo-700`} onClick={() => setAgrupandoOrdenId(orden.id)}>Agrupar comensales pendientes</button>}
                                {pagadas.length === 0 && <div className="mb-4 flex flex-wrap gap-3">
                                    <button className={`${boton} bg-slate-800`} onClick={() => {
                                        if (window.confirm('¿Reemplazar las cuentas pendientes por una cuenta completa?')) ejecutar(() => reemplazarCuentasPorCuentaCompleta(orden));
                                    }}>Unificar cuenta</button>
                                    <button className={`${boton} bg-blue-700`} onClick={() => ejecutar(() => {
                                        cancelarCuentasPendientesPorOrden(orden.id);
                                        setMensaje('Cuentas anuladas. Ya puedes volver a la orden para editar productos.');
                                    })}>Volver a captura</button>
                                </div>}
                                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                    {activas.map((cuenta) => <CuentaCard key={cuenta.id} cuenta={cuenta}
                                        nombrePagador={orden.comensales.find((c) => c.id === cuenta.pagadorComensalId)?.nombre}
                                        nombresComensales={orden.comensales.filter((c) => cuenta.comensalesIds.includes(c.id)).map((c) => c.nombre)}
                                        onCobrar={(c) => { setCuentaId(c.id); setUltimoPago(null); setError(''); setMensaje(''); }} />)}
                                </div>
                            </>}
                        </div>
                    </article>
                );
            })}
            <details className="rounded-2xl bg-white p-5 shadow">
                <summary className="cursor-pointer font-bold">Historial de pagos ({cuentas.reduce((s, c) => s + c.pagos.length, 0)})</summary>
                <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {cuentas.flatMap((c) => c.pagos.map((pago) => ({ pago, ordenId: c.ordenId })))
                        .sort((a, b) => b.pago.fechaPago.localeCompare(a.pago.fechaPago)).map(({ pago, ordenId }) => <div key={pago.id}>
                            <p className="mb-2 font-semibold">{ordenes.find((o) => o.id === ordenId)?.folio ?? ordenId}</p>
                            <ResumenPago pago={pago} onVerTicket={() => setTicket(pago)} />
                        </div>)}
                </div>
            </details>
            {cuentaSeleccionada && <PagoModal key={cuentaSeleccionada.id} cuenta={cuentaSeleccionada} onClose={() => setCuentaId(null)} onConfirm={confirmarPago} />}
            {ordenAgrupando && <AgruparCuentasModal orden={ordenAgrupando}
                cuentas={cuentas.filter((c) => c.ordenId === ordenAgrupando.id && c.estado !== 'REEMPLAZADA' && c.estado !== 'CANCELADA')}
                onClose={() => setAgrupandoOrdenId(null)} onConfirm={() => {
                    setAgrupandoOrdenId(null); setError(''); setMensaje('Cuentas agrupadas listas para cobrar.');
                }} />}
            {ticket && <TicketPago pago={ticket} onClose={() => setTicket(null)} />}
        </section>
    );
}
