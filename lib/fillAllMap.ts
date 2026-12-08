import { MapData } from '@/typings/map.store';

const fillAllMap = (
    arr: MapData[],
    def: string,
    stateCodes?: { [key: string]: string },
    root: Document | SVGSVGElement = document
) => {
    /**
     * This is for modifying default background
     */
    if (stateCodes) {
        if (def !== 'black') {
            Object.keys(stateCodes).forEach((k) => {
                const ex = root.getElementById(k) as HTMLElement | SVGElement | null;
                if (ex) {
                    ex.style.fill = def;
                }
            });
        }
    }
    arr.forEach((el) => {
        const ex = root.getElementById(el.code) as HTMLElement | SVGElement | null;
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
