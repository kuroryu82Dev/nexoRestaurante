import { useState } from 'react';
import { useInventarioStore } from '../store/inventario.store';
import type { Insumo, Unidad, UnidadBase } from '../types/inventario.types';
import { Numero } from '../../administracion/components/Numero';
import { boton, campo, secundario } from '../../administracion/utils/presentacion';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';
import { Avisos } from '../../administracion/components/Avisos';

export function InsumoForm({ inicial, onGuardado, onCancelar }: {
    inicial: Insumo; onGuardado: (id: string) => void; onCancelar: () => void;
}) {
    const { guardarInsumo } = useInventarioStore();
    const [insumo, setInsumo] = useState<Insumo>(() => structuredClone(inicial));
    const accion = useAccionAdmin();
    return <div className="space-y-4"><Avisos {...accion} /><form className="grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { guardarInsumo(insumo); onGuardado(insumo.id); }); }}>
            <h3 className="text-xl font-bold md:col-span-2">Datos del insumo</h3>
            <label>Nombre<input autoFocus required maxLength={100} className={campo} value={insumo.nombre} onChange={(e) => setInsumo({ ...insumo, nombre: e.target.value })} /></label>
            <label>Código / SKU (opcional)<input maxLength={40} className={campo} placeholder="Ej. CARNE-001" value={insumo.codigo ?? ''} onChange={(e) => setInsumo({ ...insumo, codigo: e.target.value })} /></label>
            <label>Categoría<input required list="categorias-insumos" className={campo} value={insumo.categoria} onChange={(e) => setInsumo({ ...insumo, categoria: e.target.value })} /><datalist id="categorias-insumos">{['Verduras', 'Carnes', 'Bebidas', 'Vinos', 'Desechables', 'Abarrotes', 'Otros'].map((c) => <option key={c}>{c}</option>)}</datalist></label>
            <label>Unidad base de inventario<select className={campo} value={insumo.unidadBase} onChange={(e) => { const base = e.target.value as UnidadBase; setInsumo({ ...insumo, unidadBase: base, unidadCompra: base, medidaCopa: undefined }); }}><option value="G">Gramos (g)</option><option value="ML">Mililitros (ml)</option><option value="PZA">Piezas</option></select></label>
            <label>Presentación de compra<input required maxLength={60} className={campo} placeholder="Bolsa, botella, caja…" value={insumo.presentacionCompra} onChange={(e) => setInsumo({ ...insumo, presentacionCompra: e.target.value })} /></label>
            <Numero label="Contenido de una presentación" min={0.001} value={insumo.contenidoCompra} onChange={(n) => setInsumo({ ...insumo, contenidoCompra: n })} />
            <label>Unidad del contenido<select className={campo} value={insumo.unidadCompra} onChange={(e) => setInsumo({ ...insumo, unidadCompra: e.target.value as Unidad })}>{(insumo.unidadBase === 'G' ? ['G', 'KG'] : insumo.unidadBase === 'ML' ? ['ML', 'L'] : ['PZA']).map((u) => <option key={u}>{u}</option>)}</select></label>
            <Numero label="Costo de referencia de una presentación ($)" step="0.01" value={insumo.costoReferencia} onChange={(n) => setInsumo({ ...insumo, costoReferencia: n })} />
            <Numero label="Rendimiento aprovechable (%)" min={0.01} max={100} value={insumo.rendimientoPorcentaje} onChange={(n) => setInsumo({ ...insumo, rendimientoPorcentaje: n })} />
            <Numero label={`Existencia mínima (${insumo.unidadBase})`} value={insumo.minimo} onChange={(n) => setInsumo({ ...insumo, minimo: n })} />
            {insumo.unidadBase === 'ML' && <div><label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={insumo.medidaCopa !== undefined} onChange={(e) => setInsumo({ ...insumo, medidaCopa: e.target.checked ? 150 : undefined })} />Control por copa</label>{insumo.medidaCopa !== undefined && <Numero label="Medida de la copa (ml)" min={1} value={insumo.medidaCopa} onChange={(n) => setInsumo({ ...insumo, medidaCopa: n })} />}</div>}
            <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={insumo.activo} onChange={(e) => setInsumo({ ...insumo, activo: e.target.checked })} />Insumo activo</label>
            <p className="text-sm text-slate-500 md:col-span-2">Las compras actualizan el costo promedio ponderado. El costo de referencia se usa antes del primer movimiento. La receta indica cantidades aprovechables; el rendimiento calcula el consumo bruto sin registrar dos veces la merma de limpieza. Para vender vino por copa, vincula una receta con los ml de cada copa; para botella completa, una receta con todo su contenido.</p>
            <div className="flex gap-3 md:col-span-2"><button className={boton}>Guardar insumo</button><button type="button" className={secundario} onClick={onCancelar}>Cancelar</button></div>
        </form>
</div>;
}
