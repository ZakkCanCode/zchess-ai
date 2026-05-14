import { create } from 'zustand';

export const useStore = create((set) => ({
  elo: 300,
  streak: 7,
  learningStyle: null,
  setElo: (elo) => set({ elo }),
  setStreak: (streak) => set({ streak }),
  setLearningStyle: (learningStyle) => set({ learningStyle }),
}));
