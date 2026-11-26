import {
  Dialog as UiDialog,
  DialogBackdrop as UiDialogBackdrop,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogTitle as UiDialogTitle,
  DialogTrigger as UiDialogTrigger,
} from "@ui-sdk/solid/dialog";
import { cn } from "cn";
import { omit } from "solid-js";

const Dialog = UiDialog;
const DialogTrigger = UiDialogTrigger;
const DialogClose = UiDialogClose;
const DialogTitle = UiDialogTitle;
const DialogDescription = UiDialogDescription;

type DialogBackdropProps = Omit<Parameters<typeof UiDialogBackdrop>[0], "class"> & {
  class?: string | undefined;
};

const DialogBackdrop = (props: DialogBackdropProps) => {
  const rest = omit(props, "class");
  return (
    <UiDialogBackdrop
      class={cn(
        "fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 ease-out",
        "data-starting-style:opacity-0 data-ending-style:opacity-0",
        props.class,
      )}
      {...rest}
    />
  );
};

type DialogContentProps = Omit<Parameters<typeof UiDialogContent>[0], "class"> & {
  class?: string | undefined;
};

const DialogContent = (props: DialogContentProps) => {
  const rest = omit(props, "class");
  return (
    <UiDialogContent
      class={cn(
        "fixed left-1/2 top-1/2 z-50 w-[90vw] max-w-md -translate-x-1/2 -translate-y-1/2",
        "max-h-[70vh] overflow-y-auto overscroll-contain rounded-lg border border-tertiary",
        "bg-popover p-6 text-popover-foreground shadow-lg outline-none",
        "transition-[opacity,transform] duration-200 ease-out",
        "data-starting-style:opacity-0 data-starting-style:scale-95",
        "data-ending-style:opacity-0 data-ending-style:scale-95",
        props.class,
      )}
      {...rest}
    />
  );
};

export {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
};
