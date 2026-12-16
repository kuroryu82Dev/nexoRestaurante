export const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white p-3';
export const boton = 'min-h-11 rounded-xl bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-40';
export const secundario = 'min-h-11 rounded-xl bg-slate-100 px-4 py-2 font-semibold text-slate-700';
export const moneda = (n: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
export const numero = (n: number) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 3 }).format(n);
