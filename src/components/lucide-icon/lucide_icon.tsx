import { ClassList, component$, useStylesScoped$ } from "@builder.io/qwik";
import styles from "./lucide_icon.scss?inline";
import type { IconNode } from "lucide";

/// Taken from lucide's source code ^^
const LUCIDE_DEFAULT_ATTRIBUTES = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 2,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
} as const;

const LucideIcon = component$<{
  icon: IconNode;
  size?: number | string;
  width?: number;
  outline?: Readonly<{ size: number; color: string }>;
  class?: ClassList,
}>(props => {
  useStylesScoped$(styles);

  const svgProps = {
    ...LUCIDE_DEFAULT_ATTRIBUTES,

    width: typeof props.size === "string" ? props.size : LUCIDE_DEFAULT_ATTRIBUTES.width * (props.size??1),
    height: typeof props.size === "string" ? props.size : LUCIDE_DEFAULT_ATTRIBUTES.height * (props.size??1),
    "stroke-width": props.width ?? LUCIDE_DEFAULT_ATTRIBUTES["stroke-width"],
  } as const;

  // Hidden from screen readers: an icon is drawn in a button or a link that
  // names what it does, or sits beside text saying the same.
  if (props.outline === undefined) {
    return (
      <svg {...svgProps} class={props.class} aria-hidden="true">
        {props.icon.map(([Tag, props], i) => (
          <Tag key={i} {...props}/>
        ))}
      </svg>
    );
  }

  return (
    <div class={["lucide-icon", props.class]} aria-hidden="true">
      {props.outline ? (
        <div class="other">
          <svg
            {...svgProps}
            overflow="visible"
            stroke-width={ 2 * props.outline.size }
            style={{ color: props.outline.color }}
          >
            {props.icon.map(([Tag, props], i) => (
              <Tag key={i} {...props}/>
            ))}
          </svg>
        </div>
      ) : null}
      <svg {...svgProps}>
        {props.icon.map(([Tag, props], i) => (
          <Tag key={i} {...props}/>
        ))}
      </svg>
    </div>
  );
});

export default LucideIcon;
