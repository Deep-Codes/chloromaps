import { MapStoreType } from '@/typings/map.store';
import { atom } from 'jotai';

export const defaultMap: MapStoreType = {
    defaultFillColor: 'black',
    mapStrokeColor: 'white',
    mapBackgroundColor: 'black',
    mapStrokeWidth: '1',
    mapFillColor: '#ff677d',
    mapData: [],
    legendData: [],
    legendTextColor: 'white',
    hideStates: [],
    hideLegend: false,
    legendSmoothGradient: false,
    hideSource: false,
    sourceText: ''
};

export const mapAtom = atom(defaultMap);

export const disableTooltip = atom<boolean>(false);

export const fillAtom = atom<String>('');
