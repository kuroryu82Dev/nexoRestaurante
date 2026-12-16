import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

export function DocumentoImprimible({ titulo, children, onClose }: { titulo: string; children: ReactNode; onClose: () => void }) {
    return createPortal(<div id="pos-documento" className="fixed inset-0 z-[100] overflow-y-auto bg-black/60 p-4" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
        <section role="dialog" aria-modal="true" aria-label={titulo} className="mx-auto max-w-lg rounded-2xl bg-white p-6 text-slate-950">
            <div className="no-imprimir mb-5 flex gap-3">
                <button autoFocus type="button" onClick={() => window.print()} className="min-h-11 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white">Imprimir</button>
                <button type="button" onClick={onClose} className="min-h-11 rounded-xl bg-slate-100 px-4 py-2">Cerrar</button>
            </div>
            {children}
        </section>
    </div>, document.body);
}
