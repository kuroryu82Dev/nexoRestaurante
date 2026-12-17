import { useState } from 'react';
import { useInventarioStore, saldoInsumo } from '../store/inventario.store';
import { contenidoBase } from '../utils/costos';
import { boton, campo, numero, secundario } from '../../administracion/utils/presentacion';
import { Numero } from '../../administracion/components/Numero';
import { Avisos } from '../../administracion/components/Avisos';
import { useAccionAdmin } from '../../administracion/hooks/useAccionAdmin';

export function ConteosPanel({ insumoInicialId = '' }: { insumoInicialId?: string }) {
    const { insumos, movimientos, ajustarConteo } = useInventarioStore();
    const [insumoId, setInsumoId] = useState(insumoInicialId);
    const [sesion, setSesion] = useState<{ esperado: number; ultimoMovimientoId: string | null } | null>(null);
    const [fisico, setFisico] = useState(NaN);
    const [botellas, setBotellas] = useState(0);
    const [abierto, setAbierto] = useState(0);
    const [porBotella, setPorBotella] = useState(false);
    const [motivo, setMotivo] = useState('');
    const [revisando, setRevisando] = useState(false);
    const accion = useAccionAdmin();
    const insumo = insumos.find((i) => i.id === insumoId);
    const cantidadFisica = porBotella && insumo ? botellas * contenidoBase(insumo) + abierto : fisico;
    const limpiarRevision = () => setRevisando(false);
    return <div className="max-w-3xl space-y-4"><h2 className="text-xl font-bold">Conteo físico y ajustes</h2><Avisos {...accion} />
        <label className="block">Insumo a contar<select className={campo} value={insumoId} onChange={(e) => { setInsumoId(e.target.value); setSesion(null); setRevisando(false); }}><option value="">Selecciona un insumo</option>{insumos.map((i) => <option key={i.id} value={i.id}>{i.nombre}{i.activo ? '' : ' (inactivo)'}</option>)}</select></label>
        <button className={secundario} disabled={!insumo} onClick={() => { if (!insumo) return; const saldo = saldoInsumo(insumo, movimientos); setSesion({ esperado: saldo.existencia, ultimoMovimientoId: saldo.ultimoMovimientoId }); setFisico(NaN); setMotivo(''); setPorBotella(false); setBotellas(0); setAbierto(0); setRevisando(false); }}>Iniciar nuevo conteo</button>
        {insumo && sesion && <form className="space-y-4 rounded-2xl bg-white p-5 shadow" onSubmit={(e) => { e.preventDefault(); setRevisando(true); }}>
            <p>Existencia teórica al iniciar: <strong>{numero(sesion.esperado)} {insumo.unidadBase}</strong></p>
            {insumo.unidadBase === 'ML' && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={porBotella} onChange={(e) => { setPorBotella(e.target.checked); limpiarRevision(); }} />Contar presentaciones cerradas y contenido abierto</label>}
            {porBotella ? <div className="grid gap-4 md:grid-cols-2"><Numero label={`Presentaciones cerradas (${numero(contenidoBase(insumo))} ml c/u)`} step="1" value={botellas} onChange={(n) => { setBotellas(n); limpiarRevision(); }} /><Numero label="Contenido total de las abiertas (ml)" value={abierto} onChange={(n) => { setAbierto(n); limpiarRevision(); }} /></div>
                : <Numero label={`Existencia física contada (${insumo.unidadBase})`} value={fisico} onChange={(n) => { setFisico(n); limpiarRevision(); }} />}
            <label className="block">Motivo del ajuste<textarea required minLength={1} maxLength={500} placeholder="Ej. Diferencia por servicio de copas, conteo inicial…" className={campo} value={motivo} onChange={(e) => { setMotivo(e.target.value); limpiarRevision(); }} /></label>
            <button className={boton}>Revisar ajuste</button>
            {revisando && <div className="space-y-3 rounded-xl bg-amber-50 p-4"><p>Teórico: {numero(sesion.esperado)} {insumo.unidadBase} · Físico: {numero(cantidadFisica)} {insumo.unidadBase}</p><p className="font-bold">Diferencia: {numero(cantidadFisica - sesion.esperado)} {insumo.unidadBase}</p><p className="text-sm">Se conservará un movimiento con el motivo, la fecha y el responsable.</p>
                <button type="button" className={boton} onClick={() => accion.ejecutar(() => { ajustarConteo({ insumoId, fisico: cantidadFisica, unidad: insumo.unidadBase, motivo, ultimoMovimientoId: sesion.ultimoMovimientoId }); setSesion(null); setRevisando(false); }, 'Conteo aplicado. El ajuste quedó registrado en el historial.')}>Aplicar ajuste</button>
                <button type="button" className={`${secundario} ml-3`} onClick={() => setRevisando(false)}>Seguir revisando</button>
            </div>}
        </form>}
    </div>;
}
