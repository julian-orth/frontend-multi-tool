"use client";

import { useEffect, useMemo } from "react";
import { useLocale } from "@/lib/contexts/locale-context";
import deLiteralsRaw from "@/public/locales/literals.de.json";
import enLiteralsRaw from "@/public/locales/literals.en.json";

type LiteralMap = Record<string, string>;

const deLiterals = deLiteralsRaw as LiteralMap;
const enLiterals = enLiteralsRaw as LiteralMap;

const TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label", "alt"];
const HTML_ENTITY_PATTERN =
  /&(?:amp|lt|gt|quot|apos|nbsp|copy|reg|trade|euro|#\d+|#x[0-9a-f]+);/gi;
// For every node the localizer rewrote: the source text and the translation
// it wrote. React may later change the same node (e.g. a status line going
// from "No matches found" to "Found 3 matches"); a restore must then leave the
// new text alone instead of reverting it to the stale source.
type Rewrite = { original: string; translated: string };
const originalText = new WeakMap<Text, Rewrite>();
const originalAttributes = new WeakMap<Element, Map<string, Rewrite>>();

export function decodeHtml(value: string): string {
  if (!value) return "";

  if (typeof document !== "undefined") {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = value;
    return textarea.value;
  }

  return value.replace(HTML_ENTITY_PATTERN, (match) => {
    const normalized = match.toLowerCase();

    switch (normalized) {
      case "&amp;":
        return "&";
      case "&lt;":
        return "<";
      case "&gt;":
        return ">";
      case "&quot;":
        return '"';
      case "&apos;":
        return "'";
      case "&nbsp;":
        return "\u00A0";
      case "&copy;":
        return "©";
      case "&reg;":
        return "®";
      case "&trade;":
        return "™";
      case "&euro;":
        return "€";
      default:
        if (normalized.startsWith("&#x")) {
          return String.fromCodePoint(parseInt(match.slice(3, -1), 16));
        }
        if (normalized.startsWith("&#")) {
          return String.fromCodePoint(Number(match.slice(2, -1)));
        }
        return match;
    }
  });
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function toLookupMap(map: LiteralMap): Map<string, string> {
  const lookup = new Map<string, string>();

  for (const [source, translated] of Object.entries(map)) {
    const sourceKey = normalizeText(decodeHtml(source));
    const translatedValue = decodeHtml(translated);
    if (!sourceKey || !translatedValue) continue;
    lookup.set(sourceKey, translatedValue);
  }

  return lookup;
}

function preserveEdgeWhitespace(original: string, translated: string): string {
  const leading = original.match(/^\s*/)?.[0] ?? "";
  const trailing = original.match(/\s*$/)?.[0] ?? "";
  return `${leading}${translated}${trailing}`;
}

function shouldSkipNode(node: Node): boolean {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest("script, style, textarea, input, select, option")) {
    return true;
  }

  return false;
}

function translateTextNodes(root: Node, map: Map<string, string>) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];

  while (walker.nextNode()) {
    const textNode = walker.currentNode as Text;
    if (shouldSkipNode(textNode)) continue;
    nodes.push(textNode);
  }

  for (const node of nodes) {
    const original = node.textContent ?? "";
    const normalized = normalizeText(original);
    if (!normalized) continue;

    const translated = map.get(normalized);
    if (!translated || translated === normalized) continue;

    const written = preserveEdgeWhitespace(original, translated);
    originalText.set(node, { original, translated: written });
    node.textContent = written;
  }
}

function translateAttributes(root: Element, map: Map<string, string>) {
  const selector = TRANSLATABLE_ATTRS.map((attr) => `[${attr}]`).join(",");
  const elements = root.matches(selector)
    ? [root, ...Array.from(root.querySelectorAll(selector))]
    : Array.from(root.querySelectorAll(selector));

  for (const element of elements) {
    for (const attr of TRANSLATABLE_ATTRS) {
      const current = element.getAttribute(attr);
      if (!current) continue;
      const normalized = normalizeText(current);
      const translated = map.get(normalized);
      if (!translated || translated === normalized) continue;

      const originals =
        originalAttributes.get(element) ?? new Map<string, Rewrite>();
      const written = preserveEdgeWhitespace(current, translated);
      originals.set(attr, { original: current, translated: written });
      originalAttributes.set(element, originals);
      element.setAttribute(attr, written);
    }
  }
}

function restoreOriginalValues(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const rewrite = originalText.get(node);
    if (!rewrite) continue;
    originalText.delete(node);
    // Only undo our own translation; text changed since then is newer.
    if (node.textContent === rewrite.translated) {
      node.textContent = rewrite.original;
    }
  }

  const selector = TRANSLATABLE_ATTRS.map((attr) => `[${attr}]`).join(",");
  const elements = root.matches(selector)
    ? [root, ...Array.from(root.querySelectorAll(selector))]
    : Array.from(root.querySelectorAll(selector));

  for (const element of elements) {
    const originals = originalAttributes.get(element);
    if (!originals) continue;

    originalAttributes.delete(element);
    for (const [attr, rewrite] of originals) {
      if (element.getAttribute(attr) === rewrite.translated) {
        element.setAttribute(attr, rewrite.original);
      }
    }
  }
}

export function localizeRoot(root: Element, lookup: Map<string, string>) {
  restoreOriginalValues(root);
  translateTextNodes(root, lookup);
  translateAttributes(root, lookup);
}

export function LiteralLocalizer() {
  const { locale } = useLocale();

  const lookup = useMemo(() => {
    if (typeof window === "undefined") {
      return new Map<string, string>();
    }

    if (locale === "de") return toLookupMap(deLiterals);
    return toLookupMap(enLiterals);
  }, [locale]);

  useEffect(() => {
    const root = document.getElementById("main-content");
    if (!root) return;

    let observer: MutationObserver;
    const runTranslation = () => {
      observer.disconnect();
      localizeRoot(root, lookup);
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRS,
      });
    };

    observer = new MutationObserver(runTranslation);
    runTranslation();

    return () => observer.disconnect();
  }, [lookup]);

  return null;
}
