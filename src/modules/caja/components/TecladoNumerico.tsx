interface Props {
    etiqueta: string;
    valor: string;
    sufijo?: string;
    esReferencia?: boolean;
    onTecla: (tecla: string) => void;
    onExacto?: () => void;
}

export function TecladoNumerico({ etiqueta, valor, sufijo = 'MXN', esReferencia = false, onTecla, onExacto }: Props) {
    return (
        <aside aria-label="Teclado numérico de cobro" className="rounded-2xl border border-slate-200 bg-slate-50 p-4 md:sticky md:top-0 md:self-start">
            <p className="text-sm font-semibold text-slate-600">{etiqueta}</p>
            <div className="mt-2 flex min-h-16 items-center justify-between gap-2 rounded-xl bg-white px-3 py-2">
                <output aria-label={`Valor de ${etiqueta}`} className={`min-w-0 break-all font-bold tabular-nums ${esReferencia ? 'text-xl' : 'text-3xl'}`}>{valor || (esReferencia ? 'Sin referencia' : '0')}</output>
                <span className="text-xs font-semibold text-slate-500">{sufijo}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
                {['7', '8', '9', '4', '5', '6', '1', '2', '3', '.', '0', '00'].map((tecla) => (
                    <button key={tecla} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => onTecla(tecla)}
                        aria-label={tecla === '.' ? 'Punto decimal' : tecla === '00' ? 'Doble cero' : tecla}
                        className="min-h-14 touch-manipulation rounded-xl border border-slate-200 bg-white text-2xl font-semibold shadow-sm hover:bg-blue-50 active:bg-blue-100 md:min-h-16">
                        {tecla}
                    </button>
                ))}
                <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => onTecla('LIMPIAR')}
                    className="col-span-2 min-h-12 touch-manipulation rounded-xl bg-slate-200 px-3 font-semibold hover:bg-slate-300">Limpiar</button>
                <button type="button" aria-label="Borrar último dígito" onPointerDown={(e) => e.preventDefault()} onClick={() => onTecla('BORRAR')}
                    className="min-h-12 touch-manipulation rounded-xl bg-slate-200 text-2xl hover:bg-slate-300">⌫</button>
            </div>
            {onExacto && <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={onExacto}
                className="mt-3 min-h-12 w-full touch-manipulation rounded-xl bg-blue-100 px-3 font-semibold text-blue-800 hover:bg-blue-200">Importe exacto</button>}
            <p className="mt-3 text-xs text-slate-500">{esReferencia
                ? 'Los números se capturan en la referencia. Para letras, usa el teclado del dispositivo.'
                : 'Toca un campo de importe o la referencia para capturarlo aquí.'}</p>
        </aside>
    );
}
