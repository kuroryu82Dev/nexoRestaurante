import { useState, type FormEvent } from 'react';
import type { DatosMesa } from '../../mesas/store/mesa.store';
import type { MesaForma } from '../../mesas/types/mesa.types';
import type { Seccion } from '../../mesas/types/seccion.types';
import { PLANO_ALTO, PLANO_ANCHO } from '../../mesas/utils/plano';

interface Props {
    mesa: DatosMesa;
    nueva: boolean;
    bloqueada: boolean;
    secciones: Seccion[];
    onGuardar: (datos: DatosMesa) => void;
    onEliminar: () => void;
    onCancelar: () => void;
}
const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-2';
const valor = (n: number) => Number.isFinite(n) ? n : '';

export function MesaConfiguracionForm({ mesa, nueva, bloqueada, secciones, onGuardar, onEliminar, onCancelar }: Props) {
    const [datos, setDatos] = useState<DatosMesa>(() => ({ ...mesa,
        dimension: { ...mesa.dimension, height: mesa.forma === 'RECTANGULAR' ? mesa.dimension.height : mesa.dimension.width }, posicion: { ...mesa.posicion } }));
    const guardar = (event: FormEvent) => { event.preventDefault(); onGuardar(datos); };

    return <form onSubmit={guardar} className="space-y-4 rounded-2xl bg-white p-5 shadow">
        <h3 className="text-lg font-bold">{nueva ? 'Nueva mesa' : `Configurar ${mesa.nombreVisual}`}</h3>
        {bloqueada && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Activa el área y asegúrate de que la mesa esté libre antes de editar su configuración.</p>}
        <fieldset disabled={bloqueada} className="space-y-4 disabled:opacity-60">
            <label className="block">Nombre visible
                <input required maxLength={60} className={campo} value={datos.nombreVisual} onChange={(e) => setDatos({ ...datos, nombreVisual: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
                <label>Número<input required type="number" min="1" max="9999" step="1" className={campo} value={valor(datos.numero)} onChange={(e) => setDatos({ ...datos, numero: e.target.valueAsNumber })} /></label>
                <label>Capacidad<input required type="number" min="1" max="100" step="1" className={campo} value={valor(datos.capacidad)} onChange={(e) => setDatos({ ...datos, capacidad: e.target.valueAsNumber })} /></label>
            </div>
            <label className="block">Área<select className={campo} value={datos.seccionId} onChange={(e) => setDatos({ ...datos, seccionId: e.target.value })}>
                {secciones.map((s) => <option key={s.id} value={s.id} disabled={!s.activa}>{s.nombre}{s.activa ? '' : ' (inactiva)'}</option>)}
            </select></label>
            <label className="block">Forma<select className={campo} value={datos.forma} onChange={(e) => {
                const forma = e.target.value as MesaForma;
                setDatos({ ...datos, forma, dimension: { ...datos.dimension, height: forma === 'RECTANGULAR' ? datos.dimension.height : datos.dimension.width } });
            }}><option value="CUADRADA">Cuadrada</option><option value="REDONDA">Redonda</option><option value="RECTANGULAR">Rectangular</option></select></label>
            <div className="grid grid-cols-2 gap-3">
                <label>Ancho<input required type="number" min="70" max="240" step="10" className={campo} value={valor(datos.dimension.width)} onChange={(e) => {
                    const width = e.target.valueAsNumber;
                    setDatos({ ...datos, dimension: { width, height: datos.forma === 'RECTANGULAR' ? datos.dimension.height : width } });
                }} /></label>
                <label>Alto<input required type="number" min="70" max="240" step="10" readOnly={datos.forma !== 'RECTANGULAR'} className={campo} value={valor(datos.dimension.height)} onChange={(e) => setDatos({ ...datos, dimension: { ...datos.dimension, height: e.target.valueAsNumber } })} /></label>
                <label>Posición X<input required type="number" min="0" max={PLANO_ANCHO - datos.dimension.width} step="1" className={campo} value={valor(datos.posicion.x)} onChange={(e) => setDatos({ ...datos, posicion: { ...datos.posicion, x: e.target.valueAsNumber } })} /></label>
                <label>Posición Y<input required type="number" min="0" max={PLANO_ALTO - datos.dimension.height} step="1" className={campo} value={valor(datos.posicion.y)} onChange={(e) => setDatos({ ...datos, posicion: { ...datos.posicion, y: e.target.valueAsNumber } })} /></label>
            </div>
            <button className="min-h-11 w-full rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white">Guardar mesa</button>
            {!nueva && <button type="button" onClick={onEliminar} className="min-h-11 w-full rounded-xl border border-red-200 px-4 py-2 font-semibold text-red-700">Eliminar mesa</button>}
        </fieldset>
        <button type="button" onClick={onCancelar} className="min-h-11 w-full rounded-xl bg-slate-100 px-4 py-2">Cancelar edición</button>
    </form>;
}
