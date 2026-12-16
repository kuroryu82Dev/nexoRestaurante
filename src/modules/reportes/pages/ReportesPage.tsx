import { useState } from 'react';
import { useCajaStore } from '../../caja/store/caja.store';
import { useCorteStore, type Corte } from '../../caja/store/corte.store';
import { resumirPagos, type TotalesCorte } from '../../caja/utils/corte';
import { DocumentoImprimible } from '../../../shared/components/DocumentoImprimible';
import { esImporteValido } from '../../caja/utils/importe';

const moneda = (n: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
function Totales({ totales }: { totales: TotalesCorte }) {
    return <dl className="grid grid-cols-2 gap-3">
        {([['Pagos', String(totales.cantidad)], ['Consumo', moneda(totales.consumo)], ['Propinas', moneda(totales.propinas)],
            ['Total cobrado', moneda(totales.total)], ['Efectivo neto', moneda(totales.efectivo)], ['Tarjeta', moneda(totales.tarjeta)]]).map(([nombre, valor]) =>
            <div key={nombre} className="rounded-xl bg-slate-50 p-3"><dt className="text-sm text-slate-500">{nombre}</dt><dd className="text-xl font-bold">{valor}</dd></div>)}
    </dl>;
}

export function ReportesPage() {
    const cuentas = useCajaStore((s) => s.cuentas);
    const { cortes, cerrarCorte } = useCorteStore();
    const [contado, setContado] = useState('');
    const [error, setError] = useState('');
    const [impresion, setImpresion] = useState<Corte | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const incluidos = new Set(cortes.flatMap((c) => c.pagosIds));
    const pagos = cuentas.flatMap((c) => c.pagos).filter((p) => !incluidos.has(p.id));
    const totales = resumirPagos(pagos);
    return <section className="space-y-5 p-4 md:p-6">
        <div><h1 className="text-3xl font-bold">Reportes y cortes</h1><p className="text-slate-500">Pagos recibidos desde el último corte</p></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
        <div className="max-w-3xl space-y-4 rounded-2xl bg-white p-5 shadow">
            <Totales totales={totales} />
            <p className="text-sm text-slate-500">El efectivo neto incluye propinas y descuenta el cambio. Cuenta únicamente el efectivo de estos cobros, sin el fondo inicial de caja.</p>
            <form className="space-y-3" onSubmit={(e) => {
                e.preventDefault(); setError('');
                if (!esImporteValido(contado)) { setError('Captura un importe válido, con hasta dos decimales.'); return; }
                setConfirmando(true);
            }}>
                <label className="block">Efectivo contado de los cobros
                    <input required type="text" inputMode="decimal" value={contado} onChange={(e) => { setContado(e.target.value); setConfirmando(false); }} className="mt-1 block min-h-11 rounded-xl border border-slate-300 p-3" placeholder="0.00" />
                </label>
                <button disabled={!pagos.length} className="min-h-11 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">Preparar corte</button>
            </form>
            {confirmando && <div className="space-y-3 rounded-xl bg-amber-50 p-4">
                <p>Se cerrarán {pagos.length} pagos por {moneda(totales.total)}. Diferencia de efectivo: {moneda(Number(contado) - totales.efectivo)}.</p>
                <p>El corte se conservará en el historial y estos pagos no volverán a incluirse.</p>
                <button type="button" className="mr-3 min-h-11 rounded-xl bg-green-800 px-4 py-2 text-white" onClick={() => {
                    try { setImpresion(cerrarCorte(Number(contado))); setContado(''); setConfirmando(false); setError(''); }
                    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cerrar el corte.'); }
                }}>Confirmar corte</button>
                <button type="button" className="min-h-11 rounded-xl bg-white px-4 py-2" onClick={() => setConfirmando(false)}>Cancelar</button>
            </div>}
        </div>
        <h2 className="text-xl font-bold">Historial de cortes</h2>
        {!cortes.length && <p>No hay cortes registrados.</p>}
        {cortes.slice().reverse().map((c) => <article key={c.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow">
            <div><p className="font-bold">{new Date(c.fecha).toLocaleString('es-MX')}</p><p>{c.totales.cantidad} pagos · {moneda(c.totales.total)} · Diferencia: {moneda(c.diferencia)}</p></div>
            <button type="button" onClick={() => setImpresion(c)} className="min-h-11 rounded-xl bg-slate-900 px-4 py-2 text-white">Ver / imprimir corte</button>
        </article>)}
        {impresion && <DocumentoImprimible titulo="Corte de caja" onClose={() => setImpresion(null)}>
            <div className="space-y-4"><h1 className="text-xl font-bold">NEXO · Corte de caja</h1><p className="break-all">{impresion.id}</p><p>{new Date(impresion.fecha).toLocaleString('es-MX')}</p>
                <Totales totales={impresion.totales} /><p>Efectivo contado: {moneda(impresion.efectivoContado)}</p><p className="font-bold">Diferencia: {moneda(impresion.diferencia)}</p>
            </div>
        </DocumentoImprimible>}
    </section>;
}
