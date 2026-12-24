import { useEffect, useRef, useState } from 'react';
import type { Orden } from '../../ordenes/types/orden.types';
import type { Cuenta } from '../types/pago.types';
import { redondear, useCajaStore } from '../store/caja.store';
import { asignacionesIniciales, asignarPagador } from '../utils/agrupacionCuentas';

interface Props {
    orden: Orden;
    cuentas: Cuenta[];
    onClose: () => void;
    onConfirm: () => void;
}

export function AgruparCuentasModal({ orden, cuentas, onClose, onConfirm }: Props) {
    const [cuentasEsperadas] = useState(() => cuentas.map((c) => c.id));
    const pagados = new Set(cuentas.filter((c) => c.estado === 'PAGADA').flatMap((c) => c.comensalesIds));
    const disponibles = orden.comensales.filter((c) => c.subtotal > 0 && !pagados.has(c.id));
    const [asignaciones, setAsignaciones] = useState<Record<string, string>>(() => {
        return asignacionesIniciales(disponibles.map((c) => c.id), cuentas);
    });
    const [error, setError] = useState('');
    const dialogo = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const anterior = document.activeElement;
        dialogo.current?.focus();
        return () => { if (anterior instanceof HTMLElement) anterior.focus(); };
    }, []);
    const grupos = new Map<string, typeof disponibles>();
    disponibles.forEach((c) => {
        const grupo = asignaciones[c.id];
        grupos.set(grupo, [...(grupos.get(grupo) ?? []), c]);
    });
    const confirmar = () => {
        try {
            useCajaStore.getState().generarCuentasAgrupadas(orden,
                [...grupos.values()].map((grupo) => grupo.map((c) => c.id)), cuentasEsperadas, [...grupos.keys()]);
            onConfirm();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'No se pudieron agrupar las cuentas.');
        }
    };
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div ref={dialogo} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="titulo-agrupar"
            className="max-h-[90dvh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6"
            onKeyDown={(event) => {
                if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
                if (event.key === 'Tab') {
                    const elementos = dialogo.current?.querySelectorAll<HTMLElement>('button:not(:disabled), select');
                    const primero = elementos?.[0];
                    const ultimo = elementos?.[elementos.length - 1];
                    if (event.shiftKey && (document.activeElement === primero || document.activeElement === dialogo.current)) {
                        event.preventDefault(); ultimo?.focus();
                    } else if (!event.shiftKey && document.activeElement === ultimo) {
                        event.preventDefault(); primero?.focus();
                    }
                }
            }}>
            <h2 id="titulo-agrupar" className="text-xl font-bold">Agrupar comensales · {orden.folio}</h2>
            <p className="text-slate-600">Elige quién paga el consumo de cada comensal. Por ejemplo: el comensal 1 paga lo del 1, 2 y 3; el 4 paga lo suyo.</p>
            {pagados.size > 0 && <p className="rounded-xl bg-green-50 p-3 text-green-800">Las cuentas pagadas se conservan y no aparecen en la selección.</p>}
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-red-700">{error}</p>}
            <div className="space-y-2">
                {disponibles.map((c) => <label key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                    <span><span className="font-semibold">{c.nombre}</span> · ${c.subtotal.toFixed(2)}</span>
                    <select aria-label={`Quién paga el consumo de ${c.nombre}`} value={asignaciones[c.id] ?? ''}
                        onChange={(e) => setAsignaciones((actuales) => asignarPagador(actuales, c.id, e.target.value))}
                        className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
                        {disponibles.map((pagador) => <option key={pagador.id} value={pagador.id}>Paga {pagador.nombre}{pagador.id === c.id ? ' (su consumo)' : ''}</option>)}
                    </select>
                </label>)}
            </div>
            <div className="space-y-2 border-t pt-4">
                <h3 className="font-bold">Resumen antes de confirmar</h3>
                {[...grupos.entries()].map(([pagadorId, grupo]) => <div key={pagadorId} className="rounded-xl bg-blue-50 p-3">
                    <p className="font-semibold">Paga {disponibles.find((c) => c.id === pagadorId)?.nombre} · ${redondear(grupo.reduce((s, c) => s + c.subtotal, 0)).toFixed(2)}</p>
                    <p className="text-sm text-slate-600">{grupo.map((c) => c.nombre).join(', ')}</p>
                </div>)}
                <p className="font-bold">Total pendiente: ${redondear(disponibles.reduce((s, c) => s + c.subtotal, 0)).toFixed(2)}</p>
                <p className="text-sm text-slate-500">Los comensales sin consumo no generan cuenta. La propina se elige al cobrar.</p>
            </div>
            <div className="flex flex-wrap justify-end gap-3">
                <button type="button" onClick={onClose} className="min-h-11 rounded-xl bg-slate-100 px-4 font-semibold">Cancelar</button>
                <button type="button" disabled={!disponibles.length} onClick={confirmar}
                    className="min-h-11 rounded-xl bg-blue-700 px-4 font-semibold text-white disabled:opacity-50">Confirmar cuentas</button>
            </div>
        </div>
    </div>;
}
