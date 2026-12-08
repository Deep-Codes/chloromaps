import { MapData } from '@/typings/map.store';

const fillAllMap = (
    arr: MapData[],
    def: string,
    stateCodes?: { [key: string]: string },
    root?: Document | SVGSVGElement
) => {
    if (typeof document === 'undefined') return;
    const scope = root ?? document;
    /**
     * This is for modifying default background
     */
    if (stateCodes) {
        if (def !== 'black') {
            Object.keys(stateCodes).forEach((k) => {
                const ex = scope.getElementById(k) as HTMLElement | SVGElement | null;
                if (ex) {
                    ex.style.fill = def;
                }
            });
        }
    }
    arr.forEach((el) => {
        const ex = scope.getElementById(el.code) as HTMLElement | SVGElement | null;
        if (!el.hide) {
            if (ex) {
                ex.style.fill = el.fill;
            }
        } else if (ex) {
            ex.style.fill = def;
        }
    });
};

export default fillAllMap;
