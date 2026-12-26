'use client'

import { useState } from 'react'
import type { ErrorCode, Post } from '@instagram/shared'
import { getCommentsPage } from '@/features/feed/comments.api'
import { errorMessages } from '@/lib/error-messages'

// Пост дар экран: лайк ва комментарий фавран иваз мешаванд, бе саҳифаи нав.
export function usePostDetails(post: Post) {
  // source — пост аз сервер. Аз сервер нав омад — ҳолати кӯҳна кор намекунад.
  const [state, setState] = useState({ source: post, value: post })
  const [unavailable, setUnavailable] = useState(false)
  const [error, setError] = useState('')
  const details = state.source === post ? state.value : post

  const handleChange = (change: Partial<Post>) => {
    setState((prev) => {
      const value = prev.source === post ? prev.value : post
      return { source: post, value: { ...value, ...change } }
    })
  }

  const handleCount = (change: number) => {
    setState((prev) => {
      const value = prev.source === post ? prev.value : post
      const commentCount = Math.max(0, value.commentCount + change)
      return { source: post, value: { ...value, commentCount } }
    })
  }

  const handleAccessError = (code: ErrorCode) => {
    if (code === 'NOT_FOUND' || code === 'UNAUTHORIZED' || code === 'FORBIDDEN')
      setUnavailable(true)
    if (code === 'COMMENTS_DISABLED') {
      handleChange({ commentsDisabled: true })
      setError(errorMessages[code])
    }
  }

  const handleCommentError = async (code: ErrorCode) => {
    if (code !== 'NOT_FOUND') return handleAccessError(code)
    // Шояд танҳо комментарий нест шуд. Пост бошад, навиштаи одамро гум намекунем.
    const result = await getCommentsPage('POST', post.id)
    if (typeof result === 'string') handleAccessError(result)
  }

  return {
    details,
    error,
    unavailable,
    setError,
    setUnavailable,
    handleChange,
    handleCount,
    handleAccessError,
    handleCommentError,
  }
}
