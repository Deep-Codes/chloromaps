/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable jsx-a11y/no-static-element-interactions */
/* eslint-disable jsx-a11y/click-events-have-key-events */
import { labelAtom } from '@/store/label.store';
import { LabelStoreType } from '@/typings/label.store';
import { createMapLabel } from '@/lib/importLabelConfig';
import { Input, Spacer } from '@geist-ui/react';
import { useAtom } from 'jotai';
import React from 'react';
import { PlusSquare } from '@geist-ui/react-icons';

import InputLabel from '../InputLabel';
import LabelContainer from '../Label/LabelContainer';

const LabelControls = () => {
    const [label, setLabel] = useAtom(labelAtom);
    const [text, setText] = React.useState('');
    const addLabel = () => {
        if (text !== '') {
            const ctx = document.getElementById('labels-container');
            if (ctx) {
                const id = (label.data[label.data.length - 1]?.id ?? 0) + 1;
                const newLabel = { text, fill: 'white', hide: false, fontSize: '16' };
                createMapLabel(ctx, id, { ...newLabel, x: '50%', y: '50%' }, label.scalingFactor);
                setLabel((st: LabelStoreType) => ({
                    ...st,
                    data: [...st.data, { ...newLabel, id }]
                }));
                setText('');
            }
        }
    };
    return (
        <div>
            <Spacer y={0.7} />
            <InputLabel text="Add Labels to Map" />
            <div className="flex items-center">
                <Input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Enter Label"
                />
                <div className="icon-btn flex-center">
                    <PlusSquare
                        size={40}
                        strokeWidth={0.5}
                        className="pointer "
                        onClick={() => addLabel()}
                    />
                </div>
            </div>
            {label.data.length > 0 ? <LabelContainer /> : ''}
            <style jsx>{`
                .icon-btn {
                    margin-left: 10px;
                    opacity: 0.5;
                }
                .icon-btn:hover {
                    opacity: 1;
                }
            `}</style>
        </div>
    );
};

export default LabelControls;
