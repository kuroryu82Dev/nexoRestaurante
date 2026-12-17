import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useInventarioStore } from '../store/inventario.store';
import { useCatalogoStore } from '../../catalogo/store/catalogo.store';
import { numero, secundario } from '../../administracion/utils/presentacion';
import type { Unidad } from '../types/inventario.types';

const unidades: Record<Unidad, string> = { G: 'g', KG: 'kg', ML: 'ml', L: 'L', PZA: 'pza' };

function ImagenProducto({ src, nombre }: { src: string; nombre: string }) {
    const [fallo, setFallo] = useState(false);
    return fallo ? <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No se pudo cargar la imagen del producto.</p>
        : <img src={src} alt={nombre} referrerPolicy="no-referrer" decoding="async" onError={() => setFallo(true)} className="max-h-72 w-full rounded-2xl bg-slate-50 object-contain" />;
}

export function VerRecetaModal({ recetaId, onCerrar }: { recetaId: string; onCerrar: () => void }) {
    const { recetas, insumos } = useInventarioStore();
    const { productos, modificadores } = useCatalogoStore();
    const receta = recetas.find((r) => r.id === recetaId);
    const dialogo = useRef<HTMLDialogElement>(null);
    const tituloId = useId();

    useEffect(() => {
        const elemento = dialogo.current;
        const origen = document.activeElement;
        if (!elemento) return;
        elemento.showModal();
        return () => {
            elemento.close();
            if (origen instanceof HTMLElement && origen.isConnected) origen.focus();
        };
    }, []);

    if (!receta) return null;
    const producto = receta.destino === 'PRODUCTO' ? productos.find((p) => p.id === receta.destinoId) : undefined;
    const vinculado = producto?.nombre ?? (receta.destino === 'MODIFICADOR' ? modificadores.find((m) => m.id === receta.destinoId)?.nombre : 'Preparación intermedia');

    return <dialog ref={dialogo} aria-labelledby={tituloId}
        className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/60"
        onCancel={(event) => { event.preventDefault(); onCerrar(); }}
        onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onCerrar();
        }}>
        <div className="space-y-6 p-5 md:p-7">
            <header className="flex items-start justify-between gap-4">
                <div><h2 id={tituloId} className="break-words text-2xl font-bold">{receta.nombre}</h2>
                    {vinculado && <p className="mt-1 text-slate-500">{vinculado}</p>}
                    <p className="mt-2 text-sm font-semibold">Rinde {numero(receta.rendimiento)} {receta.unidadRendimiento === 'PZA' ? 'piezas / porciones' : unidades[receta.unidadRendimiento]}</p>
                </div>
                <button type="button" autoFocus aria-label="Cerrar receta" onClick={onCerrar} className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200"><X size={22} /></button>
            </header>
            {producto?.imagenUrl && <ImagenProducto key={producto.imagenUrl} src={producto.imagenUrl} nombre={producto.nombre} />}
            <section aria-labelledby={`${tituloId}-ingredientes`}>
                <h3 id={`${tituloId}-ingredientes`} className="text-lg font-bold">Ingredientes</h3>
                <p className="mt-1 text-sm text-slate-500">Cantidades para el rendimiento completo de esta receta.</p>
                <ul className="mt-3 divide-y divide-slate-200">
                    {receta.ingredientes.map((ingrediente, index) => {
                        const nombre = ingrediente.tipo === 'INSUMO'
                            ? insumos.find((i) => i.id === ingrediente.referenciaId)?.nombre
                            : recetas.find((r) => r.id === ingrediente.referenciaId)?.nombre;
                        return <li key={index} className="flex items-start justify-between gap-4 py-3">
                            <span className="min-w-0 break-words">{nombre ?? 'Ingrediente no disponible'}{ingrediente.tipo === 'RECETA' && <span className="ml-2 text-sm text-slate-500">(preparación)</span>}</span>
                            <span className="shrink-0 font-semibold">{numero(ingrediente.cantidad)} {unidades[ingrediente.unidad]}</span>
                        </li>;
                    })}
                </ul>
            </section>
            <section aria-labelledby={`${tituloId}-preparacion`} className="border-t border-slate-200 pt-5">
                <h3 id={`${tituloId}-preparacion`} className="text-lg font-bold">Preparación</h3>
                <p className="mt-3 whitespace-pre-wrap break-words leading-relaxed text-slate-700">{receta.instrucciones.trim() || 'Todavía no se han capturado instrucciones de preparación.'}</p>
            </section>
            <footer className="flex justify-end border-t border-slate-200 pt-4"><button type="button" onClick={onCerrar} className={secundario}>Cerrar</button></footer>
        </div>
    </dialog>;
}
