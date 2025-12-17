"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import CodeEditor, { CodeEditorHandle, DEFAULT_CODE } from "@/components/editor";
import { Separator } from "@/components/ui/separator";
import * as esbuild from "esbuild-wasm";
import { LayoutTemplate, Loader2, RotateCcw } from "lucide-react";
import { Kbd } from "./ui/kbd";
import { Spinner } from "./ui/spinner";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText } from "./ui/input-group";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { Textarea } from "./ui/textarea";

interface PlaygroundProps {
    initialFiles: Record<string, string>;
}

// Use a global promise to ensure initialize is called only once per application lifecycle
let initPromise: Promise<void> | null = null;

export default function Playground({ initialFiles }: PlaygroundProps) {
    const [code, setCode] = useState(DEFAULT_CODE);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const editorRef = useRef<CodeEditorHandle>(null);
    const [isReady, setIsReady] = useState(false);
    const [componentUrls, setComponentUrls] = useState<Record<string, string>>({});

    const [isCompiling, setIsCompiling] = useState(false);

    useEffect(() => {
        if (!initPromise) {
            initPromise = esbuild.initialize({
                wasmURL: "/esbuild.wasm",
                worker: true,
            });
        }

        initPromise
            .then(() => setIsReady(true))
            .catch((err) => console.error("Esbuild init failed:", err));
    }, []);

    // Proccess initial files once when ready
    useEffect(() => {
        if (!isReady) return;

        const processFiles = async () => {
            const urls: Record<string, string> = {};
            const exportLines: string[] = [];

            try {
                // Transpile each component and utility file
                for (const [path, content] of Object.entries(initialFiles)) {
                    if (path === "lucide-react.d.ts") {
                        // Special handling for type definitions - don't transform or map to URL
                        // We just want it available for the editor
                        continue;
                    }

                    const result = await esbuild.transform(content, {
                        loader: "tsx",
                        target: "es2015",
                    });

                    // Fix imports in the transformed code
                    // We need to replace local imports with the object URLs or skipped for now
                    // A simpler approach for the playground: 
                    // We'll create a simple resolution map.
                    // However, for components importing other components (e.g. valid 'import { cn } from "@/lib/utils"'),
                    // we need to make sure the paths align with the import map we'll generate.

                    const blob = new Blob([result.code], { type: "text/javascript" });
                    const url = URL.createObjectURL(blob);

                    // Map based on original path
                    // lib/utils.ts -> @/lib/utils
                    // components/ui/button.tsx -> @/components/ui/button

                    let importMapKey = "";
                    if (path === "lib/utils.ts") {
                        importMapKey = "@/lib/utils";
                    } else if (path.startsWith("components/ui/")) {
                        const basename = path.replace("components/ui/", "").replace(/\.tsx?$/, "");
                        importMapKey = `@/components/ui/${basename}`;

                        // Add to main barrel export
                        // We'll trust the component name matches the export or use *
                        exportLines.push(`export * from "${importMapKey}";`);
                    } else if (path.startsWith("hooks/")) {
                        const basename = path.replace("hooks/", "").replace(/\.tsx?$/, "");
                        importMapKey = `@/hooks/${basename}`;
                    }

                    if (importMapKey) {
                        urls[importMapKey] = url;
                    }
                }

                // Create the main barrel file for "@ui"
                const barrelCode = exportLines.join("\n");
                const barrelBlob = new Blob([barrelCode], { type: "text/javascript" });
                urls["@ui"] = URL.createObjectURL(barrelBlob);

                setComponentUrls(urls);
            } catch (err) {
                console.error("Error processing initial files:", err);
            }
        };

        processFiles();
    }, [isReady, initialFiles]);

    const [customCss, setCustomCss] = useState("");

    // We'll keep the default CSS in a ref or constant so we can fall back to it or merge it
    // But the user request implies overriding. 
    // Let's move the hardcoded CSS to a constant and use valid state behavior.


    // Extracted default CSS for clarity
    const defaultCss = `
                :root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.1450 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.1450 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.1450 0 0);
  --primary: oklch(0.2050 0 0);
  --primary-foreground: oklch(0.9850 0 0);
  --secondary: oklch(0.9700 0 0);
  --secondary-foreground: oklch(0.2050 0 0);
  --muted: oklch(0.9700 0 0);
  --muted-foreground: oklch(0.5560 0 0);
  --accent: oklch(0.9700 0 0);
  --accent-foreground: oklch(0.2050 0 0);
  --destructive: oklch(0.5770 0.2450 27.3250);
  --destructive-foreground: oklch(1 0 0);
  --border: oklch(0.9220 0 0);
  --input: oklch(0.9220 0 0);
  --ring: oklch(0.7080 0 0);
  --chart-1: oklch(0.8100 0.1000 252);
  --chart-2: oklch(0.6200 0.1900 260);
  --chart-3: oklch(0.5500 0.2200 263);
  --chart-4: oklch(0.4900 0.2200 264);
  --chart-5: oklch(0.4200 0.1800 266);
  --sidebar: oklch(0.9850 0 0);
  --sidebar-foreground: oklch(0.1450 0 0);
  --sidebar-primary: oklch(0.2050 0 0);
  --sidebar-primary-foreground: oklch(0.9850 0 0);
  --sidebar-accent: oklch(0.9700 0 0);
  --sidebar-accent-foreground: oklch(0.2050 0 0);
  --sidebar-border: oklch(0.9220 0 0);
  --sidebar-ring: oklch(0.7080 0 0);
  --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  --font-serif: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  --radius: 0.625rem;
  --shadow-x: 0;
  --shadow-y: 1px;
  --shadow-blur: 3px;
  --shadow-spread: 0px;
  --shadow-opacity: 0.1;
  --shadow-color: oklch(0 0 0);
  --shadow-2xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
  --shadow-xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
  --shadow-sm: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 1px 2px -1px hsl(0 0% 0% / 0.10);
  --shadow: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 1px 2px -1px hsl(0 0% 0% / 0.10);
  --shadow-md: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 2px 4px -1px hsl(0 0% 0% / 0.10);
  --shadow-lg: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 4px 6px -1px hsl(0 0% 0% / 0.10);
  --shadow-xl: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 8px 10px -1px hsl(0 0% 0% / 0.10);
  --shadow-2xl: 0 1px 3px 0px hsl(0 0% 0% / 0.25);
  --tracking-normal: 0em;
  --spacing: 0.25rem;
}

.dark {
  --background: oklch(0.1450 0 0);
  --foreground: oklch(0.9850 0 0);
  --card: oklch(0.2050 0 0);
  --card-foreground: oklch(0.9850 0 0);
  --popover: oklch(0.2690 0 0);
  --popover-foreground: oklch(0.9850 0 0);
  --primary: oklch(0.9220 0 0);
  --primary-foreground: oklch(0.2050 0 0);
  --secondary: oklch(0.2690 0 0);
  --secondary-foreground: oklch(0.9850 0 0);
  --muted: oklch(0.2690 0 0);
  --muted-foreground: oklch(0.7080 0 0);
  --accent: oklch(0.3710 0 0);
  --accent-foreground: oklch(0.9850 0 0);
  --destructive: oklch(0.7040 0.1910 22.2160);
  --destructive-foreground: oklch(0.9850 0 0);
  --border: oklch(0.2750 0 0);
  --input: oklch(0.3250 0 0);
  --ring: oklch(0.5560 0 0);
  --chart-1: oklch(0.8100 0.1000 252);
  --chart-2: oklch(0.6200 0.1900 260);
  --chart-3: oklch(0.5500 0.2200 263);
  --chart-4: oklch(0.4900 0.2200 264);
  --chart-5: oklch(0.4200 0.1800 266);
  --sidebar: oklch(0.2050 0 0);
  --sidebar-foreground: oklch(0.9850 0 0);
  --sidebar-primary: oklch(0.4880 0.2430 264.3760);
  --sidebar-primary-foreground: oklch(0.9850 0 0);
  --sidebar-accent: oklch(0.2690 0 0);
  --sidebar-accent-foreground: oklch(0.9850 0 0);
  --sidebar-border: oklch(0.2750 0 0);
  --sidebar-ring: oklch(0.4390 0 0);
  --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji';
  --font-serif: ui-serif, Georgia, Cambria, "Times New Roman", Times, serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  --radius: 0.625rem;
  --shadow-x: 0;
  --shadow-y: 1px;
  --shadow-blur: 3px;
  --shadow-spread: 0px;
  --shadow-opacity: 0.1;
  --shadow-color: oklch(0 0 0);
  --shadow-2xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
  --shadow-xs: 0 1px 3px 0px hsl(0 0% 0% / 0.05);
  --shadow-sm: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 1px 2px -1px hsl(0 0% 0% / 0.10);
  --shadow: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 1px 2px -1px hsl(0 0% 0% / 0.10);
  --shadow-md: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 2px 4px -1px hsl(0 0% 0% / 0.10);
  --shadow-lg: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 4px 6px -1px hsl(0 0% 0% / 0.10);
  --shadow-xl: 0 1px 3px 0px hsl(0 0% 0% / 0.10), 0 8px 10px -1px hsl(0 0% 0% / 0.10);
  --shadow-2xl: 0 1px 3px 0px hsl(0 0% 0% / 0.25);
  --tracking-normal: 0em;
  --spacing: 0.25rem;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);

  --font-sans: var(--font-sans);
  --font-mono: var(--font-mono);
  --font-serif: var(--font-serif);

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);

  --shadow-2xs: var(--shadow-2xs);
  --shadow-xs: var(--shadow-xs);
  --shadow-sm: var(--shadow-sm);
  --shadow: var(--shadow);
  --shadow-md: var(--shadow-md);
  --shadow-lg: var(--shadow-lg);
  --shadow-xl: var(--shadow-xl);
  --shadow-2xl: var(--shadow-2xl);
}
    `;

    const updatePreview = async (inputCode: string, cssOverride?: string) => {
        if (!iframeRef.current || !isReady || Object.keys(componentUrls).length === 0) return;

        setIsCompiling(true);
        try {
            const result = await esbuild.transform(inputCode, {
                loader: "tsx",
                target: "es2015",
            });

            const userCodeBlob = new Blob([result.code], { type: "text/javascript" });
            const userCodeUrl = URL.createObjectURL(userCodeBlob);

            // Create a shim for "radix-ui" to re-export specific primitives
            // This is needed because the project uses 'import { Slot } from "radix-ui"' 
            // but esm.sh/radix-ui might not export namespaces as expected.
            const radixPackages = [
                "accordion", "alert-dialog", "aspect-ratio", "avatar", "checkbox", "collapsible", "context-menu",
                "dialog", "dropdown-menu", "hover-card", "label", "menubar", "navigation-menu", "popover",
                "progress", "radio-group", "scroll-area", "select", "separator", "slider", "slot", "switch",
                "tabs", "toast", "toggle", "toggle-group", "tooltip"
            ];

            const toPascalCase = (str: string) => str.replace(/(^\w|-\w)/g, (g) => g.replace(/-/, "").toUpperCase());

            // We need to special case "slot" because @radix-ui/react-slot exports "Slot" but not "Root"
            // while other primitives usually export "Root". shadcn components often use Slot.Root.
            const radixShimCode = `
                ${radixPackages.map(pkg => `import * as ${toPascalCase(pkg)}Ns from "https://esm.sh/@radix-ui/react-${pkg}?external=react,react-dom";`).join("\n")}
                
                const Slot = { ...SlotNs, Root: SlotNs.Slot };
                ${radixPackages.filter(p => p !== 'slot').map(pkg => `const ${toPascalCase(pkg)} = ${toPascalCase(pkg)}Ns;`).join("\n")}

                export { ${radixPackages.map(pkg => toPascalCase(pkg)).join(", ")} };
            `;
            const radixShimBlob = new Blob([radixShimCode], { type: "text/javascript" });
            const radixShimUrl = URL.createObjectURL(radixShimBlob);

            // Construct import map
            const imports = {
                "react": "https://esm.sh/react@18.3.1",
                "react/jsx-runtime": "https://esm.sh/react@18.3.1/jsx-runtime?external=react",
                "react-dom": "https://esm.sh/react-dom@18.3.1?external=react",
                "react-dom/client": "https://esm.sh/react-dom@18.3.1/client?external=react",
                "clsx": "https://esm.sh/clsx?external=react,react-dom",
                "tailwind-merge": "https://esm.sh/tailwind-merge?external=react,react-dom",
                "class-variance-authority": "https://esm.sh/class-variance-authority?external=react,react-dom",
                "lucide-react": "https://esm.sh/lucide-react@0.468.0?external=react,react-dom",
                "react-day-picker": "https://esm.sh/react-day-picker?external=react,react-dom",
                "date-fns": "https://esm.sh/date-fns?external=react,react-dom",
                "cmdk": "https://esm.sh/cmdk?external=react,react-dom",
                "embla-carousel-react": "https://esm.sh/embla-carousel-react?external=react,react-dom",
                "recharts": "https://esm.sh/recharts?external=react,react-dom",
                "sonner": "https://esm.sh/sonner?external=react,react-dom",
                "vaul": "https://esm.sh/vaul?external=react,react-dom",
                "input-otp": "https://esm.sh/input-otp?external=react,react-dom",
                "@base-ui/react": "https://esm.sh/@base-ui/react?external=react,react-dom",
                "react-resizable-panels": "https://esm.sh/react-resizable-panels?external=react,react-dom",
                "next-themes": "https://esm.sh/next-themes?external=react,react-dom",
                "radix-ui": radixShimUrl,
                ...componentUrls
            };

            // Also map individual packages just in case specific files import them directly
            radixPackages.forEach(pkg => {
                // @ts-ignore
                imports[`@radix-ui/react-${pkg}`] = `https://esm.sh/@radix-ui/react-${pkg}?external=react,react-dom`;
            });

            // Use the override if provided (from button click) or the state, or fallback to default
            const cssToUse = cssOverride !== undefined ? cssOverride : (customCss || defaultCss);

            const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="UTF-8" />
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <script src="https://unpkg.com/@tailwindcss/browser@4"></script>
            <style type="text/tailwindcss">
${cssToUse}
            </style>
            <script type="importmap">
              {
                "imports": ${JSON.stringify(imports, null, 2)}
              }
            </script>
            <script>
                window.onerror = function(message, source, lineno, colno, error) {
                    document.body.innerHTML += '<div style="color: red; padding: 10px; border-top: 1px solid #ccc;">Global Error: ' + message + '</div>';
                };
            </script>
          </head>
          <body>
            <div id="root"></div>
            <script type="module">
              import React from 'react';
              import { createRoot } from 'react-dom/client';

              async function run() {
                try {
                  const module = await import("${userCodeUrl}");
                  const App = module.default;
                  if (!App) throw new Error("No default export found");
                  const root = createRoot(document.getElementById('root'));
                  root.render(React.createElement(App));
                } catch (e) {
                  document.body.innerHTML = '<div style="color: red; padding: 10px;">Runtime Error: ' + e.message + '</div>';
                  console.error(e);
                }
              }
              run();
            </script>
          </body>
        </html>
      `;

            iframeRef.current.srcdoc = html;
        } catch (err) {
            // console.error("Compilation error:", err); // Suppress log to avoid Next.js error overlay
            if (iframeRef.current) {
                iframeRef.current.srcdoc = `
            <html>
                <body style="color: red; font-family: monospace; padding: 10px;">
                    <h3>Compilation Error</h3>
                    <pre>${(err as Error).message}</pre>
                </body>
            </html>`;
            }
        } finally {
            setIsCompiling(false);
        }
    };

    useEffect(() => {
        if (Object.keys(componentUrls).length > 0) {
            const timer = setTimeout(() => {
                updatePreview(code);
            }, 800);
            return () => clearTimeout(timer);
        }
    }, [code, componentUrls]); // We don't add customCss here to avoid re-compiling just for CSS state change if we don't want auto-update on type, 
    // but actually we probably DO want to update when customCss changes IF we saved it.
    // But we'll handle explicit save for the dialog.

    // Effect to update validation if customCss changes? No, updatePreview uses the state value.
    // If we want to support hot-reloading CSS we could add customCss to dependency, 
    // but typically we wait for "Save". 
    // Let's stick to Save button triggers for now.

    const cssPlaceholder = `:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.1450 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.1450 0 0);
  /* And more */
}
.dark {
  --background: oklch(0.1450 0 0);
  --foreground: oklch(0.9850 0 0);
  --card: oklch(0.2050 0 0);
  --card-foreground: oklch(0.9850 0 0);
  /* And more */
}
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  /* And more */
}`;
    // Temp state for the dialog
    const [tempCss, setTempCss] = useState("");

    const handleSaveCss = () => {
        setCustomCss(tempCss);
        updatePreview(code, tempCss);
        setIsOpen(false);
    }

    // We need open state control for the dialog to close it
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="min-h-svh w-full h-full flex">
            <div className="flex-1 flex flex-col">
                <div className="flex items-center justify-between">
                    <div className="px-2 py-1">
                        <Kbd>main.tsx</Kbd>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" onClick={() => editorRef.current?.format()}>
                            Format
                        </Button>
                        <Button variant="outline" onClick={() => setCode(DEFAULT_CODE)}>
                            Reset
                        </Button>
                    </div>
                </div>
                <Separator />
                <div className="flex-1 relative overflow-hidden">
                    <CodeEditor ref={editorRef} value={code} onChange={setCode} files={initialFiles} />
                </div>
            </div>
            <Separator orientation="vertical" />
            <div className="flex-1 flex flex-col">
                <div className="w-full grid grid-cols-3 items-center">
                    <div className="px-2 py-1 flex items-center gap-2 pointer-events-none select-none">
                        <h2>Preview</h2>
                        {(!isReady || isCompiling) && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
                    </div>
                    <div className="">
                        <InputGroup className="gap-2">
                            <InputGroupAddon>
                                <LayoutTemplate />
                            </InputGroupAddon>
                            <InputGroupText className="w-full">
                                <p className="pointer-events-none select-none">http://localhost:3000/</p>
                            </InputGroupText>
                            <InputGroupAddon align={"inline-end"}>
                                <InputGroupButton className="cursor-pointer" onClick={() => updatePreview(code)}>
                                    <RotateCcw />
                                </InputGroupButton>
                            </InputGroupAddon>
                        </InputGroup>
                    </div>
                    <div className="flex items-center justify-end">
                        <Dialog open={isOpen} onOpenChange={(val) => {
                            setIsOpen(val);
                            if (val) setTempCss(customCss); // Populate with only customCss on open
                        }}>
                            <DialogTrigger asChild>
                                <Button variant="outline">CSS</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>CSS</DialogTitle>
                                    <DialogDescription>
                                        Drop your custom shadcn ui css
                                    </DialogDescription>
                                </DialogHeader>
                                <div>
                                    <Textarea
                                        className="max-h-[500px] min-h-[300px]"
                                        placeholder={cssPlaceholder}
                                        value={tempCss}
                                        onChange={(e) => setTempCss(e.target.value)}
                                    />
                                </div>
                                <DialogFooter>
                                    <Button onClick={handleSaveCss}>Save</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
                <Separator />
                <div className="flex-1 bg-white relative">
                    {(!isReady || isCompiling) && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white/50 z-10">
                            <Spinner className="w-8 h-8 text-primary" />
                        </div>
                    )}
                    <iframe
                        ref={iframeRef}
                        className="w-full h-full border-none"
                        title="Preview"
                        sandbox="allow-scripts allow-same-origin"
                    />
                </div>
            </div>
        </div>
    );
}
