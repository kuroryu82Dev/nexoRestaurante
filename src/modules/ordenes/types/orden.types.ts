/*
|--------------------------------------------------------------------------
| Archivo: orden.types.ts
|--------------------------------------------------------------------------
| Función:
| Define los tipos e interfaces principales del módulo de órdenes:
| orden, folio, cliente, comensales, productos agregados, modificadores,
| estados y tipos de orden.
|--------------------------------------------------------------------------
| Módulo: Ordenes
| Sprint: 2.4
|--------------------------------------------------------------------------
| Dependencias:
| - Catalogo
|--------------------------------------------------------------------------
*/

import type { EstacionDestino, Producto } from '../../catalogo/types/producto.types';

export type OrdenTipo = 'COMER_AQUI' | 'PARA_LLEVAR' | 'DELIVERY';

export type OrdenEstado =
    | 'ABIERTA'
    | 'ENVIADA_COCINA'
    | 'CUENTA'
    | 'PAGADA'
    | 'CANCELADA';

export type ProductoOrdenEstado =
    | 'ACTIVO'
    | 'ENVIADO_COCINA'
    | 'PREPARANDO'
    | 'LISTO'
    | 'ENTREGADO'
    | 'CANCELADO';

export interface ModificadorSeleccionado {
    modificadorId: string;
    nombre: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
}

export interface ProductoOrden {
    id: string;
    productoId: string;
    nombre: string;
    cantidad: number;
    precioBase: number;
    subtotal: number;
    modificadores: ModificadorSeleccionado[];
    observaciones: string;

    estado: ProductoOrdenEstado;
    enviadoACocina: boolean;
    estacionDestino?: EstacionDestino;
    requiereComanda?: boolean;
    fechaEnvioCocina?: string;
    fechaEstadoCocina?: string;

    fechaCreacion?: string;
    usuarioCreacion?: string;

    fechaModificacion?: string;
    usuarioModificacion?: string;

    motivoCancelacion?: string;
    fechaCancelacion?: string;
    usuarioCancelacion?: string;
}

export interface Comensal {
    id: string;
    nombre: string;
    orden: number;
    subtotal: number;
    productos: ProductoOrden[];
}

export interface Orden {
    id: string;
    folio: string;

    mesaId?: string;
    seccionId?: string;

    tipo: OrdenTipo;

    clienteNombre?: string;
    clienteTelefono?: string;

    estado: OrdenEstado;

    fechaApertura: string;
    fechaCierre?: string;

    comensales: Comensal[];
}

export type ProductoCatalogo = Producto;
