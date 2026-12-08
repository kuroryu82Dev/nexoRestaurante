import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { redondear } from '../store/caja.store';
import { editarImporte, esImporteValido } from '../utils/importe';
import { editarReferencia, resolverCampoCaptura } from '../utils/capturaPago';
import type { CampoCaptura, CampoImporte } from '../utils/capturaPago';
import { TecladoNumerico } from './TecladoNumerico';
import type { CanalCobro, Cuenta, MetodoPago, RegistrarPagoParams, TipoPropina } from '../types/pago.types';

interface Props {
    cuenta: Cuenta;
    onClose: () => void;
    onConfirm: (params: RegistrarPagoParams) => void;
}

const etiquetas: Record<CampoCaptura, string> = {
    propina: 'Propina opcional', efectivo: 'Efectivo recibido', tarjeta: 'Importe con tarjeta',
    referencia: 'Referencia de terminal',
};

export function PagoModal({ cuenta, onClose, onConfirm }: Props) {
    const [metodo, setMetodo] = useState<MetodoPago>('EFECTIVO');
    const [canal, setCanal] = useState<CanalCobro>('CAJA');
    const [modoPropina, setModoPropina] = useState<TipoPropina>('MONTO');
    const [propina, setPropina] = useState('0');
    const [efectivo, setEfectivo] = useState('');
    const [tarjeta, setTarjeta] = useState('');
    const [campoSeleccionado, setCampoSeleccionado] = useState<CampoCaptura>('efectivo');
    const [referencia, setReferencia] = useState('');
    const [error, setError] = useState('');
    const enviando = useRef(false);
    const dialogo = useRef<HTMLDialogElement>(null);
    const referenciaInput = useRef<HTMLInputElement>(null);
    useEffect(() => {
        const focoAnterior = document.activeElement as HTMLElement | null;
        const elemento = dialogo.current;
        elemento?.showModal();
        return () => { elemento?.close(); focoAnterior?.focus(); };
    }, []);

    // El teclado siempre apunta a un campo visible al cambiar de método.
    const campoActivo = resolverCampoCaptura(campoSeleccionado, metodo);
    const valores = { propina, efectivo, tarjeta, referencia };
    const setters = { propina: setPropina, efectivo: setEfectivo, tarjeta: setTarjeta };
    const capturar = (campo: CampoCaptura, tecla: string) => {
        if (campo === 'referencia') {
            const input = referenciaInput.current;
            const resultado = editarReferencia(referencia, tecla,
                input?.selectionStart ?? referencia.length, input?.selectionEnd ?? referencia.length);
            setReferencia(resultado.valor);
            requestAnimationFrame(() => {
                input?.setSelectionRange(resultado.cursor, resultado.cursor);
            });
        } else {
            setters[campo]((valor) => editarImporte(valor, tecla));
        }
        setError('');
    };
    const tecladoFisico = (evento: KeyboardEvent<HTMLInputElement>, campo: CampoImporte) => {
        if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
        const tecla = evento.key === 'Backspace' ? 'BORRAR' : evento.key === 'Delete' ? 'LIMPIAR' : evento.key;
        if (/^(\d|\.|,|BORRAR|LIMPIAR)$/.test(tecla)) {
            evento.preventDefault();
            capturar(campo, tecla);
        }
    };
    const campo = 'mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2';
    const campoNumerico = (nombre: CampoImporte) => (
        <input type="text" inputMode="none" readOnly value={valores[nombre]}
            aria-describedby="ayuda-importes" aria-label={etiquetas[nombre]}
            onFocus={() => setCampoSeleccionado(nombre)} onClick={() => setCampoSeleccionado(nombre)}
            onKeyDown={(evento) => tecladoFisico(evento, nombre)}
            className={`${campo} cursor-pointer tabular-nums ${campoActivo === nombre ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500' : ''}`} />
    );

    const valorPropina = Number(propina);
    const propinaValida = esImporteValido(propina);
    const importePropina = propinaValida ? redondear(modoPropina === 'MONTO' ? valorPropina : cuenta.subtotal * valorPropina / 100) : 0;
    const total = redondear(cuenta.subtotal + importePropina);
    const importeTarjeta = metodo === 'TARJETA' ? total : metodo === 'MIXTO' ? Number(tarjeta) : 0;
    const efectivoNecesario = redondear(total - importeTarjeta);
    const cambio = metodo === 'TARJETA' ? 0 : Math.max(0, redondear(Number(efectivo) - efectivoNecesario));
    const formato = (n: number) => Number.isFinite(n) ? `$${n.toFixed(2)}` : '—';
    const confirmar = (evento: FormEvent) => {
        evento.preventDefault();
        if (enviando.current) return;
        if (!propinaValida) {
            setError('Captura una propina válida o cero.'); setCampoSeleccionado('propina'); return;
        }
        if (metodo === 'MIXTO' && (!esImporteValido(tarjeta) || importeTarjeta <= 0 || importeTarjeta >= total)) {
            setError('La tarjeta debe cubrir una parte del total.'); setCampoSeleccionado('tarjeta'); return;
        }
        if (metodo !== 'TARJETA' && (!esImporteValido(efectivo) || Number(efectivo) < efectivoNecesario)) {
            setError('Captura efectivo suficiente para cubrir la cuenta.'); setCampoSeleccionado('efectivo'); return;
        }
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

    return createPortal(
        <dialog ref={dialogo} aria-labelledby="titulo-pago" onCancel={onClose}
            className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%_-_1.5rem)] max-w-4xl overflow-y-auto rounded-2xl bg-white p-4 text-slate-900 shadow-xl backdrop:bg-black/50 md:p-5">
            <form onSubmit={confirmar} className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_18rem] md:gap-x-6">
                <div className="flex items-center justify-between gap-3 md:col-span-2">
                    <h2 id="titulo-pago" className="text-xl font-bold">Cobrar cuenta</h2>
                    <button type="button" onClick={onClose} aria-label="Cerrar cobro" className="min-h-11 rounded-xl px-4 hover:bg-slate-100">Cerrar</button>
                </div>
                <div className="min-w-0 space-y-3">
                    <p>Consumo: <strong>{formato(cuenta.subtotal)}</strong></p>
                    <label className="block">Método de pago
                        <select className={campo} value={metodo} onChange={(e) => { setMetodo(e.target.value as MetodoPago); setError(''); }}>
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
                        <label>{etiquetas.propina}{campoNumerico('propina')}</label>
                    </div>
                    {metodo === 'MIXTO' && <label className="block">{etiquetas.tarjeta}{campoNumerico('tarjeta')}</label>}
                    {metodo !== 'TARJETA' && <label className="block">{etiquetas.efectivo}{campoNumerico('efectivo')}</label>}
                    <p id="ayuda-importes" className="text-xs text-slate-500">Captura los importes con el teclado del POS.</p>
                    {metodo !== 'EFECTIVO' && <>
                        <label className="block">Referencia de terminal (opcional)<input ref={referenciaInput}
                            className={`${campo} ${campoActivo === 'referencia' ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500' : ''}`}
                            maxLength={100} value={referencia}
                            onFocus={() => setCampoSeleccionado('referencia')}
                            onClick={() => setCampoSeleccionado('referencia')}
                            onChange={(e) => { setReferencia(e.target.value); setError(''); }} /></label>
                        <p className="text-sm text-slate-500">Confirma la aprobación en la terminal antes de registrar el pago.</p>
                    </>}
                </div>
                <div className="md:row-span-2">
                    <TecladoNumerico etiqueta={etiquetas[campoActivo]} valor={valores[campoActivo]}
                        esReferencia={campoActivo === 'referencia'}
                        sufijo={campoActivo === 'referencia' ? '' : campoActivo === 'propina' && modoPropina === 'PORCENTAJE' ? '%' : 'MXN'}
                        onTecla={(tecla) => capturar(campoActivo, tecla)}
                        onExacto={campoActivo === 'efectivo' && efectivoNecesario >= 0 && efectivoNecesario <= 99999999
                            ? () => { setEfectivo(efectivoNecesario.toFixed(2)); setError(''); } : undefined} />
                </div>
                <div className="space-y-3 md:col-start-1">
                    <div aria-live="polite" className="space-y-1 rounded-xl bg-slate-100 p-4">
                        <p>Propina: {formato(importePropina)}</p>
                        <p className="text-xl font-bold">Total a cobrar: {formato(total)}</p>
                        {metodo === 'MIXTO' && <p>Efectivo a cubrir: {formato(efectivoNecesario)}</p>}
                        {metodo !== 'TARJETA' && <p className="font-semibold">Cambio: {formato(cambio)}</p>}
                    </div>
                    {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
                    <button type="submit" className="min-h-12 w-full rounded-xl bg-green-700 px-4 py-3 font-bold text-white hover:bg-green-800">Confirmar pago</button>
                </div>
            </form>
        </dialog>, document.body
    );
}
