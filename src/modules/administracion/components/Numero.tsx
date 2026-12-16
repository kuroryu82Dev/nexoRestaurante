import { campo } from '../utils/presentacion';
export function Numero({ label, value, onChange, min = 0, max = 99999999, step = 'any' }: {
    label: string; value: number; onChange: (valor: number) => void; min?: number; max?: number; step?: string;
}) {
    return <label className="block">{label}<input required type="number" inputMode="decimal" min={min} max={max} step={step}
        className={campo} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(e.target.valueAsNumber)} /></label>;
}
