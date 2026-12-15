import Modal from './Modal.jsx';

export default function ConfirmModal({ open, title, message, confirmText = 'Confirm', loading, onConfirm, onCancel }) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button className="btn-danger" onClick={onConfirm} disabled={loading}>{loading ? 'Please wait...' : confirmText}</button>
      </div>
    </Modal>
  );
}
