import { ExportConfigType } from '@/typings/config';
import { LabelStoreType } from '@/typings/label.store';
import { MapStoreType } from '@/typings/map.store';
import exportLabelData from './exportLabelData';

const getMapConfig = (
    mapData: MapStoreType,
    labels: LabelStoreType,
    version: string,
    mapId: string
): ExportConfigType => ({
    version,
    mapId,
    mapData,
    labelData: exportLabelData(labels)
});

export default getMapConfig;
