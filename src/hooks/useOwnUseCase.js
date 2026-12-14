import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { USE_CASE_COLUMNS } from '../lib/useCases'
import { useAuth } from '../context/auth-context'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Load one of the signed-in user's own entries. Managers can read every
// entry through RLS, so the user_id filter keeps this page to your own.
export function useOwnUseCase(id) {
  const { user } = useAuth()
  const [result, setResult] = useState({ id: null, useCase: null, error: '' })
  // A malformed id in the URL would otherwise surface as a database error.
  const validId = UUID_PATTERN.test(id)

  useEffect(() => {
    if (!validId) return

    let active = true
    supabase
      .from('use_cases')
      .select(USE_CASE_COLUMNS)
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        setResult({
          id,
          useCase: data,
          error: error?.message ?? (data ? '' : 'This entry was not found.'),
        })
      })
    return () => {
      active = false
    }
  }, [id, validId, user.id])

  if (!validId) return { loading: false, useCase: null, error: 'This entry was not found.' }

  const loading = result.id !== id
  return { loading, useCase: loading ? null : result.useCase, error: loading ? '' : result.error }
}
