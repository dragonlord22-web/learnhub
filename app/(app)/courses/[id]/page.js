'use client'
import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useMe } from '@/components/Shell'

export default function CourseIndex() {
  const { id } = useParams()
  const { me } = useMe()
  const router = useRouter()
  useEffect(() => {
    router.replace('/courses/' + id + (me.role === 'lecturer' ? '/dashboard' : '/materials'))
  }, [id, me.role])
  return null
}
