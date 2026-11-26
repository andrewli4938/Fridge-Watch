import { Dialog } from '@base-ui/react/dialog'

import { Button } from '@/components/ui/Button'

interface AddFoodChoiceDialogProps {
  onClose: () => void
  onManual: () => void
  onScan: () => void
}

export function AddFoodChoiceDialog({ onClose, onManual, onScan }: AddFoodChoiceDialogProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-card p-6 shadow-xl">
          <Dialog.Title className="text-xl font-semibold">Add food</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted-foreground">How would you like to add your food?</Dialog.Description>
          <div className="mt-6 flex flex-col gap-3">
            <Button onClick={onManual}>Enter manually</Button>
            <Button onClick={onScan}>Scan barcode</Button>
            <Button variant="outline" onClick={onClose}>Cancel</Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
