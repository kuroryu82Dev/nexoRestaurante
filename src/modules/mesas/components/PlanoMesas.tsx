import { useRef, useState, type PointerEvent } from 'react';
import type { Mesa } from '../types/mesa.types';
import { PLANO_ALTO, PLANO_ANCHO } from '../utils/plano';

interface Props {
    mesas: Mesa[];
    seleccionadaId?: string;
    editando?: boolean;
    bloqueadas?: Set<string>;
    onSeleccionar: (mesa: Mesa) => void;
    onMover?: (mesa: Mesa, posicion: Mesa['posicion']) => void;
}

const colores = {
    LIBRE: 'border-green-500 bg-green-50 text-green-900',
    OCUPADA: 'border-amber-500 bg-amber-50 text-amber-900',
    CUENTA: 'border-red-500 bg-red-50 text-red-900',
    RESERVADA: 'border-blue-500 bg-blue-50 text-blue-900',
};

export function PlanoMesas({ mesas, seleccionadaId, editando, bloqueadas, onSeleccionar, onMover }: Props) {
    const tablero = useRef<HTMLDivElement>(null);
    const arrastre = useRef<{ mesa: Mesa; pointerId: number; inicioX: number; inicioY: number; x: number; y: number; movida: boolean } | null>(null);
    const ignorarClick = useRef(false);
    const [vistaPrevia, setVistaPrevia] = useState<{ id: string; x: number; y: number } | null>(null);

    const mover = (event: PointerEvent<HTMLButtonElement>) => {
        const actual = arrastre.current;
        if (!actual || actual.pointerId !== event.pointerId || !tablero.current) return;
        const escala = PLANO_ANCHO / tablero.current.getBoundingClientRect().width;
        const dx = (event.clientX - actual.inicioX) * escala;
        const dy = (event.clientY - actual.inicioY) * escala;
        if (!actual.movida && Math.abs(dx) + Math.abs(dy) < 5) return;
        actual.movida = true;
        actual.x = Math.max(0, Math.min(PLANO_ANCHO - actual.mesa.dimension.width, Math.round((actual.mesa.posicion.x + dx) / 10) * 10));
        actual.y = Math.max(0, Math.min(PLANO_ALTO - actual.mesa.dimension.height, Math.round((actual.mesa.posicion.y + dy) / 10) * 10));
        setVistaPrevia({ id: actual.mesa.id, x: actual.x, y: actual.y });
    };

    return <div className="overflow-x-auto rounded-2xl border border-slate-300 bg-white p-2">
        <div ref={tablero} role="group" aria-label={editando ? 'Editor del plano de mesas' : 'Plano de mesas'}
            className="relative w-full min-w-[720px] max-w-[1000px] rounded-xl bg-slate-50"
            style={{ aspectRatio: `${PLANO_ANCHO} / ${PLANO_ALTO}`, backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            {mesas.map((mesa) => {
                const posicion = vistaPrevia?.id === mesa.id ? vistaPrevia : mesa.posicion;
                const puedeMover = Boolean(onMover && mesa.estado === 'LIBRE' && !bloqueadas?.has(mesa.id));
                return <button key={mesa.id} type="button"
                    aria-label={`${mesa.nombreVisual}, capacidad ${mesa.capacidad}, ${mesa.estado}${puedeMover ? '. Arrastra o usa las flechas para mover.' : ''}`}
                    aria-pressed={editando ? seleccionadaId === mesa.id : undefined}
                    className={`absolute flex flex-col items-center justify-center overflow-hidden border-2 p-1 text-center text-xs font-semibold shadow-sm focus-visible:outline-4 focus-visible:outline-blue-600 ${colores[mesa.estado]} ${seleccionadaId === mesa.id ? 'ring-4 ring-blue-500 ring-offset-2' : ''} ${puedeMover ? 'cursor-grab active:cursor-grabbing' : ''}`}
                    style={{ left: `${posicion.x / PLANO_ANCHO * 100}%`, top: `${posicion.y / PLANO_ALTO * 100}%`,
                        width: `${mesa.dimension.width / PLANO_ANCHO * 100}%`, height: `${mesa.dimension.height / PLANO_ALTO * 100}%`,
                        borderRadius: mesa.forma === 'REDONDA' ? '50%' : '12px', touchAction: puedeMover ? 'none' : 'auto' }}
                    onClick={() => { if (!ignorarClick.current) onSeleccionar(mesa); ignorarClick.current = false; }}
                    onPointerDown={(event) => {
                        ignorarClick.current = false;
                        if (!puedeMover || event.button !== 0) return;
                        onSeleccionar(mesa);
                        event.currentTarget.setPointerCapture(event.pointerId);
                        arrastre.current = { mesa, pointerId: event.pointerId, inicioX: event.clientX, inicioY: event.clientY, x: mesa.posicion.x, y: mesa.posicion.y, movida: false };
                    }}
                    onPointerMove={mover}
                    onPointerUp={(event) => {
                        const actual = arrastre.current;
                        if (!actual || actual.pointerId !== event.pointerId) return;
                        ignorarClick.current = actual.movida;
                        arrastre.current = null;
                        setVistaPrevia(null);
                        if (actual.movida) onMover?.(mesa, { x: actual.x, y: actual.y });
                    }}
                    onPointerCancel={() => { arrastre.current = null; setVistaPrevia(null); }}
                    onKeyDown={(event) => {
                        if (!puedeMover || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
                        event.preventDefault();
                        const paso = event.shiftKey ? 50 : 10;
                        const x = mesa.posicion.x + (event.key === 'ArrowLeft' ? -paso : event.key === 'ArrowRight' ? paso : 0);
                        const y = mesa.posicion.y + (event.key === 'ArrowUp' ? -paso : event.key === 'ArrowDown' ? paso : 0);
                        onMover?.(mesa, { x: Math.max(0, Math.min(PLANO_ANCHO - mesa.dimension.width, x)), y: Math.max(0, Math.min(PLANO_ALTO - mesa.dimension.height, y)) });
                    }}>
                    <span className="max-w-full break-words">{mesa.nombreVisual}</span>
                    <span className="mt-1 text-[10px] font-normal">{mesa.capacidad} lugares</span>
                    {!editando && mesa.estado === 'RESERVADA' && <span className="max-w-full truncate text-[10px]">Reservada{mesa.reserva ? ` · ${mesa.reserva.nombre}` : ''}</span>}
                    {!editando && <span className="text-[10px]">${mesa.total.toFixed(2)}</span>}
                    {editando && !puedeMover && <span className="text-[10px]">{!onMover ? 'Área inactiva' : mesa.estado === 'RESERVADA' ? 'Reservada' : 'En servicio'}</span>}
                </button>;
            })}
            {!mesas.length && <p className="absolute inset-0 flex items-center justify-center text-slate-500">Esta área todavía no tiene mesas.</p>}
        </div>
    </div>;
}
