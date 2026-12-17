import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ClipboardList, PackageMinus, ShoppingCart } from 'lucide-react';
import { useInventarioStore } from '../store/inventario.store';
import type { Insumo, OperacionInsumo } from '../types/inventario.types';
import { normalizarBusqueda, resumirInsumos, unidadesInventario } from '../utils/listadoInsumos';
import { FichaInsumo } from './FichaInsumo';
import { boton, campo, moneda, numero, secundario } from '../../administracion/utils/presentacion';

type Orden = 'nombre' | 'categoria' | 'existencia';
type Estado = 'TODOS' | 'NORMAL' | 'BAJO' | 'AGOTADO';
type Actividad = 'ACTIVOS' | 'INACTIVOS' | 'TODOS';
const etiquetas: Record<string, string> = { NORMAL: 'Normal', BAJO: 'Existencia baja', AGOTADO: 'Agotado', INACTIVO: 'Inactivo' };
const colores: Record<string, string> = { NORMAL: 'bg-green-100 text-green-800', BAJO: 'bg-amber-100 text-amber-900', AGOTADO: 'bg-red-100 text-red-800', INACTIVO: 'bg-slate-100 text-slate-600' };
const comparar = new Intl.Collator('es-MX', { numeric: true, sensitivity: 'base' });

interface Props {
    puedeEditar: boolean;
    verCostos: boolean;
    operaciones: OperacionInsumo[];
    onOperacion: (operacion: OperacionInsumo, insumoId: string) => void;
}

export function InsumosPanel({ puedeEditar, verCostos, operaciones, onOperacion }: Props) {
    const { insumos, movimientos } = useInventarioStore();
    const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
    const [nuevo, setNuevo] = useState<Insumo | undefined>();
    const [busqueda, setBusqueda] = useState('');
    const [categoria, setCategoria] = useState('');
    const [estado, setEstado] = useState<Estado>('TODOS');
    const [actividad, setActividad] = useState<Actividad>('ACTIVOS');
    const [orden, setOrden] = useState<{ campo: Orden; ascendente: boolean }>({ campo: 'nombre', ascendente: true });
    const [pagina, setPagina] = useState(1);
    const [porPagina, setPorPagina] = useState(25);
    const [mostrarCostos, setMostrarCostos] = useState(false);
    const filas = useMemo(() => resumirInsumos(insumos, movimientos), [insumos, movimientos]);
    const categorias = useMemo(() => [...new Set(insumos.map((i) => i.categoria))].sort(comparar.compare), [insumos]);
    const filtradas = useMemo(() => {
        const texto = normalizarBusqueda(busqueda);
        return filas.filter(({ insumo, estado: estadoFila }) =>
            (!texto || normalizarBusqueda(`${insumo.nombre} ${insumo.codigo ?? ''} ${insumo.categoria}`).includes(texto))
            && (!categoria || insumo.categoria === categoria)
            && (actividad === 'TODOS' || insumo.activo === (actividad === 'ACTIVOS'))
            && (estado === 'TODOS' || estado === estadoFila))
            .sort((a, b) => {
                let resultado: number;
                if (orden.campo === 'existencia') {
                    // Agrupa magnitudes compatibles antes de comparar cantidades.
                    resultado = comparar.compare(a.insumo.unidadBase, b.insumo.unidadBase) || a.existencia - b.existencia;
                } else resultado = comparar.compare(a.insumo[orden.campo], b.insumo[orden.campo]);
                return (resultado || comparar.compare(a.insumo.nombre, b.insumo.nombre) || comparar.compare(a.insumo.id, b.insumo.id)) * (orden.ascendente ? 1 : -1);
            });
    }, [filas, busqueda, categoria, actividad, estado, orden]);
    const totalPaginas = Math.max(1, Math.ceil(filtradas.length / porPagina));
    const paginaActual = Math.min(pagina, totalPaginas);
    const inicio = (paginaActual - 1) * porPagina;
    const visibles = filtradas.slice(inicio, inicio + porPagina);
    const columnaCostos = verCostos && mostrarCostos;
    const valorInventario = filas.reduce((s, f) => s + f.existencia * f.costoPromedio, 0);
    const ordenar = (columna: Orden) => { setOrden({ campo: columna, ascendente: orden.campo === columna ? !orden.ascendente : true }); setPagina(1); };
    const indicador = (columna: Orden) => orden.campo !== columna ? <ArrowUpDown size={15} /> : orden.ascendente ? <ArrowUp size={15} /> : <ArrowDown size={15} />;
    const limpiar = () => { setBusqueda(''); setCategoria(''); setEstado('TODOS'); setActividad('ACTIVOS'); setPagina(1); };
    const verDetalle = (insumo: Insumo) => { setNuevo(undefined); setSeleccionadoId(insumo.id); };
    const crear = () => {
        const insumo: Insumo = { id: crypto.randomUUID(), nombre: '', categoria: 'Otros', unidadBase: 'G', presentacionCompra: 'Bolsa', contenidoCompra: 1, unidadCompra: 'KG', costoReferencia: 0, rendimientoPorcentaje: 100, minimo: 0, activo: true };
        setNuevo(insumo); setSeleccionadoId(insumo.id);
    };

    return <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Insumos y existencias</h2><p className="mt-1 text-sm text-slate-500">Consulta existencias y abre la ficha de un insumo para ver sus datos o realizar una operación.</p></div>
            {puedeEditar && <button type="button" className={boton} onClick={crear}>Nuevo insumo</button>}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-xl bg-white p-4 text-sm text-slate-600" aria-label="Resumen general del inventario">
            <p>Activos: <strong>{filas.filter((f) => f.insumo.activo).length}</strong></p>
            <p>Existencia baja: <strong className="text-amber-800">{filas.filter((f) => f.estado === 'BAJO').length}</strong></p>
            <p>Agotados: <strong className="text-red-700">{filas.filter((f) => f.estado === 'AGOTADO').length}</strong></p>
            {verCostos && <p>Valor total: <strong>{moneda(valorInventario)}</strong></p>}
        </div>
        <div className="space-y-4 rounded-2xl bg-white p-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr]">
                <label>Buscar insumo<input type="search" className={campo} placeholder="Nombre, código o categoría" value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }} /></label>
                <label>Categoría<select className={campo} value={categoria} onChange={(e) => { setCategoria(e.target.value); setPagina(1); }}><option value="">Todas las categorías</option>{categorias.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
                <label>Existencias<select className={campo} value={estado} onChange={(e) => { setEstado(e.target.value as Estado); setPagina(1); }}><option value="TODOS">Todas</option><option value="NORMAL">Normal</option><option value="BAJO">Existencia baja</option><option value="AGOTADO">Agotados</option></select></label>
                <label>Actividad<select className={campo} value={actividad} onChange={(e) => { setActividad(e.target.value as Actividad); setEstado('TODOS'); setPagina(1); }}><option value="ACTIVOS">Activos</option><option value="INACTIVOS">Inactivos</option><option value="TODOS">Todos</option></select></label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" className={secundario} onClick={limpiar}>Limpiar filtros</button>
                {verCostos && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={mostrarCostos} onChange={(e) => setMostrarCostos(e.target.checked)} />Mostrar columna de costo promedio</label>}
            </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table aria-label="Insumos y existencias" className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600"><tr>
                    <th scope="col" aria-sort={orden.campo === 'nombre' ? orden.ascendente ? 'ascending' : 'descending' : 'none'} className="px-4 py-2"><button type="button" onClick={() => ordenar('nombre')} className="flex min-h-11 items-center gap-2 font-semibold">Insumo / código {indicador('nombre')}</button></th>
                    <th scope="col" aria-sort={orden.campo === 'categoria' ? orden.ascendente ? 'ascending' : 'descending' : 'none'} className="px-4 py-2"><button type="button" onClick={() => ordenar('categoria')} className="flex min-h-11 items-center gap-2 font-semibold">Categoría {indicador('categoria')}</button></th>
                    <th scope="col" aria-sort={orden.campo === 'existencia' ? orden.ascendente ? 'ascending' : 'descending' : 'none'} className="px-4 py-2"><button type="button" title="Agrupa por unidad base y ordena por cantidad" onClick={() => ordenar('existencia')} className="flex min-h-11 items-center gap-2 font-semibold">Existencia {indicador('existencia')}</button></th>
                    <th scope="col" className="p-4">Mínimo</th><th scope="col" className="p-4">Estado</th>{columnaCostos && <th scope="col" className="p-4">Costo promedio</th>}<th scope="col" className="p-4">Acciones</th>
                </tr></thead>
                <tbody>{visibles.map(({ insumo, existencia, costoPromedio, estado: estadoFila }) => {
                    const unidad = unidadesInventario[insumo.unidadBase];
                    return <tr key={insumo.id} className="border-t border-slate-200 hover:bg-blue-50/40">
                        <th scope="row" className="max-w-xs px-4 py-2 font-normal"><button type="button" onClick={() => verDetalle(insumo)} className="min-h-11 text-left font-semibold text-blue-800 hover:underline">{insumo.nombre}</button>{insumo.codigo && <p className="text-xs text-slate-500">{insumo.codigo}</p>}</th>
                        <td className="p-4 text-slate-600">{insumo.categoria}</td>
                        <td className="whitespace-nowrap p-4 font-semibold tabular-nums">{numero(existencia / unidad.factor)} {unidad.etiqueta}</td>
                        <td className="whitespace-nowrap p-4 text-slate-600 tabular-nums">{numero(insumo.minimo / unidad.factor)} {unidad.etiqueta}</td>
                        <td className="p-4"><span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${colores[estadoFila]}`}>{etiquetas[estadoFila]}</span></td>
                        {columnaCostos && <td className="whitespace-nowrap p-4">{moneda(costoPromedio * unidad.factor)} / {unidad.etiqueta}</td>}
                        <td className="p-2"><div className="flex items-center gap-1"><button type="button" onClick={() => verDetalle(insumo)} className="min-h-11 rounded-xl px-3 font-semibold text-blue-800 hover:bg-blue-50">Ver detalle</button>
                            {insumo.activo && operaciones.includes('COMPRA') && <button type="button" title="Registrar compra" aria-label={`Registrar compra de ${insumo.nombre}`} onClick={() => onOperacion('COMPRA', insumo.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"><ShoppingCart size={19} /></button>}
                            {operaciones.includes('MERMA') && <button type="button" title="Registrar merma" aria-label={`Registrar merma de ${insumo.nombre}`} onClick={() => onOperacion('MERMA', insumo.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"><PackageMinus size={19} /></button>}
                            {operaciones.includes('CONTEO') && <button type="button" title="Iniciar conteo" aria-label={`Contar ${insumo.nombre}`} onClick={() => onOperacion('CONTEO', insumo.id)} className="flex min-h-11 min-w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"><ClipboardList size={19} /></button>}
                        </div></td>
                    </tr>;
                })}
                {!visibles.length && <tr><td colSpan={columnaCostos ? 7 : 6} className="p-8 text-center text-slate-500">{insumos.length ? 'No hay insumos que coincidan con los filtros.' : 'Registra tus insumos y después captura una compra o un conteo inicial.'}</td></tr>}
                </tbody>
            </table>
        </div>
        <nav aria-label="Paginación de insumos" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4">
            <p role="status" className="text-sm text-slate-600">Mostrando {filtradas.length ? inicio + 1 : 0}–{Math.min(inicio + porPagina, filtradas.length)} de {filtradas.length} insumos</p>
            <label className="flex items-center gap-2 text-sm">Insumos por página<select className="min-h-11 rounded-xl border border-slate-300 bg-white p-2" value={porPagina} onChange={(e) => { setPorPagina(Number(e.target.value)); setPagina(1); }}>{[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
            <div className="flex flex-wrap items-center gap-2"><button type="button" className={`${secundario} disabled:opacity-40`} disabled={paginaActual === 1} onClick={() => setPagina(1)}>Primera</button><button type="button" className={`${secundario} disabled:opacity-40`} disabled={paginaActual === 1} onClick={() => setPagina(paginaActual - 1)}>Anterior</button><span className="px-2 text-sm">Página {paginaActual} de {totalPaginas}</span><button type="button" className={`${secundario} disabled:opacity-40`} disabled={paginaActual === totalPaginas} onClick={() => setPagina(paginaActual + 1)}>Siguiente</button><button type="button" className={`${secundario} disabled:opacity-40`} disabled={paginaActual === totalPaginas} onClick={() => setPagina(totalPaginas)}>Última</button></div>
        </nav>
        {seleccionadoId && <FichaInsumo key={seleccionadoId} insumoId={seleccionadoId} nuevo={nuevo} puedeEditar={puedeEditar} verCostos={verCostos} operaciones={operaciones} onOperacion={onOperacion} onCerrar={() => { setSeleccionadoId(null); setNuevo(undefined); }} />}
    </div>;
}
