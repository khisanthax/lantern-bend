// The compatible rollback build can read and play new layouts but must not
// create or convert them. The reviewed operator sets this compile-time flag
// identically for the Worker and client assets.
declare const __LB_HOUSES_ENABLED__:boolean
export const housesEnabled=typeof __LB_HOUSES_ENABLED__==="undefined"||__LB_HOUSES_ENABLED__
