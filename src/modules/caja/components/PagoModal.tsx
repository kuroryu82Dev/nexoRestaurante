import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { redondear } from '../store/caja.store';
import type { CanalCobro, Cuenta, MetodoPago, RegistrarPagoParams, TipoPropina } from '../types/pago.types';

interface Props {
    cuenta: Cuenta;
    onClose: () => void;
    onConfirm: (params: RegistrarPagoParams) => void;
}

export function PagoModal({ cuenta, onClose, onConfirm }: Props) {
    const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
    const [canal, setCanal] = useState<CanalCobro>('CAJA');
    const [modoPropina, setModoPropina] = useState<TipoPropina>('MONTO');
    const [propina, setPropina] = useState('0');
    const [efectivo, setEfectivo] = useState('');
    const [tarjeta, setTarjeta] = useState('');
    const [referencia, setReferencia] = useState('');
    const [error, setError] = useState('');
    const enviando = useRef(false);
    const dialogo = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const focoAnterior = document.activeElement as HTMLElement | null;
        const elemento = dialogo.current;
        elemento?.showModal();
        return () => { elemento?.close(); focoAnterior?.focus(); };
    }, []);

    const valorPropina = Number(propina);
    const propinaValida = propina.trim() !== '' && Number.isFinite(valorPropina) && valorPropina >= 0;
    const importePropina = propinaValida ? redondear(modoPropina === 'MONTO' ? valorPropina : cuenta.subtotal * valorPropina / 100) : 0;
    const total = redondear(cuenta.subtotal + importePropina);
    const importeTarjeta = metodo === 'TARJETA' ? total : metodo === 'MIXTO' ? Number(tarjeta) : 0;
    const efectivoNecesario = redondear(total - importeTarjeta);
    const cambio = metodo === 'TARJETA' ? 0 : Math.max(0, redondear(Number(efectivo) - efectivoNecesario));
    const formato = (n: number) => Number.isFinite(n) ? `$${n.toFixed(2)}` : '—';
    const confirmar = (evento: FormEvent) => {
        evento.preventDefault();
        if (enviando.current) return;
        if (!propinaValida) { setError('Captura una propina válida o cero.'); return; }
        enviando.current = true;
        try {
            onConfirm({ cuentaId: cuenta.id, metodoPago: metodo, canalCobro: canal,
                propina: { modo: modoPropina, valorCapturado: valorPropina, importeCalculado: importePropina },
                efectivoRecibido: metodo === 'TARJETA' ? undefined : Number(efectivo),
                importeTarjeta: metodo === 'MIXTO' ? Number(tarjeta) : undefined,
                referencia: metodo === 'EFECTIVO' ? undefined : referencia });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudo registrar el pago.');
        } finally { enviando.current = false; }
    };
    const campo = 'mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2';
    return createPortal(
        <dialog ref={dialogo} aria-labelledby="titulo-pago" onCancel={onClose}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-black/50">
            <form onSubmit={confirmar} className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <h2 id="titulo-pago" className="text-xl font-bold">Cobrar cuenta</h2>
                    <button type="button" onClick={onClose} aria-label="Cerrar cobro" className="min-h-11 rounded-xl px-4 hover:bg-slate-100">Cerrar</button>
                </div>
                <p>Consumo: <strong>{formato(cuenta.subtotal)}</strong></p>
                <label className="block">Método de pago
                    <select className={campo} value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoPago)}>
                        <option value="EFECTIVO">Efectivo</option><option value="TARJETA">Tarjeta</option><option value="MIXTO">Efectivo y tarjeta</option>
                    </select>
                </label>
                <label className="block">Canal de cobro
                    <select className={campo} value={canal} onChange={(e) => setCanal(e.target.value as CanalCobro)}>
                        <option value="CAJA">Caja</option><option value="MESERO_EFECTIVO">Mesero en efectivo</option><option value="MESERO_TERMINAL">Mesero con terminal</option>
                    </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                    <label>Tipo de propina<select className={campo} value={modoPropina} onChange={(e) => setModoPropina(e.target.value as TipoPropina)}>
                        <option value="MONTO">Monto ($)</option><option value="PORCENTAJE">Porcentaje (%)</option>
                    </select></label>
                    <label>Propina opcional<input className={campo} type="number" inputMode="decimal" min="0" max="99999999" step="0.01" required value={propina} onChange={(e) => setPropina(e.target.value)} /></label>
                </div>
                {metodo === 'MIXTO' && <label className="block">Importe con tarjeta<input className={campo} type="number" inputMode="decimal" min="0.01" max={Math.max(0, total - 0.01)} step="0.01" required value={tarjeta} onChange={(e) => setTarjeta(e.target.value)} /></label>}
                {metodo !== 'TARJETA' && <label className="block">Efectivo recibido<input className={campo} type="number" inputMode="decimal" min={Math.max(0, efectivoNecesario)} max="99999999" step="0.01" required value={efectivo} onChange={(e) => setEfectivo(e.target.value)} /></label>}
                {metodo !== 'EFECTIVO' && <>
                    <label className="block">Referencia de terminal (opcional)<input className={campo} maxLength={100} value={referencia} onChange={(e) => setReferencia(e.target.value)} /></label>
                    <p className="text-sm text-slate-500">Confirma la aprobación en la terminal antes de registrar el pago.</p>
                </>}
                <div aria-live="polite" className="space-y-1 rounded-xl bg-slate-100 p-4">
                    <p>Propina: {formato(importePropina)}</p>
                    <p className="text-xl font-bold">Total a cobrar: {formato(total)}</p>
                    {metodo === 'MIXTO' && <p>Efectivo a cubrir: {formato(efectivoNecesario)}</p>}
                    {metodo !== 'TARJETA' && <p className="font-semibold">Cambio: {formato(cambio)}</p>}
                </div>
                {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
                <button type="submit" className="min-h-12 w-full rounded-xl bg-green-700 px-4 py-3 font-bold text-white hover:bg-green-800">Confirmar pago</button>
            </form>
        </dialog>, document.body
    );
}
