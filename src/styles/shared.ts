import { css } from "styled-system/css";

// Styles used by more than one component.

export const column = css({
	width: "100%",
	maxWidth: "calc(token(sizes.column) + var(--gutter) * 2)",
	marginInline: "auto",
	paddingInline: "var(--gutter)",
});

export const dot = css({ textStyle: "dot" });

export const jp = css({ color: "faint" });

export const srOnly = css({ srOnly: true });

// A list with the bullets and indents taken off.
export const bare = css({ listStyle: "none", margin: "0", padding: "0" });

// A panel with the PC-98 double rule.
export const panel = css({ bg: "panel", boxShadow: "window" });
