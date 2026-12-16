import { useState } from 'react';
import { useInventarioStore, saldoInsumo } from '../store/inventario.store';
import type { Insumo, Unidad, UnidadBase } from '../types/inventario.types';
import { contenidoBase } from '../utils/costos';
import { Numero } from '../../administracion/components/Numero';
import { boton, campo, moneda, numero, secundario } from '../../administracion/utils/presentacion';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';
import { Avisos } from '../../administracion/components/Avisos';

export function InsumosPanel({ puedeEditar, verCostos }: { puedeEditar: boolean; verCostos: boolean }) {
    const { insumos, movimientos, guardarInsumo } = useInventarioStore();
    const [insumo, setInsumo] = useState<Insumo | null>(null);
    const [busqueda, setBusqueda] = useState('');
    const accion = useAccionAdmin();
    const valorInventario = insumos.reduce((s, i) => { const saldo = saldoInsumo(i, movimientos); return s + saldo.existencia * saldo.costoPromedio; }, 0);
    return <div className="space-y-4"><Avisos {...accion} />
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Insumos y existencias</h2>{verCostos && <p className="mt-1 text-slate-500">Valor teórico: {moneda(valorInventario)}</p>}</div>
            {puedeEditar && <button className={boton} onClick={() => setInsumo({ id: crypto.randomUUID(), nombre: '', categoria: 'Otros', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 0, rendimientoPorcentaje: 100, minimo: 0, activo: true })}>Nuevo insumo</button>}
        </div>
        {insumo && <form className="grid max-w-4xl gap-4 rounded-2xl bg-white p-5 shadow md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); accion.ejecutar(() => { guardarInsumo(insumo); setInsumo(null); }); }}>
            <h3 className="text-xl font-bold md:col-span-2">Datos del insumo</h3>
            <label>Nombre<input autoFocus required maxLength={100} className={campo} value={insumo.nombre} onChange={(e) => setInsumo({ ...insumo, nombre: e.target.value })} /></label>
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
            <div className="flex gap-3 md:col-span-2"><button className={boton}>Guardar insumo</button><button type="button" className={secundario} onClick={() => setInsumo(null)}>Cancelar</button></div>
        </form>}
        <label className="block max-w-md">Buscar insumo<input className={campo} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></label>
        {!insumos.length && <p className="rounded-xl bg-white p-6 text-slate-500">Registra tus insumos y después captura una compra o un conteo inicial.</p>}
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">{insumos.filter((i) => `${i.nombre} ${i.categoria}`.toLowerCase().includes(busqueda.toLowerCase())).map((i) => {
            const saldo = saldoInsumo(i, movimientos); const factor = i.unidadBase === 'PZA' ? 1 : 1000;
            return <article key={i.id} className="space-y-2 rounded-2xl bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-2"><h3 className="text-xl font-bold">{i.nombre}</h3><span className={`rounded-full px-2 py-1 text-xs ${!i.activo ? 'bg-slate-100' : saldo.existencia <= i.minimo ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'}`}>{!i.activo ? 'Inactivo' : saldo.existencia <= i.minimo ? 'Existencia baja' : 'Disponible'}</span></div>
                <p className="text-sm text-slate-500">{i.categoria} · {i.presentacionCompra} de {numero(i.contenidoCompra)} {i.unidadCompra}</p>
                <p className="text-2xl font-bold">{numero(saldo.existencia)} {i.unidadBase}</p>
                {verCostos && <p className="text-sm">Costo promedio: {moneda(saldo.costoPromedio * factor)} / {i.unidadBase === 'G' ? 'kg' : i.unidadBase === 'ML' ? 'L' : 'pieza'}</p>}
                {i.medidaCopa && <p className="rounded-lg bg-blue-50 p-2 text-sm">{numero(contenidoBase(i) / i.medidaCopa)} copas de {i.medidaCopa} ml por presentación.<br />Existencia: {numero(saldo.existencia / contenidoBase(i))} botellas equivalentes; {Math.floor(saldo.existencia / i.medidaCopa)} copas completas.</p>}
                {puedeEditar && <button className={secundario} onClick={() => setInsumo({ ...i })}>Editar insumo</button>}
            </article>;
        })}</div>
    </div>;
}
