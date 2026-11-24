import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const FieldsContext = createContext(null)

/** Knows which fields the shop has hidden (gear button in the purchase form). */
export function FieldsProvider({ children }) {
  const [state, setState] = useState(null)

  const apply = (s) =>
    setState({ hidden: s?.hiddenFields || [], currency: s?.defaultCurrency === 'USD' ? 'USD' : 'IQD' })

  const reload = useCallback(
    () =>
      window.api
        .getSettings()
        .then(apply)
        .catch((e) => {
          console.error(e)
          setState((old) => old || { hidden: [], currency: 'IQD' })
        }),
    []
  )

  useEffect(() => {
    reload()
  }, [reload])

  const value = useMemo(() => {
    if (!state) return null
    const hidden = new Set(state.hidden)
    return {
      hidden: state.hidden,
      currency: state.currency,
      show: (key) => !hidden.has(key),
      reload,
      save: async (changes) => {
        const next = { hidden: state.hidden, currency: state.currency, ...changes }
        apply(await window.api.updateFormSettings({ hiddenFields: next.hidden, defaultCurrency: next.currency }))
      }
    }
  }, [state, reload])

  // Nothing is drawn before the settings are known, so no hidden field ever flashes
  if (!value) return null
  return <FieldsContext.Provider value={value}>{children}</FieldsContext.Provider>
}

export const useFields = () => useContext(FieldsContext)
