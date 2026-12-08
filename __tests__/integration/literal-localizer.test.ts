import { describe, expect, it } from "vitest";
import { decodeHtml, localizeRoot } from "@/components/literal-localizer";

describe("literal localizer HTML decoding", () => {
  it("decodes HTML entities without relying on document", () => {
    expect(decodeHtml("It&apos;s commonly used")).toBe("It's commonly used");
    expect(decodeHtml("&amp;lt;")).toBe("&lt;");
    expect(decodeHtml("&lt;tag&gt;")).toBe("<tag>");
  });

  it("restores source text before applying the next locale", () => {
    const root = document.createElement("div");
    root.textContent = "Werkzeug suchen";

    localizeRoot(root, new Map([["Werkzeug suchen", "Search tools"]]));
    expect(root.textContent).toBe("Search tools");

    localizeRoot(root, new Map());
    expect(root.textContent).toBe("Werkzeug suchen");
  });

  it("keeps text that changed after it was translated", () => {
    const root = document.createElement("div");
    const status = document.createElement("p");
    status.textContent = "No matches found";
    root.append(status);
    const lookup = new Map([
      ["No matches found", "Keine Treffer gefunden"],
      ["Placeholder", "Platzhalter"],
    ]);

    localizeRoot(root, lookup);
    expect(status.textContent).toBe("Keine Treffer gefunden");

    // React updates the same text node in place.
    status.firstChild!.textContent = "Found 3 matches";
    localizeRoot(root, lookup);
    expect(status.textContent).toBe("Found 3 matches");

    const input = document.createElement("input");
    input.setAttribute("placeholder", "Placeholder");
    root.append(input);
    localizeRoot(root, lookup);
    expect(input.getAttribute("placeholder")).toBe("Platzhalter");
    input.setAttribute("placeholder", "Something else");
    localizeRoot(root, lookup);
    expect(input.getAttribute("placeholder")).toBe("Something else");
  });
});
