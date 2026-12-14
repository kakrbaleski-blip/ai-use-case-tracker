import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

// Departments for the dropdown, alphabetical.
export function useDepartments() {
  const [state, setState] = useState({ departments: [], loading: true, error: '' })

  useEffect(() => {
    let active = true
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (!active) return
        setState({ departments: data ?? [], loading: false, error: error?.message ?? '' })
      })
    return () => {
      active = false
    }
  }, [])

  return state
}
