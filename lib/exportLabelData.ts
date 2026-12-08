import { ExportFinalLabelDataType, LabelStoreType } from '@/typings/label.store';

const exportLabelData = (labels: LabelStoreType): ExportFinalLabelDataType => {
    const data: ExportFinalLabelDataType['data'] = [];
    labels.data.forEach((label) => {
        const node = document.getElementById(`label-text-${label.id}`);
        if (node) {
            data.push({
                text: node.innerHTML,
                x: node.getAttribute('x') || '0',
                y: node.getAttribute('y') || '0',
                hide: label.hide,
                fill: node.style.fill,
                fontSize: String(parseFloat(node.style.fontSize) / labels.scalingFactor)
            });
        }
    });
    return { data, scalingFactor: labels.scalingFactor };
};

export default exportLabelData;
