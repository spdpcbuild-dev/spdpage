import { createContext, useContext } from "react";

// In the window of a tile the lists are whole; on the page they are short.
export const FullContext = createContext(false);
export const useFull = () => useContext(FullContext);

// A tile that is not extended has all its chosen numbers on the page, but no lists; those wait in its window.
export const BasicContext = createContext(false);
export const useBasic = () => useContext(BasicContext);
