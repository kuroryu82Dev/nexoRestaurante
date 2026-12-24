/*
|--------------------------------------------------------------------------
| Archivo: pago.types.ts
|--------------------------------------------------------------------------
| Función:
| Define los tipos e interfaces del módulo de Caja.
| Soporta cuentas completas, por comensal, agrupadas, propinas,
| métodos de pago, canales de cobro e historial de reemplazo de cuentas.
|--------------------------------------------------------------------------
| Módulo: Caja
| Sprint: 2.5
|--------------------------------------------------------------------------
*/

export type TipoCuenta = 'COMPLETA' | 'COMENSAL' | 'AGRUPADA';

export type EstadoCuenta =
    | 'PENDIENTE'
    | 'EN_COBRO'
    | 'PAGADA'
    | 'CANCELADA'
    | 'REEMPLAZADA';

export type MetodoPago = 'EFECTIVO' | 'TARJETA' | 'MIXTO';

export type CanalCobro =
    | 'CAJA'
    | 'MESERO_EFECTIVO'
    | 'MESERO_TERMINAL';

export type TipoPropina = 'PORCENTAJE' | 'MONTO';

export interface Propina {
    modo: TipoPropina;
    valorCapturado: number;
    importeCalculado: number;
}

export interface Pago {
    id: string;
    metodoPago: MetodoPago;
    canalCobro: CanalCobro;
    subtotal: number;
    propina: number;
    total: number;
    efectivoRecibido?: number;
    importeTarjeta?: number;
    cambio?: number;
    referencia?: string;
    fechaPago: string;
    usuarioId?: string;
    usuarioNombre?: string;
}

export interface Cuenta {
    id: string;
    ordenId: string;
    tipoCuenta: TipoCuenta;
    comensalesIds: string[];
    pagadorComensalId?: string;
    subtotal: number;
    propina: Propina;
    total: number;
    pagos: Pago[];
    estado: EstadoCuenta;
    fechaCreacion: string;
    fechaPago?: string;

    reemplazadaPorCuentaId?: string;
    reemplazadaPorCuentasIds?: string[];
    usuarioAgrupacionId?: string;
    usuarioAgrupacionNombre?: string;
    motivoReemplazo?: string;
    fechaReemplazo?: string;
}

export interface CrearCuentaParams {
    ordenId: string;
    tipoCuenta: TipoCuenta;
    comensalesIds: string[];
    subtotal: number;
}

export interface RegistrarPagoParams {
    cuentaId: string;
    metodoPago: MetodoPago;
    canalCobro: CanalCobro;
    propina: Propina;
    efectivoRecibido?: number;
    importeTarjeta?: number;
    referencia?: string;
}
