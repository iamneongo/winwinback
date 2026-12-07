import {
  createContext,
  useContext,
  useState,
  type PropsWithChildren,
  type Dispatch,
  type SetStateAction,
} from "react";
type Placement = { side: "left" | "right"; y: number };
const Context = createContext<{
  placement: Placement;
  setPlacement: Dispatch<SetStateAction<Placement>>;
} | null>(null);
export function BubblePlacementProvider({ children }: PropsWithChildren) {
  const [placement, setPlacement] = useState<Placement>({
    side: "right",
    y: 1,
  });
  return (
    <Context.Provider value={{ placement, setPlacement }}>
      {children}
    </Context.Provider>
  );
}
export function useBubblePlacement() {
  const value = useContext(Context);
  if (!value) throw Error("BubblePlacementProvider is required");
  return value;
}
