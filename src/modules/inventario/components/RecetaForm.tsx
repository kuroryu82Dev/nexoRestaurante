import { useState } from 'react';
import { useInventarioStore, saldoInsumo } from '../store/inventario.store';
import { useCatalogoStore } from '../../catalogo/store/catalogo.store';
import type { Ingrediente, Receta, Unidad } from '../types/inventario.types';
import { agruparDesglose, convertir, desglosarReceta, unidadBase } from '../utils/costos';
import { Numero } from '../../administracion/components/Numero';
import { boton, campo, moneda, numero, secundario } from '../../administracion/utils/presentacion';

export function RecetaForm({ inicial, onGuardar, onCancelar }: { inicial: Receta; onGuardar: (receta: Receta) => void; onCancelar: () => void }) {
    const { recetas, insumos, movimientos } = useInventarioStore();
    const { productos, modificadores } = useCatalogoStore();
    const [receta, setReceta] = useState<Receta>(() => structuredClone(inicial));
    const preparaciones = recetas.filter((r) => r.id !== receta.id && r.destino === 'PREPARACION' && r.activa);
    const ingredientesActivos = insumos.filter((i) => i.activo);
    let calculo: { costo: number; lote: number; sugerido: number } | null = null;
    let aviso = '';
    try {
        if (receta.ingredientes.length) {
            const temporal = [...recetas.filter((r) => r.id !== receta.id), { ...receta, activa: true }];
            const partes = agruparDesglose(desglosarReceta(receta.id, 1, temporal, insumos));
            const costo = partes.reduce((s, p) => s + p.cantidad * saldoInsumo(insumos.find((i) => i.id === p.insumoId)!, movimientos).costoPromedio, 0);
            calculo = { costo, lote: costo * convertir(receta.rendimiento, receta.unidadRendimiento, unidadBase(receta.unidadRendimiento)), sugerido: costo / (receta.costoObjetivoPorcentaje / 100) };
        }
    } catch (e) { aviso = e instanceof Error ? e.message : 'Revisa los ingredientes.'; }
    const actualizar = (index: number, cambio: Partial<Ingrediente>) => setReceta({ ...receta, ingredientes: receta.ingredientes.map((i, n) => n === index ? { ...i, ...cambio } : i) });
    return <form className="space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); onGuardar(receta); }}>
        <h2 className="text-xl font-bold">Receta y rendimiento</h2>
        <div className="grid gap-4 md:grid-cols-2">
            <label>Nombre de receta<input autoFocus required maxLength={100} className={campo} value={receta.nombre} onChange={(e) => setReceta({ ...receta, nombre: e.target.value })} /></label>
            <label>Uso de la receta<select className={campo} value={receta.destino} onChange={(e) => { const destino = e.target.value as Receta['destino']; setReceta({ ...receta, destino, destinoId: '', unidadRendimiento: destino === 'PREPARACION' ? receta.unidadRendimiento : 'PZA' }); }}><option value="PRODUCTO">Producto del menú</option><option value="MODIFICADOR">Modificador / extra</option><option value="PREPARACION">Preparación intermedia</option></select></label>
            {receta.destino !== 'PREPARACION' && <label>Vincular con<select required className={campo} value={receta.destinoId} onChange={(e) => setReceta({ ...receta, destinoId: e.target.value })}><option value="">Selecciona</option>{(receta.destino === 'PRODUCTO' ? productos : modificadores).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}</select></label>}
            <Numero label="Cantidad que rinde esta receta" min={0.001} value={receta.rendimiento} onChange={(n) => setReceta({ ...receta, rendimiento: n })} />
            <label>Unidad del rendimiento<select className={campo} value={receta.unidadRendimiento} onChange={(e) => setReceta({ ...receta, unidadRendimiento: e.target.value as Unidad })}>{(receta.destino === 'PREPARACION' ? ['G', 'KG', 'ML', 'L', 'PZA'] : ['PZA']).map((u) => <option key={u} value={u}>{u === 'PZA' ? 'Piezas / porciones' : u}</option>)}</select></label>
            <Numero label="Costo objetivo de ingredientes (%)" min={0.01} max={99.99} value={receta.costoObjetivoPorcentaje} onChange={(n) => setReceta({ ...receta, costoObjetivoPorcentaje: n })} />
        </div>
        <h3 className="font-bold">Ingredientes para todo el rendimiento indicado</h3><p className="text-sm text-slate-500">Captura cantidades aprovechables. El rendimiento de cada insumo calcula cuánto producto bruto se consume. Las preparaciones intermedias se desglosan en sus ingredientes al producir el platillo.</p>
        {receta.ingredientes.map((ingrediente, index) => {
            const base = ingrediente.tipo === 'INSUMO' ? insumos.find((i) => i.id === ingrediente.referenciaId)?.unidadBase : unidadBase(preparaciones.find((r) => r.id === ingrediente.referenciaId)?.unidadRendimiento ?? 'PZA');
            const unidades = base === 'G' ? ['G', 'KG'] : base === 'ML' ? ['ML', 'L'] : ['PZA'];
            return <fieldset key={index} className="grid items-end gap-3 rounded-xl bg-slate-50 p-3 lg:grid-cols-[1fr_2fr_1fr_1fr_auto]">
                <label>Tipo<select className={campo} value={ingrediente.tipo} onChange={(e) => actualizar(index, { tipo: e.target.value as Ingrediente['tipo'], referenciaId: '', unidad: 'PZA' })}><option value="INSUMO">Insumo</option><option value="RECETA">Preparación</option></select></label>
                <label>Ingrediente<select required className={campo} value={ingrediente.referenciaId} onChange={(e) => { const referenciaId = e.target.value; const unidad = ingrediente.tipo === 'INSUMO' ? insumos.find((i) => i.id === referenciaId)?.unidadBase ?? 'PZA' : unidadBase(preparaciones.find((r) => r.id === referenciaId)?.unidadRendimiento ?? 'PZA'); actualizar(index, { referenciaId, unidad }); }}><option value="">Selecciona</option>{(ingrediente.tipo === 'INSUMO' ? ingredientesActivos : preparaciones).map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}</select></label>
                <Numero label="Cantidad" min={0.001} value={ingrediente.cantidad} onChange={(n) => actualizar(index, { cantidad: n })} />
                <label>Unidad<select className={campo} value={ingrediente.unidad} onChange={(e) => actualizar(index, { unidad: e.target.value as Unidad })}>{unidades.map((u) => <option key={u}>{u}</option>)}</select></label>
                <button type="button" className={secundario} onClick={() => setReceta({ ...receta, ingredientes: receta.ingredientes.filter((_, i) => i !== index) })}>Quitar</button>
            </fieldset>;
        })}
        <button type="button" className={secundario} onClick={() => setReceta({ ...receta, ingredientes: [...receta.ingredientes, { tipo: 'INSUMO', referenciaId: '', cantidad: 1, unidad: 'PZA' }] })}>Agregar ingrediente</button>
        <label className="block">Instrucciones<textarea maxLength={5000} className={campo} value={receta.instrucciones} onChange={(e) => setReceta({ ...receta, instrucciones: e.target.value })} /></label>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={receta.activa} onChange={(e) => setReceta({ ...receta, activa: e.target.checked })} />Receta activa</label>
        {aviso && <p className="rounded-xl bg-amber-50 p-3 text-amber-800">{aviso}</p>}
        {calculo && Number.isFinite(calculo.sugerido) && <div className="space-y-2 rounded-xl bg-green-50 p-4"><p>Costo de toda la receta: <strong>{moneda(calculo.lote)}</strong></p><p>Costo por {receta.destino === 'PREPARACION' ? unidadBase(receta.unidadRendimiento) : 'porción'}: {receta.destino === 'PREPARACION' ? numero(calculo.costo) : moneda(calculo.costo)}</p>{receta.destino !== 'PREPARACION' && <p className="font-bold">Precio sugerido por porción: {moneda(calculo.sugerido)}</p>}</div>}
        <div className="flex flex-wrap gap-3"><button className={boton}>Guardar receta</button><button type="button" className={secundario} onClick={onCancelar}>Cancelar</button></div>
    </form>;
}
