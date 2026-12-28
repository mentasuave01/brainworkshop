import { onMount, type JSX } from 'solid-js';
import { Icon } from './Icons';

interface DialogProps {
  title: string;
  onClose: () => void;
  narrow?: boolean;
  hideClose?: boolean;
  children: JSX.Element;
}

/**
 * A modal built on <dialog>: the browser keeps focus inside, closes it with
 * Escape and returns focus afterwards. Render it only while it should be open.
 */
const Dialog = (props: DialogProps) => {
  let dialog!: HTMLDialogElement;
  onMount(() => dialog.showModal());

  return (
    <dialog
      ref={dialog}
      class="dialog"
      classList={{ narrow: props.narrow }}
      aria-label={props.title}
      onClose={() => props.onClose()}
      onClick={(e) => e.target === dialog && dialog.close()}
    >
      <div class="dialog-body">
        <header class="dialog-header">
          <h2>{props.title}</h2>
          {!props.hideClose && (
            <button type="button" class="icon-button" aria-label="Close" onClick={() => dialog.close()}>
              <Icon name="close" />
            </button>
          )}
        </header>
        {props.children}
      </div>
    </dialog>
  );
};

export default Dialog;
