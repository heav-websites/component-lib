import {
  $,
  type NoSerialize,
  noSerialize,
  type Signal,
  component$,
  sync$,
  useOn,
  useOnWindow,
  useSignal,
  useStylesScoped$,
  useTask$,
  Resource,
  QRL,
  useVisibleTask$,
} from "@builder.io/qwik";
import { X } from "lucide";
import type { JSX } from "@builder.io/qwik/jsx-runtime";

import styles from "./modal.scss?inline";
import LucideIcon from "../../components/lucide-icon/lucide_icon";
import { useIdleMouse } from "../../hooks/use_idle_mouse";

const InnerModal = (props: {
  ref: Signal<HTMLDivElement | undefined>,
  modal_content: () => (Promise<JSX.Element> | JSX.Element),
  opened: boolean;
  onClose$?: () => unknown;
  idleMouse: boolean;
  opaque: boolean;
  label?: string;
  closeLabel: string;
}) => (
  // Focusable itself (tabIndex -1), so a click on its content keeps the focus
  // inside rather than dropping it on the page behind.
  <div
    ref={props.ref}
    role="dialog"
    aria-modal="true"
    aria-label={props.label}
    tabIndex={-1}
    class={{
      modal: true,
      opened: props.opened,
      closed: !props.opened,
    }}
  >
    <div class={["overlay", { opaque: props.opaque }]} />
    <div class="content">
      <Resource
        value={(async () => props.modal_content())()}
        onResolved={x => x}
      />
    </div>
    <button
      class={`close-button ${props.idleMouse ? "hidden" : ""}`}
      aria-label={props.closeLabel}
      onClick$={props.onClose$}
    >
      <LucideIcon icon={X} size={1.3} width={1} outline={{ size: 2, color: "white" }} />
    </button>
  </div>
);

export default component$<{
  modal_content: QRL<() => JSX.Element>,
  value: boolean;
  onClose$?: QRL<() => unknown>;
  opaque?: boolean;
  fullscreen?: boolean,
  /** What screen readers call the modal, e.g. "Photos of the exhibition". */
  label?: string,
  /** The close button's label, read by screen readers. Defaults to French. */
  close_label?: string,
}>((props) => {
  useStylesScoped$(styles);

  const is_mouse_idle = useIdleMouse();
  const should_render = useSignal(false);
  const ref = useSignal<HTMLDivElement | undefined>();

  useTask$(({ track, cleanup }) => {
    const new_value = track(() => props.value);
    if (new_value === should_render.value)
      return;

    if (new_value) {
      should_render.value = true;
    }
    else {
      const p = setTimeout(() => {
        should_render.value = false;
      }, 250);
      cleanup(() => clearTimeout(p));
    }
  });

  useVisibleTask$(({ track }) => {
    const enableFullscreen = track(() => props.fullscreen);
    if (!enableFullscreen)
      return;
    const el = track(ref);
    if (el && props.value) {
      // A promise: a failure (e.g. no user gesture) is a rejection, not a throw.
      el.requestFullscreen().catch((e) => {
        console.warn("Fullscreen request error: ", e);
      });
    }
  });

  useVisibleTask$(({ track }) => {
    const enableFullscreen = track(() => props.fullscreen);
    if (!enableFullscreen)
      return;
    const isClosing = !track(() => props.value);
    const el = track(ref);

    if (isClosing && el && el === document.fullscreenElement) {
      document.exitFullscreen().catch((e) => {
        console.warn("Exit full screen error: ", e);
      });
    }
  });

  // Opened, the focus goes into the modal: for the keyboard on its close button
  // (the one control it is sure to have), else on the modal itself, as browsers
  // can show the button's focus ring even after a tap; closed, back to where it
  // was, often the button that opened it, rather than lost with the modal.
  const return_focus = useSignal<NoSerialize<HTMLElement>>();
  useVisibleTask$(({ track }) => {
    const opened = track(() => props.value);
    const el = track(ref);
    if (opened) {
      if (!el || el.contains(document.activeElement))
        return;
      if (document.activeElement instanceof HTMLElement)
        return_focus.value = noSerialize(document.activeElement);
      const by_keyboard = document.activeElement?.matches(":focus-visible");
      (by_keyboard ? el.querySelector<HTMLElement>(".close-button") : el)?.focus();
    }
    else if (return_focus.value) {
      return_focus.value.focus();
      return_focus.value = undefined;
    }
  });

  // Tab and Shift+Tab go round the modal's controls, never out to the page
  // behind it. Synchronous, to cancel the browser's own move in time.
  // A hook, as an onKeyDown$ on the element would make Qwik drop the keyup below.
  useOn("keydown", sync$((e: KeyboardEvent, modal: HTMLElement) => {
    if (e.key !== "Tab")
      return;
    const focusables = Array.from(modal.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
    )).filter((el) => el.getClientRects().length > 0);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!first) {
      e.preventDefault();
    } else if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }));

  useOnWindow(
    "keyup",
    $((e: KeyboardEvent) => {
      if (!props.value) return;
      if (e.code !== "Escape") return;
      props.onClose$?.();
    }) as any
  );

  if (should_render.value)
    return (
      <InnerModal
        ref={ref}
        modal_content={props.modal_content}
        opened={props.value}
        onClose$={props.onClose$}
        idleMouse={is_mouse_idle.value}
        opaque={props.opaque ?? false}
        label={props.label}
        closeLabel={props.close_label ?? "Fermer"}
      />
    );
  else return <> </>;
});
