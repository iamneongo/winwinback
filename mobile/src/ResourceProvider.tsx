import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { ResourceStore } from "./resource-store";
import { BubblePlacementProvider } from "./BubblePlacement";

const Context = createContext<ResourceStore | null>(null);
export function ResourceProvider({
  children,
  load,
}: PropsWithChildren<{
  load: (path: string, signal: AbortSignal) => Promise<unknown>;
}>) {
  const [store] = useState(() => new ResourceStore(load));
  const cleanup = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (cleanup.current) clearTimeout(cleanup.current);
    return () => {
      cleanup.current = setTimeout(() => store.dispose(), 0);
    };
  }, [store]);
  return (
    <Context.Provider value={store}>
      <BubblePlacementProvider>{children}</BubblePlacementProvider>
    </Context.Provider>
  );
}
export function useResourceStore() {
  const store = useContext(Context);
  if (!store) throw new Error("ResourceProvider is required");
  return store;
}
