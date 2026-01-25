import { useState, useEffect } from 'preact/hooks';
import type { ReadableAtom, MapStore } from 'nanostores';

export function useStore<T>(store: ReadableAtom<T>): T {
    const [value, setValue] = useState<T>(store.get());
    useEffect(() => {
        const unsubscribe = store.subscribe((v) => {
            setValue(v);
        });
        return unsubscribe;
    }, [store]);
    return value;
}
