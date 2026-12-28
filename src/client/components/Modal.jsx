import { Modal as DshModal } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { useT } from '../t-context.js';

/** Modal shell backed by DSH ui-primitives (focus layer, Escape, backdrop and portal are host-owned). */
export function Modal({ title, subtitle, onClose, wide = false, children, footer, busy = false }) {
  const t = useT();
  const heading = typeof title === 'string' ? title : String(title ?? '');
  const handleClose = () => { if (!busy) onClose?.(); };
  return (
    <DshModal
      open
      title={heading}
      closeLabel={t('close')}
      description={subtitle}
      onClose={handleClose}
      footer={footer}
      contentClassName="dsh-sync-modal-content"
      className={`dsh-sync-modal${wide ? ' is-wide' : ''}`}
    >
      <div className="dsh-sync-modal-body">{children}</div>
    </DshModal>
  );
}