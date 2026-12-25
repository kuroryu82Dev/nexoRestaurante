import { useEffect, useRef, useState } from 'react';
import type { Mesa } from '../types/mesa.types';
import { useMesaStore } from '../store/mesa.store';

function fechaLocal(fecha: Date) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}T${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`;
}

export function ReservaMesaModal({ mesa, onClose, onComplete, onLlegada }: {
    mesa: Mesa;
    onClose: () => void;
    onComplete: (mensaje: string) => void;
    onLlegada: (mesa: Mesa) => void;
}) {
    const [nombre, setNombre] = useState('');
    const [telefono, setTelefono] = useState('');
    const [fechaHora, setFechaHora] = useState(() => fechaLocal(new Date(Date.now() + 3600000)));
    const [comensales, setComensales] = useState(1);
    const [notas, setNotas] = useState('');
    const [error, setError] = useState('');
    const dialogo = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const anterior = document.activeElement;
        dialogo.current?.focus();
        return () => { if (anterior instanceof HTMLElement) anterior.focus(); };
    }, []);
    const reservada = mesa.estado === 'RESERVADA';
    const reserva = mesa.reserva;
    const ejecutar = (accion: () => void) => {
        try { setError(''); accion(); }
        catch (e) { setError(e instanceof Error ? e.message : 'No se pudo completar la operación.'); }
    };
    const campo = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2';
    return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div ref={dialogo} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="titulo-reserva"
            className="max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onKeyDown={(event) => {
                if (event.key === 'Escape') onClose();
                if (event.key !== 'Tab') return;
                const elementos = dialogo.current?.querySelectorAll<HTMLElement>('input, textarea, button:not(:disabled)');
                const primero = elementos?.[0];
                const ultimo = elementos?.[elementos.length - 1];
                if (event.shiftKey && (document.activeElement === primero || document.activeElement === dialogo.current)) {
                    event.preventDefault(); ultimo?.focus();
                } else if (!event.shiftKey && document.activeElement === ultimo) { event.preventDefault(); primero?.focus(); }
            }}>
            <div><h2 id="titulo-reserva" className="text-xl font-bold">{reservada ? 'Reserva de' : 'Reservar'} {mesa.nombreVisual}</h2>
                <p className="text-sm text-slate-500">{mesa.seccionNombre} · Capacidad: {mesa.capacidad} personas</p></div>
            {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {reservada ? <>
                {reserva ? <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">
                    <dt className="text-slate-500">A nombre de</dt><dd className="break-words font-semibold">{reserva.nombre}</dd>
                    <dt className="text-slate-500">Teléfono</dt><dd>{reserva.telefono}</dd>
                    <dt className="text-slate-500">Fecha y hora</dt><dd>{new Date(reserva.fechaHora).toLocaleString('es-MX')}</dd>
                    <dt className="text-slate-500">Personas</dt><dd>{reserva.comensales}</dd>
                    {reserva.notas && <><dt className="text-slate-500">Notas</dt><dd className="whitespace-pre-wrap break-words">{reserva.notas}</dd></>}
                </dl> : <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Esta mesa fue marcada como reservada sin datos de contacto. Cancela la reserva para registrar una nueva o abrir la mesa.</p>}
                <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                    <button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">Cerrar</button>
                    <button type="button" className="min-h-11 rounded-lg border border-red-200 px-4 font-semibold text-red-700" onClick={() => {
                        if (window.confirm(`¿Cancelar la reserva de ${mesa.nombreVisual}?`)) ejecutar(() => {
                            useMesaStore.getState().cancelarReservaMesa(mesa.id, reserva?.id);
                            onComplete('Reserva cancelada. La mesa está disponible.');
                        });
                    }}>Cancelar reserva</button>
                    {reserva && <button type="button" className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white" onClick={() => ejecutar(() => {
                        const ocupada = useMesaStore.getState().confirmarLlegadaReserva(mesa.id, reserva.id);
                        onLlegada(ocupada);
                    })}>Confirmar llegada</button>}
                </div>
            </> : <form className="space-y-4" onSubmit={(event) => {
                event.preventDefault(); ejecutar(() => {
                    useMesaStore.getState().reservarMesa(mesa.id, { nombre, telefono, fechaHora, comensales, notas });
                    onComplete(`Reserva registrada para ${mesa.nombreVisual}.`);
                });
            }}>
                <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">La mesa se aparta desde ahora hasta confirmar la llegada o cancelar la reserva.</p>
                <label className="block space-y-1 text-sm font-medium"><span>Nombre del cliente</span><input required maxLength={100} autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} /></label>
                <label className="block space-y-1 text-sm font-medium"><span>Teléfono de contacto</span><input required type="tel" maxLength={30} autoComplete="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} className={campo} /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-sm font-medium"><span>Fecha y hora</span><input required type="datetime-local" min={fechaLocal(new Date())} value={fechaHora} onChange={(e) => setFechaHora(e.target.value)} className={campo} /></label>
                    <label className="block space-y-1 text-sm font-medium"><span>Número de personas</span><input required type="number" min={1} max={mesa.capacidad} value={comensales || ''} onChange={(e) => setComensales(Number(e.target.value))} className={campo} /></label>
                </div>
                <label className="block space-y-1 text-sm font-medium"><span>Notas (opcional)</span><textarea maxLength={500} rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} className={campo} /></label>
                <div className="flex justify-end gap-2 border-t pt-4">
                    <button type="button" onClick={onClose} className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">Cancelar</button>
                    <button type="submit" className="min-h-11 rounded-lg bg-blue-700 px-4 font-semibold text-white">Guardar reserva</button>
                </div>
            </form>}
        </div>
    </div>;
}
