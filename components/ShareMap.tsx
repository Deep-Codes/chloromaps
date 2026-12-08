import version from '@/data/version';
import downloadConfig from '@/lib/downloadConfig';
import getMapConfig from '@/lib/getMapConfig';
import importLabelConfig from '@/lib/importLabelConfig';
import { createShareLink, readShareLink, shareHashPrefix } from '@/lib/shareMapConfig';
import { labelAtom } from '@/store/label.store';
import { mapAtom } from '@/store/map.store';
import { Button, Input, Modal, Text } from '@geist-ui/react';
import { Share2 } from '@geist-ui/react-icons';
import { useAtom } from 'jotai';
import { useRouter } from 'next/router';
import React from 'react';

interface Props {
    mapId: string;
    stateCodes: Record<string, string>;
    svgRef: React.RefObject<SVGSVGElement>;
}

type ShareResult = { link: string } | 'loading' | 'too-large' | 'error';

const ShareMap = ({ mapId, stateCodes, svgRef }: Props) => {
    const [map, setMap] = useAtom(mapAtom);
    const [label, setLabel] = useAtom(labelAtom);
    const { asPath, pathname } = useRouter();
    const [result, setResult] = React.useState<ShareResult | null>(null);
    const [copyStatus, setCopyStatus] = React.useState('');
    const [invalidLink, setInvalidLink] = React.useState(false);
    const linkInput = React.useRef<HTMLInputElement>(null);
    const requestId = React.useRef(0);
    const shareButton = React.useRef<HTMLButtonElement>();

    React.useEffect(() => {
        let active = true;
        let lastHash: string;
        const restoreMap = async () => {
            const { hash } = window.location;
            if (hash === lastHash) return;
            lastHash = hash;
            setInvalidLink(false);
            if (!hash.startsWith(shareHashPrefix)) return;

            try {
                const config = await readShareLink(hash, pathname, mapId);
                const svg = svgRef.current;
                if (!active || hash !== lastHash || !svg) return;

                const regions = svg.firstElementChild;
                const mapData = config.mapData.mapData.filter((entry) =>
                    regions?.contains(svg.getElementById(entry.code))
                );
                setLabel(importLabelConfig(config.labelData));
                setMap((previous) => {
                    const codes = new Set([
                        ...Object.keys(stateCodes),
                        ...previous.mapData.map(({ code }) => code)
                    ]);
                    codes.forEach((code) => {
                        const region = svg.getElementById(code);
                        if (region instanceof SVGElement && regions?.contains(region)) {
                            region.style.removeProperty('fill');
                        }
                    });
                    return { ...config.mapData, mapData };
                });
            } catch {
                if (active && hash === lastHash) {
                    setInvalidLink(true);
                }
            }
        };
        restoreMap();
        window.addEventListener('hashchange', restoreMap);
        return () => {
            active = false;
            window.removeEventListener('hashchange', restoreMap);
        };
    }, [asPath, mapId, pathname, setLabel, setMap, stateCodes, svgRef]);

    const openShare = async (event: React.MouseEvent<HTMLButtonElement>) => {
        shareButton.current = event.currentTarget;
        requestId.current += 1;
        const request = requestId.current;
        setCopyStatus('');
        setResult('loading');
        try {
            const url = await createShareLink(getMapConfig(map, label, version, mapId), pathname);
            if (request === requestId.current) setResult(url ? { link: url } : 'too-large');
        } catch {
            if (request === requestId.current) setResult('error');
        }
    };

    const closeShare = React.useCallback(() => {
        requestId.current += 1;
        setResult(null);
        shareButton.current?.focus();
    }, []);

    const isOpen = result !== null;
    React.useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeShare();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [closeShare, isOpen]);

    const copyLink = async (link: string) => {
        const request = requestId.current;
        try {
            await navigator.clipboard.writeText(link);
            if (request === requestId.current) setCopyStatus('Link copied');
        } catch {
            if (request === requestId.current) {
                linkInput.current?.focus();
                linkInput.current?.select();
                setCopyStatus('The link is selected. Copy it manually.');
            }
        }
    };

    const link = typeof result === 'object' ? result?.link : undefined;
    const canDownload = result === 'too-large' || result === 'error';
    return (
        <>
            <div className="share-toolbar">
                <Button auto icon={<Share2 />} aria-haspopup="dialog" onClick={openShare}>
                    Share map
                </Button>
            </div>
            {invalidLink && (
                <Text small type="error" role="alert">
                    This map link is invalid or incomplete.
                </Text>
            )}
            <Modal open={isOpen} onClose={closeShare} width="440px">
                <Modal.Title>Share map</Modal.Title>
                <Modal.Content>
                    {result === 'loading' && <p role="status">Creating link…</p>}
                    {result === 'too-large' && (
                        <p>
                            This map is too large for a link. You can share its config file instead.
                        </p>
                    )}
                    {result === 'error' && (
                        <p>Couldn’t create a link. You can share the config file instead.</p>
                    )}
                    {link && (
                        <>
                            <p>Anyone with the link can open and edit a copy of this map.</p>
                            <Input
                                aria-label="Map link"
                                ref={linkInput}
                                value={link}
                                width="100%"
                                readOnly
                                onFocus={(event) => event.currentTarget.select()}
                            />
                            <p className="copy-status" role="status">
                                {copyStatus}
                            </p>
                        </>
                    )}
                </Modal.Content>
                <Modal.Action passive onClick={closeShare}>
                    Close
                </Modal.Action>
                {link && <Modal.Action onClick={() => copyLink(link)}>Copy link</Modal.Action>}
                {canDownload && (
                    <Modal.Action onClick={() => downloadConfig(map, label, version, mapId)}>
                        Download config
                    </Modal.Action>
                )}
            </Modal>
            <style jsx>{`
                .share-toolbar {
                    display: flex;
                    justify-content: flex-end;
                    margin-bottom: 12px;
                    position: sticky;
                    left: 0;
                }
                .copy-status {
                    font-size: 0.875rem;
                    min-height: 1.5em;
                    margin: 8px 0 0;
                }
            `}</style>
        </>
    );
};

export default ShareMap;
