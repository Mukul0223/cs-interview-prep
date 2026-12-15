// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MarkdownView } from "./MarkdownView";

afterEach(() => {
  cleanup();
});

describe("MarkdownView", () => {
  it("renders headings, a list, and a GFM table as real elements", () => {
    const source = `
## Big-O Complexity

- O(1) constant time
- O(n) linear time

| Structure | Lookup |
| --- | --- |
| Hash Map | O(1) |
`;

    render(<MarkdownView source={source} />);

    expect(
      screen.getByRole("heading", { name: /big-o complexity/i }),
    ).toBeTruthy();
    expect(screen.getByRole("list")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("table")).toBeTruthy();
  });

  it("produces no script element when source contains <script>alert(1)</script>", () => {
    const { container } = render(
      <MarkdownView source={"Hello <script>alert(1)</script> world"} />,
    );

    expect(container.querySelector("script")).toBeNull();
  });

  it("produces no img element and no onerror attribute for HTML or Markdown images", () => {
    const source = `
<img src=x onerror="alert(1)">

![x](https://evil.example/a.png)
`;

    const { container } = render(<MarkdownView source={source} />);

    expect(container.querySelector("img")).toBeNull();

    const allElements = Array.from(container.querySelectorAll("*"));
    const hasOnerror = allElements.some((el) => el.hasAttribute("onerror"));
    expect(hasOnerror).toBe(false);
  });

  it("produces no link whose href starts with javascript:", () => {
    const { container } = render(
      <MarkdownView source="[click](javascript:alert(1))" />,
    );

    const links = Array.from(container.querySelectorAll("a"));
    const hasJavascriptHref = links.some((link) => {
      const href = link.getAttribute("href") ?? "";
      return href.trim().toLowerCase().startsWith("javascript:");
    });

    expect(hasJavascriptHref).toBe(false);
  });

  it('sets target="_blank" and a rel containing noopener on external links', () => {
    render(<MarkdownView source="[docs](https://example.com)" />);

    const link = screen.getByRole("link", { name: /docs/i });
    expect(link.getAttribute("target")).toBe("_blank");

    const rel = link.getAttribute("rel") ?? "";
    expect(rel.split(/\s+/)).toContain("noopener");
  });
});
