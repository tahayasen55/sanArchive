import { PRICE_KEYS, RETIRED_KEYS } from '../utils/fields'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const FieldsContext = createContext(null)

/** Knows which fields the shop has hidden (gear button in the purchase form). */
export function FieldsProvider({ children }) {
  const [state, setState] = useState(null)

  const apply = (s) =>
    setState({
      hidden: s?.hiddenFields || [],
      currency: s?.defaultCurrency === 'USD' ? 'USD' : 'IQD',
      prices: !!s?.showPrices
    })

  const reload = useCallback(
    () =>
      window.api
        .getSettings()
        .then(apply)
        .catch((e) => {
          console.error(e)
          setState((old) => old || { hidden: [], currency: 'IQD', prices: false })
        }),
    []
  )

  useEffect(() => {
    reload()
  }, [reload])

  const value = useMemo(() => {
    if (!state) return null
    const hidden = new Set([...state.hidden, ...RETIRED_KEYS, ...(state.prices ? [] : PRICE_KEYS)])
    return {
      hidden: state.hidden,
      currency: state.currency,
      prices: state.prices,
      show: (key) => !hidden.has(key),
      reload,
      save: async (changes) => {
        const next = { hidden: state.hidden, currency: state.currency, prices: state.prices, ...changes }
        apply(
          await window.api.updateFormSettings({
            hiddenFields: next.hidden,
            defaultCurrency: next.currency,
            showPrices: next.prices
          })
        )
      }
    }
  }, [state, reload])

  // Nothing is drawn before the settings are known, so no hidden field ever flashes
  if (!value) return null
  return <FieldsContext.Provider value={value}>{children}</FieldsContext.Provider>
}

export const useFields = () => useContext(FieldsContext)
