import { defaultMap } from '@/store/map.store';
import { ExportConfigType } from '@/typings/config';

type GzipStream = new (format: 'gzip') => TransformStream<Uint8Array, Uint8Array>;
declare const CompressionStream: GzipStream;
declare const DecompressionStream: GzipStream;

export const shareHashPrefix = '#map=';
const formatPrefix = `${shareHashPrefix}1.`;
// Leave room for the US counties map with all regions colored.
const maxHashLength = 32 * 1024;
const maxConfigBytes = 512 * 1024;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isPaint = (value: unknown) =>
    typeof value === 'string' &&
    (value === '' || value === 'none' || (!/[;{}]/.test(value) && CSS.supports('color', value)));

const isLength = (value: unknown) =>
    typeof value === 'string' &&
    /^-?(?:\d*\.)?\d+(?:e[+-]?\d+)?%?$/i.test(value) &&
    Number.isFinite(parseFloat(value));

const readConfig = (value: unknown, mapId: string): ExportConfigType => {
    if (!isRecord(value) || value.mapId !== mapId || typeof value.version !== 'string') {
        throw new Error('Invalid map config');
    }
    const { mapData, labelData } = value;
    if (
        !isRecord(mapData) ||
        !isRecord(labelData) ||
        !Array.isArray(mapData.mapData) ||
        !Array.isArray(mapData.legendData)
    ) {
        throw new Error('Invalid map config');
    }

    // Older saved configs are missing settings added since the examples were made.
    const map = { ...defaultMap, ...mapData };
    const validSettings = Object.keys(map).every((key) => {
        if (!Object.prototype.hasOwnProperty.call(defaultMap, key)) return false;
        const setting = map[key as keyof typeof defaultMap];
        if (Array.isArray(defaultMap[key as keyof typeof defaultMap]))
            return Array.isArray(setting);
        if (key.endsWith('Color')) return isPaint(setting);
        return typeof setting === typeof defaultMap[key as keyof typeof defaultMap];
    });
    if (
        !validSettings ||
        !map.mapData.every(
            (entry) =>
                isRecord(entry) &&
                typeof entry.code === 'string' &&
                isPaint(entry.fill) &&
                typeof entry.hide === 'boolean'
        ) ||
        !map.legendData.every(
            (entry) =>
                isRecord(entry) &&
                isPaint(entry.fill) &&
                typeof entry.text === 'string' &&
                typeof entry.hide === 'boolean'
        ) ||
        !map.hideStates.every((code) => typeof code === 'string') ||
        typeof labelData.scalingFactor !== 'number' ||
        !Number.isFinite(labelData.scalingFactor) ||
        labelData.scalingFactor <= 0 ||
        !Array.isArray(labelData.data) ||
        !labelData.data.every(
            (entry) =>
                isRecord(entry) &&
                typeof entry.text === 'string' &&
                isPaint(entry.fill) &&
                typeof entry.hide === 'boolean' &&
                isLength(entry.x) &&
                isLength(entry.y) &&
                typeof entry.fontSize === 'string' &&
                Number.isFinite(Number(entry.fontSize))
        )
    ) {
        throw new Error('Invalid map config');
    }
    return {
        version: value.version,
        mapId,
        mapData: map,
        labelData: { data: labelData.data, scalingFactor: labelData.scalingFactor }
    };
};

export const createShareLink = async (config: ExportConfigType, route: string) => {
    const url = new URL(window.location.pathname, window.location.origin);
    const input = new Blob([JSON.stringify({ route, config: readConfig(config, config.mapId) })]);
    if (input.size > maxConfigBytes) return null;

    const stream = input.stream().pipeThrough(new CompressionStream('gzip'));
    const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    if (bytes.length > maxHashLength) return null;

    const encoded = btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    url.hash = `${formatPrefix}${encoded}`;
    return url.hash.length <= maxHashLength ? url.href : null;
};

export const readShareLink = async (hash: string, route: string, mapId: string) => {
    const encoded = hash.slice(formatPrefix.length);
    if (
        !hash.startsWith(formatPrefix) ||
        hash.length > maxHashLength ||
        !/^[\w-]+$/.test(encoded)
    ) {
        throw new Error('Invalid share link');
    }
    const bytes = Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (char) =>
        char.charCodeAt(0)
    );
    const reader = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream('gzip'))
        .getReader();
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let size = 0;
    let json = '';
    try {
        for (;;) {
            // eslint-disable-next-line no-await-in-loop
            const { done, value } = await reader.read();
            if (done || !value) break;
            size += value.byteLength;
            if (size > maxConfigBytes) throw new Error('Map config is too large');
            json += decoder.decode(value, { stream: true });
        }
    } finally {
        // Cancel the stream if the size limit is hit before the last chunk.
        await reader.cancel().catch(() => {});
    }
    const data: unknown = JSON.parse(json + decoder.decode());
    if (!isRecord(data) || data.route !== route) throw new Error('Wrong map for this link');
    return readConfig(data.config, mapId);
};
