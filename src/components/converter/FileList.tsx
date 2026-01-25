import { type FunctionalComponent } from 'preact';
import { useStore } from '../../lib/stores/useStore';
import { filesStore, type UploaderMode } from '../../lib/stores/store';
import { FileRow } from './FileRow';

interface Props {
    mode: UploaderMode;
    color: string;
}

export const FileList: FunctionalComponent<Props> = ({ mode, color }) => {
    // Subscribe to the entire map store
    const filesMap = useStore(filesStore);
    const files = filesMap[mode] || [];

    return (
        <div className="divide-y divide-zinc-100 block">
            {files.map(file => (
                <FileRow
                    key={file.id}
                    item={file}
                    mode={mode}
                    color={color}
                />
            ))}
        </div>
    );
};
