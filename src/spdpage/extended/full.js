import { createContext, useContext } from "react";

// In the window of a tile the lists are whole; on the page they are short.
export const FullContext = createContext(false);
export const useFull = () => useContext(FullContext);
