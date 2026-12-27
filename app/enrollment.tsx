"use client";
import { createContext, useContext } from "react";
import type { enrollment } from "../lib/access";
type Enrollment = Awaited<ReturnType<typeof enrollment>>;
const Context = createContext<Enrollment>({
  allowed: [],
  lessons: [],
  projects: [],
  workshops: [],
});
export const EnrollmentProvider = Context.Provider;
export function useEnrollment() {
  return useContext(Context);
}
