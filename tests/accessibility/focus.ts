// Focus visible (WCAG 2.4.7, level AA): the checker leaves it out, so it is measured here.

export const MIN_FOCUS_CONTRAST = 3;

/** The computed look of an element, read in the browser. */
export interface FocusLook {
  readonly outlineStyle: string;
  readonly outlineWidth: string;
  readonly outlineColor: string;
  readonly outlineOffset: string;
  readonly boxShadow: string;
  readonly borderColor: string;
  readonly background: string;
  readonly surroundingBackground: string;
}

/** Runs in the browser: it must not reference anything outside its body. */
export function readFocusLook(element: Element): FocusLook {
  const [background = '', surroundingBackground = ''] = [element, element.parentElement].map(
    (start) => {
      for (let node = start; node; node = node.parentElement) {
        const color = getComputedStyle(node).backgroundColor;
        if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') {
          return color;
        }
      }
      return 'rgb(255, 255, 255)';
    },
  );
  const style = getComputedStyle(element);
  return {
    outlineStyle: style.outlineStyle,
    outlineWidth: style.outlineWidth,
    outlineColor: style.outlineColor,
    outlineOffset: style.outlineOffset,
    boxShadow: style.boxShadow,
    borderColor: style.borderTopColor,
    background,
    surroundingBackground,
  };
}

/** Returns why the focus is not visible enough, or undefined when it is. */
export function judgeFocus(before: FocusLook, after: FocusLook): string | undefined {
  const contrasts = indicatorContrasts(before, after);
  if (contrasts.length === 0) {
    return 'its look does not change when it takes the focus';
  }
  const best = Math.max(...contrasts);
  return best < MIN_FOCUS_CONTRAST
    ? `focus indicator contrast ${best.toFixed(2)}:1 is below ${MIN_FOCUS_CONTRAST}:1`
    : undefined;
}

function indicatorContrasts(before: FocusLook, after: FocusLook): number[] {
  const contrasts: number[] = [];
  if (hasOutline(after) && !sameOutline(before, after)) {
    const behind =
      parseFloat(after.outlineOffset) < 0 ? after.background : after.surroundingBackground;
    contrasts.push(contrastRatio(after.outlineColor, behind));
  }
  if (after.boxShadow !== 'none' && after.boxShadow !== before.boxShadow) {
    contrasts.push(contrastRatio(firstColor(after.boxShadow), after.surroundingBackground));
  }
  if (after.borderColor !== before.borderColor) {
    contrasts.push(contrastRatio(after.borderColor, after.surroundingBackground));
  }
  if (after.background !== before.background) {
    contrasts.push(contrastRatio(after.background, before.background));
  }
  return contrasts;
}

function hasOutline(look: FocusLook): boolean {
  return look.outlineStyle !== 'none' && parseFloat(look.outlineWidth) > 0;
}

function sameOutline(a: FocusLook, b: FocusLook): boolean {
  return (
    a.outlineStyle === b.outlineStyle &&
    a.outlineWidth === b.outlineWidth &&
    a.outlineColor === b.outlineColor
  );
}

function firstColor(value: string): string {
  return /rgba?\([^)]*\)/.exec(value)?.[0] ?? value;
}

export function contrastRatio(a: string, b: string): number {
  const [first, second] = [luminance(a), luminance(b)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const CHANNEL_WEIGHTS = [0.2126, 0.7152, 0.0722];

function luminance(color: string): number {
  const channels = /rgba?\(([^)]*)\)/
    .exec(color)?.[1]
    ?.split(/[\s,/]+/)
    .slice(0, 3);
  if (channels?.length !== 3) {
    throw new Error(`Cannot read the colour "${color}"`);
  }
  return channels.reduce(
    (sum, channel, index) => sum + (CHANNEL_WEIGHTS[index] ?? 0) * linearChannel(channel),
    0,
  );
}

function linearChannel(channel: string): number {
  const value = Number(channel) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
