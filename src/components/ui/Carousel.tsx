import {
  Carousel as UiCarousel,
  CarouselContent as UiCarouselContent,
  CarouselItem as UiCarouselItem,
  CarouselNext as UiCarouselNext,
  CarouselPlayToggle as UiCarouselPlayToggle,
  CarouselPrevious as UiCarouselPrevious,
  CarouselViewport as UiCarouselViewport,
} from "@ui-sdk/solid/carousel";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { omit } from "solid-js";
import { buttonVariants } from "~/components/ui/Button";

type CarouselProps = Omit<Parameters<typeof UiCarousel>[0], "class"> & {
  class?: string | undefined;
};

const Carousel = (props: CarouselProps) => {
  const rest = omit(props, "class");
  return <UiCarousel class={cn("relative", props.class)} {...rest} />;
};

type CarouselViewportProps = Omit<Parameters<typeof UiCarouselViewport>[0], "class"> & {
  class?: string | undefined;
};

const CarouselViewport = (props: CarouselViewportProps) => {
  const rest = omit(props, "class");
  // The viewport writes its own overflow and scroll-snap styles inline and
  // animates scrollLeft frame by frame. Do not add `scroll-smooth` here: each
  // frame's write would restart a native smooth scroll and the slides stall.
  return (
    <UiCarouselViewport
      class={cn("[scrollbar-width:none] [&::-webkit-scrollbar]:hidden", props.class)}
      {...rest}
    />
  );
};

type CarouselContentProps = Omit<Parameters<typeof UiCarouselContent>[0], "class"> & {
  class?: string | undefined;
};

const CarouselContent = (props: CarouselContentProps) => {
  const rest = omit(props, "class");
  return <UiCarouselContent class={cn("flex", props.class)} {...rest} />;
};

type CarouselItemProps = Omit<Parameters<typeof UiCarouselItem>[0], "class"> & {
  class?: string | undefined;
};

const CarouselItem = (props: CarouselItemProps) => {
  const rest = omit(props, "class");
  return (
    <UiCarouselItem
      class={cn("min-w-0 shrink-0 grow-0 basis-full snap-start", props.class)}
      {...rest}
    />
  );
};

type StepButtonVariants = VariantProps<typeof buttonVariants>;

type CarouselPreviousProps = Omit<Parameters<typeof UiCarouselPrevious>[0], "class"> &
  StepButtonVariants & {
    class?: string | undefined;
  };

const CarouselPrevious = (props: CarouselPreviousProps) => {
  const rest = omit(props, "class", "variant", "size");
  return (
    <UiCarouselPrevious
      aria-label="Previous slide"
      class={cn(
        buttonVariants({ variant: props.variant ?? "outline", size: props.size ?? "icon" }),
        "absolute left-4 top-1/2 -translate-y-1/2 size-10 touch-manipulation rounded-full",
        props.class,
      )}
      {...rest}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class={cn("size-4", (props.size ?? "icon") === "icon" && "size-6")}
        aria-hidden="true"
      >
        <path d="M5 12l14 0" />
        <path d="M5 12l6 6" />
        <path d="M5 12l6 -6" />
      </svg>
      <span class="sr-only">Previous slide</span>
    </UiCarouselPrevious>
  );
};

type CarouselNextProps = Omit<Parameters<typeof UiCarouselNext>[0], "class"> &
  StepButtonVariants & {
    class?: string | undefined;
  };

const CarouselNext = (props: CarouselNextProps) => {
  const rest = omit(props, "class", "variant", "size");
  return (
    <UiCarouselNext
      aria-label="Next slide"
      class={cn(
        buttonVariants({ variant: props.variant ?? "outline", size: props.size ?? "icon" }),
        "absolute right-4 top-1/2 -translate-y-1/2 size-10 touch-manipulation rounded-full",
        props.class,
      )}
      {...rest}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class={cn("size-4", (props.size ?? "icon") === "icon" && "size-6")}
        aria-hidden="true"
      >
        <path d="M5 12l14 0" />
        <path d="M13 18l6 -6" />
        <path d="M13 6l6 6" />
      </svg>
      <span class="sr-only">Next slide</span>
    </UiCarouselNext>
  );
};

export {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
  UiCarouselPlayToggle as CarouselPlayToggle,
};
