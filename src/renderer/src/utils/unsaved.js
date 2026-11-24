// Lets the update message know that the purchase form holds unsaved changes
let dirty = false
export const setUnsaved = (value) => {
  dirty = value
}
export const hasUnsaved = () => dirty
