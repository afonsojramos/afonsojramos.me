import { Button as UiButton } from "@ui-sdk/solid/button";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { omit } from "solid-js";
import { buttonVariants } from "~/components/ui/button-variants";

type UiButtonProps = Parameters<typeof UiButton>[0];

type ButtonProps = Omit<UiButtonProps, "class"> &
  VariantProps<typeof buttonVariants> & {
    class?: string | undefined;
  };

const Button = (props: ButtonProps) => {
  const rest = omit(props, "variant", "size", "class");
  return (
    <UiButton
      class={cn(buttonVariants({ variant: props.variant, size: props.size }), props.class)}
      {...rest}
    />
  );
};

export type { ButtonProps };
export { Button, buttonVariants };
