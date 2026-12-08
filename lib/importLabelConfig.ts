import {
    ExportFinalLabelDataType,
    ExportLabelDataType,
    LabelStoreType
} from '@/typings/label.store';

const entities: { [entity: string]: string } = {
    amp: '&',
    lt: '<',
    gt: '>',
    nbsp: '\u00a0'
};

export const createMapLabel = (
    container: Element,
    id: number,
    label: ExportLabelDataType,
    scalingFactor: number
) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    node.id = `label-text-${id}`;
    node.setAttribute('class', 'draggable drag-label');
    node.setAttribute('x', label.x);
    node.setAttribute('y', label.y);
    node.style.fontFamily = 'Arial';
    node.style.fontWeight = '700';
    node.style.opacity = label.hide ? '0' : '1';
    node.style.fontSize = `${Number(label.fontSize) * scalingFactor}px`;
    node.style.fill = label.fill;
    node.style.stroke = 'none';
    node.textContent = label.text;
    container.appendChild(node);
};

const importLabelConfig = (config: ExportFinalLabelDataType): LabelStoreType => {
    const container = document.getElementById('labels-container');
    if (!container) return { data: [], scalingFactor: config.scalingFactor };

    container.textContent = '';
    const data = config.data.map((label, index) => {
        const id = index + 1;
        // Saved configs contain escaped SVG text. Decode it without parsing markup.
        const text = label.text.replace(
            /&(amp|lt|gt|nbsp);/g,
            (_, entity: string) => entities[entity]
        );
        createMapLabel(container, id, { ...label, text }, config.scalingFactor);
        return { id, text, fill: label.fill, fontSize: label.fontSize, hide: label.hide };
    });
    return { data, scalingFactor: config.scalingFactor };
};

export default importLabelConfig;
