import { useState } from 'react';
import type { Orden } from '../../ordenes/types/orden.types';
import type { Cuenta, Pago } from '../types/pago.types';

const metodos = { EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', MIXTO: 'Efectivo y tarjeta' };
const canales = { CAJA: 'Caja', MESERO_TERMINAL: 'Mesero con terminal', MESERO_EFECTIVO: 'Mesero en efectivo' };
const porPagina = 15;

export function HistorialPagosTable({ cuentas, ordenes, onVerTicket }: {
    cuentas: Cuenta[];
    ordenes: Orden[];
    onVerTicket: (pago: Pago) => void;
}) {
    const [busqueda, setBusqueda] = useState('');
    const [pagina, setPagina] = useState(1);
    const filas = cuentas.flatMap((cuenta) => {
        const orden = ordenes.find((o) => o.id === cuenta.ordenId);
        return cuenta.pagos.map((pago) => ({ pago,
            folio: orden?.folio ?? cuenta.ordenId,
            pagador: orden?.comensales.find((c) => c.id === cuenta.pagadorComensalId)?.nombre ?? '—',
        }));
    }).sort((a, b) => b.pago.fechaPago.localeCompare(a.pago.fechaPago));
    const termino = busqueda.trim().toLocaleLowerCase('es-MX');
    const filtradas = filas.filter(({ pago, folio, pagador }) =>
        [folio, pagador, metodos[pago.metodoPago], canales[pago.canalCobro], pago.referencia ?? ''].join(' ').toLocaleLowerCase('es-MX').includes(termino));
    const paginas = Math.max(1, Math.ceil(filtradas.length / porPagina));
    const actual = Math.min(pagina, paginas);
    return <details className="rounded-xl border border-slate-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 font-bold">Historial de pagos ({filas.length})</summary>
        <div className="border-t border-slate-200">
            <div className="p-3"><input type="search" aria-label="Buscar pagos" placeholder="Buscar folio, pagador, método o referencia…" value={busqueda}
                onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }} className="min-h-10 w-full max-w-md rounded-lg border border-slate-300 px-3 text-sm" /></div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left text-sm">
                    <caption className="sr-only">Historial de pagos registrados</caption>
                    <thead className="bg-slate-50 text-xs text-slate-600"><tr>
                        {['Fecha', 'Orden', 'Pagador', 'Método / canal', 'Consumo', 'Propina', 'Total pagado', 'Acciones'].map((titulo) =>
                            <th key={titulo} scope="col" className={`px-3 py-2 font-semibold ${['Consumo', 'Propina', 'Total pagado'].includes(titulo) ? 'text-right' : ''}`}>{titulo}</th>)}
                    </tr></thead>
                    <tbody className="divide-y divide-slate-100">
                        {filtradas.slice((actual - 1) * porPagina, actual * porPagina).map(({ pago, folio, pagador }) => <tr key={pago.id} className="hover:bg-slate-50">
                            <td className="whitespace-nowrap px-3 py-2 text-xs">{new Date(pago.fechaPago).toLocaleString('es-MX')}</td>
                            <td className="px-3 py-2 font-semibold">{folio}</td>
                            <td className="px-3 py-2">{pagador}</td>
                            <td className="px-3 py-2"><p>{metodos[pago.metodoPago]}</p><p className="text-xs text-slate-500">{canales[pago.canalCobro]}</p></td>
                            <td className="px-3 py-2 text-right tabular-nums">${pago.subtotal.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right tabular-nums">${pago.propina.toFixed(2)}</td>
                            <td className="px-3 py-2 text-right font-semibold text-green-800 tabular-nums">${pago.total.toFixed(2)}</td>
                            <td className="px-3 py-2"><button type="button" onClick={() => onVerTicket(pago)} className="min-h-9 whitespace-nowrap rounded-lg border border-slate-300 px-3 font-semibold hover:bg-slate-100">Ver / imprimir ticket</button></td>
                        </tr>)}
                        {!filtradas.length && <tr><td colSpan={8} className="p-6 text-center text-slate-500">{filas.length ? 'No hay pagos que coincidan con la búsqueda.' : 'Aún no hay pagos registrados.'}</td></tr>}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-3 py-2 text-sm">
                <p className="text-slate-500">{filtradas.length} pagos · Página {actual} de {paginas}</p>
                <div className="flex gap-2">
                    <button type="button" disabled={actual === 1} onClick={() => setPagina(actual - 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Anterior</button>
                    <button type="button" disabled={actual === paginas} onClick={() => setPagina(actual + 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Siguiente</button>
                </div>
            </div>
        </div>
    </details>;
}
