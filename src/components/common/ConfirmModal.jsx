import Modal from './Modal.jsx';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Delete', danger = true }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="text-sm text-white/60">{message}</p>
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={danger ? 'btn-primary bg-red-600 hover:bg-red-500' : 'btn-primary'}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
