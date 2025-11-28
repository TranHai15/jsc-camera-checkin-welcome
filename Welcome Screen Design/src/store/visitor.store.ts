import { create } from "zustand";
import type { Visitor } from "../types/visitor.types";
import * as visitorService from "../services/visitor.service";

/**
 * Visitor Store (Zustand)
 * Quản lý state của visitors và current visitor
 */

interface VisitorStore {
  // State
  visitors: Visitor[];
  currentVisitor: Visitor | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setVisitors: (visitors: Visitor[]) => void;
  addVisitor: (visitor: Visitor) => void;
  setCurrentVisitor: (visitor: Visitor | null) => void;
  clearCurrentVisitor: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // API Actions
  fetchVisitors: () => Promise<void>;
}

export const useVisitorStore = create<VisitorStore>((set, get) => ({
  // Initial state
  visitors: [],
  currentVisitor: null,
  isLoading: false,
  error: null,

  // Basic actions
  setVisitors: (visitors) => set({ visitors }),

  addVisitor: (visitor) => {
    const { visitors } = get();

    // Loại bỏ visitor nếu đã tồn tại
    const updatedVisitors = visitors.filter((v) => v.id !== visitor.id);

    // Thêm visitor mới vào đầu danh sách
    set({ visitors: [visitor, ...updatedVisitors] });
  },

  setCurrentVisitor: (visitor) => set({ currentVisitor: visitor }),

  clearCurrentVisitor: () => set({ currentVisitor: null }),

  setLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  // API Actions
  fetchVisitors: async () => {
    set({ isLoading: true, error: null });
    try {
      const visitors = await visitorService.getVisitors();
      set({ visitors, isLoading: false });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to fetch visitors";
      set({ error: errorMessage, isLoading: false });
      console.error("Error in fetchVisitors:", error);
    }
  },
}));
