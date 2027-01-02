import { useEffect } from 'react'
import { toast, Toaster } from 'sonner'
import { router, usePage } from '@inertiajs/react'
import { CircleAlert, CircleCheck } from 'lucide-react'

export default function FlashToasts() {
  const { flash } = usePage()

  useEffect(() => {
    if (!flash.error && !flash.success) return
    const id = flash.error ? toast.error(flash.error) : toast.success(flash.success)
    const unsubscribe = router.on('start', () => toast.dismiss(id))
    return () => {
      unsubscribe()
      toast.dismiss(id)
    }
  }, [flash])

  return (
    <Toaster
      position="top-center"
      toastOptions={{ unstyled: true }}
      icons={{
        success: <CircleCheck size={18} strokeWidth={1.8} />,
        error: <CircleAlert size={18} strokeWidth={1.8} />,
      }}
    />
  )
}
