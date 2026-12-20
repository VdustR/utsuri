import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { createCssVariablesTheme } from "shiki/core";

const utsuriCssVarsTheme = createCssVariablesTheme({
  name: "utsuri-css-vars",
  variablePrefix: "--shiki-",
  variableDefaults: {},
  fontStyle: true,
});

let highlighterPromise: Promise<HighlighterCore> | null = null;

function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [utsuriCssVarsTheme],
      langs: [
        () => import("shiki/langs/typescript.mjs"),
        () => import("shiki/langs/tsx.mjs"),
        () => import("shiki/langs/css.mjs"),
        () => import("shiki/langs/html.mjs"),
        () => import("shiki/langs/json.mjs"),
        () => import("shiki/langs/bash.mjs"),
      ],
      engine: createJavaScriptRegexEngine(),
    });
  }
  return highlighterPromise;
}

const SUPPORTED_LANGS = new Set(["typescript", "ts", "tsx", "css", "html", "json", "bash", "sh"]);

export async function highlightCodeHtml(code: string, lang = "typescript"): Promise<string> {
  const normalized =
    lang.toLowerCase() === "ts" ? "typescript" : lang.toLowerCase() === "sh" ? "bash" : lang.toLowerCase();
  const safeLang = SUPPORTED_LANGS.has(normalized) ? normalized : "typescript";
  const highlighter = await getHighlighter();
  return highlighter.codeToHtml(code, {
    lang: safeLang,
    theme: "utsuri-css-vars",
  });
}
