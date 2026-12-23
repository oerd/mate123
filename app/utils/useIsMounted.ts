import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};

export const useIsMounted = () => useSyncExternalStore(subscribeToNothing, () => true, () => false);
