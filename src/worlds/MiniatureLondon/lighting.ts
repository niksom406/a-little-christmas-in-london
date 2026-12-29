import { DISTRICTS, type DistrictId } from "./plan";

/** Light Up London, as plain rules: no three.js, no DOM. */
export const isDistrict = (id: string): id is DistrictId => DISTRICTS.some((d) => d.id === id);
/** Lights one more district. The same list comes back when nothing changed. */
export const light = (on: DistrictId[], id: string) => (isDistrict(id) && !on.includes(id) ? [...on, id] : on);
export const finished = (on: DistrictId[]) => DISTRICTS.every((d) => on.includes(d.id));
