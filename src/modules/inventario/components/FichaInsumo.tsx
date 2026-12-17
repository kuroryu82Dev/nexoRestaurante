import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useInventarioStore, saldoInsumo } from '../store/inventario.store';
import type { Insumo, OperacionInsumo } from '../types/inventario.types';
import { contenidoBase } from '../utils/costos';
import { InsumoForm } from './InsumoForm';
import { boton, moneda, numero, secundario } from '../../administracion/utils/presentacion';

interface Props {
    insumoId: string;
    nuevo?: Insumo;
    puedeEditar: boolean;
    verCostos: boolean;
    operaciones: OperacionInsumo[];
    onOperacion: (operacion: OperacionInsumo, insumoId: string) => void;
    onCerrar: () => void;
}

export function FichaInsumo({ insumoId, nuevo, puedeEditar, verCostos, operaciones, onOperacion, onCerrar }: Props) {
    const { insumos, movimientos } = useInventarioStore();
    const guardado = insumos.find((i) => i.id === insumoId);
    const insumo = guardado ?? nuevo;
    const [editando, setEditando] = useState(Boolean(nuevo));
    const dialogo = useRef<HTMLDialogElement>(null);
    const titulo = useId();
    useEffect(() => {
        const elemento = dialogo.current;
        const origen = document.activeElement;
        if (!elemento) return;
        elemento.showModal();
        return () => { elemento.close(); if (origen instanceof HTMLElement && origen.isConnected) origen.focus(); };
    }, []);
    if (!insumo) return null;
    const saldo = saldoInsumo(insumo, movimientos);
    const ultimos = movimientos.filter((m) => m.insumoId === insumoId).slice(-5).reverse();
    const factor = insumo.unidadBase === 'PZA' ? 1 : 1000;
    const operar = (operacion: OperacionInsumo) => { onOperacion(operacion, insumo.id); onCerrar(); };

    return <dialog ref={dialogo} aria-labelledby={titulo}
        className="fixed inset-y-0 left-auto right-0 m-0 ml-auto h-dvh max-h-none w-full max-w-2xl overflow-y-auto bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/50"
        onCancel={(event) => { event.preventDefault(); onCerrar(); }}
        onClick={(event) => {
            if (event.target !== event.currentTarget) return;
            const rect = event.currentTarget.getBoundingClientRect();
            if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onCerrar();
        }}>
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white p-5">
            <div><h2 id={titulo} className="break-words text-2xl font-bold">{!guardado ? 'Nuevo insumo' : insumo.nombre}</h2><p className="mt-1 text-sm text-slate-500">{editando ? 'Captura y configuración' : `${insumo.categoria} · ${insumo.activo ? 'Activo' : 'Inactivo'}`}</p></div>
            <button type="button" autoFocus={!nuevo} aria-label="Cerrar ficha del insumo" onClick={onCerrar} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-slate-100"><X size={22} /></button>
        </header>
        <div className="space-y-6 p-5">
            {editando && puedeEditar ? <InsumoForm inicial={insumo} onGuardado={() => setEditando(false)} onCancelar={() => guardado ? setEditando(false) : onCerrar()} /> : <>
                <div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-blue-50 p-4"><p className="text-sm text-slate-500">Existencia teórica</p><p className="text-2xl font-bold">{numero(saldo.existencia)} {insumo.unidadBase}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-sm text-slate-500">Mínimo</p><p className="text-2xl font-bold">{numero(insumo.minimo)} {insumo.unidadBase}</p></div></div>
                <dl className="grid grid-cols-2 gap-4"><div><dt className="text-sm text-slate-500">Código / SKU</dt><dd className="break-words font-semibold">{insumo.codigo || 'Sin código'}</dd></div><div><dt className="text-sm text-slate-500">Rendimiento aprovechable</dt><dd className="font-semibold">{numero(insumo.rendimientoPorcentaje)}%</dd></div><div className="col-span-2"><dt className="text-sm text-slate-500">Presentación de compra</dt><dd className="font-semibold">{insumo.presentacionCompra} de {numero(insumo.contenidoCompra)} {insumo.unidadCompra}</dd></div></dl>
                {verCostos && <div className="space-y-2 rounded-xl bg-green-50 p-4"><p>Costo promedio: <strong>{moneda(saldo.costoPromedio * factor)} / {insumo.unidadBase === 'G' ? 'kg' : insumo.unidadBase === 'ML' ? 'L' : 'pieza'}</strong></p><p>Valor en inventario: {moneda(saldo.existencia * saldo.costoPromedio)}</p><p className="text-sm text-slate-600">Referencia por presentación: {moneda(insumo.costoReferencia)}</p></div>}
                {insumo.medidaCopa && <div className="space-y-2 rounded-xl bg-blue-50 p-4"><h3 className="font-bold">Control por botella y copa</h3><p>{numero(contenidoBase(insumo) / insumo.medidaCopa)} copas de {numero(insumo.medidaCopa)} ml por presentación.</p><p>{numero(saldo.existencia / contenidoBase(insumo))} botellas equivalentes · {Math.floor(saldo.existencia / insumo.medidaCopa)} copas completas disponibles.</p></div>}
                <div className="flex flex-wrap gap-3">{puedeEditar && <button type="button" className={boton} onClick={() => setEditando(true)}>Editar insumo</button>}
                    {insumo.activo && operaciones.includes('COMPRA') && <button type="button" className={secundario} onClick={() => operar('COMPRA')}>Registrar compra</button>}
                    {operaciones.includes('MERMA') && <button type="button" className={secundario} onClick={() => operar('MERMA')}>Registrar merma</button>}
                    {operaciones.includes('CONTEO') && <button type="button" className={secundario} onClick={() => operar('CONTEO')}>Contar insumo</button>}
                </div>
                <section className="space-y-3 border-t border-slate-200 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg font-bold">Últimos 5 movimientos</h3><button type="button" className={secundario} onClick={() => operar('HISTORIAL')}>Ver historial completo</button></div>
                    {!ultimos.length && <p className="text-sm text-slate-500">Sin movimientos registrados.</p>}
                    {ultimos.map((m) => <article key={m.id} className="space-y-1 rounded-xl border border-slate-200 p-3"><div className="flex justify-between gap-3"><p className="font-semibold">{m.tipo}</p><p className="font-semibold">{m.cantidad > 0 ? '+' : ''}{numero(m.cantidad)} {insumo.unidadBase}</p></div><p className="text-xs text-slate-500">{new Date(m.fecha).toLocaleString('es-MX')} · {m.usuarioNombre}</p><p className="break-words text-sm">{m.motivo}</p><p className="text-sm">Saldo: {numero(m.saldoPosterior)} {insumo.unidadBase}{verCostos ? ` · Costo: ${moneda(m.costoMovimiento)}` : ''}</p></article>)}
                </section>
            </>}
        </div>
    </dialog>;
}
