"use client";

import React, { useEffect, useRef } from "react";
import Editor, { useMonaco } from "@monaco-editor/react";

export const DEFAULT_CODE = `import React from 'react';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Input, Label, InputGroup, InputGroupAddon, InputGroupInput, InputGroupTextarea } from "@ui";
import { Mail, Github, Sun, Moon, Star, User, BookA } from "lucide-react";

export default function Page() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center py-24 px-4 sm:px-6 lg:px-8 space-y-12">

      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl">
          Welcome to the playground.
        </h1>
        <p className="text-xl text-muted-foreground max-w-[600px] mx-auto">
          Quick prototype to your shadcn/ui design in nextjs.
        </p>
      </div>

      <div className="w-full max-w-md">
        <Card className="group relative overflow-hidden transition-all hover:shadow-md hover:border-foreground/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-muted rounded-full">
                <Github className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-semibold leading-none tracking-tight">grenish/ui-playground</h3>
                <p className="text-sm text-muted-foreground">The open-source design system.</p>
              </div>
            </div>
            <Button variant="outline" size="sm" className="h-8 gap-1">
              <Star className="h-3.5 w-3.5 text-muted-foreground group-hover:text-yellow-400 transition-colors" />
              <span>Star</span>
              <span className="ml-1 text-muted-foreground tabular-nums">0</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-5xl">
        <Card className="w-full shadow-sm">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight">Create an account</CardTitle>
            <CardDescription>
              Enter your email below to create your account
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="••••••••"/>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full">
              <Mail className="mr-2 h-4 w-4" /> Create account
            </Button>
            <div className="relative w-full">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">
                  Or continue with
                </span>
              </div>
            </div>
            <Button variant="outline" className="w-full">
              <Github className="mr-2 h-4 w-4" /> Github
            </Button>
          </CardFooter>
        </Card>

        <Card className="w-full shadow-sm flex flex-col pb-0">
          <CardHeader>
            <CardTitle className="text-lg">Profile Settings</CardTitle>
            <CardDescription>Manage your public profile and bio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 flex-1">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <InputGroup>
                <InputGroupAddon>
                  <User />
                </InputGroupAddon>
                <InputGroupInput type="text" placeholder="johndoe" />
              </InputGroup>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <InputGroup>
                <InputGroupAddon>
                  <BookA />
                </InputGroupAddon>
                <InputGroupTextarea placeholder="I love jane doe, and I think I might be a psycho. HELP ME" className="max-h-[100px]" />
              </InputGroup>
            </div>
          </CardContent>
          <CardFooter className="justify-between border-t bg-muted/50 pb-4">
            <p className="text-sm text-muted-foreground">Last updated 2 days ago</p>
            <Button size="sm">Save Changes</Button>
          </CardFooter>
        </Card>
      </div>

      <ThemeSwitcher />
    </div>
  )
}

const ThemeSwitcher = () => {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const root = window.document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [isDark]);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Button
        variant="outline"
        size="icon"
        onClick={() => setIsDark(!isDark)}
        className="rounded-full h-12 w-12 shadow-lg bg-background hover:bg-accent border-2"
      >
        {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        <span className="sr-only">Toggle theme</span>
      </Button>
    </div>
  )
}`;

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  files?: Record<string, string>;
}

export interface CodeEditorHandle {
  format: () => void;
}

const CodeEditor = React.forwardRef<CodeEditorHandle, CodeEditorProps>(({ value, onChange, files }, ref) => {
  const monaco = useMonaco();
  const editorRef = useRef<any>(null);

  React.useImperativeHandle(ref, () => ({
    format: () => {
      editorRef.current?.getAction("editor.action.formatDocument")?.run();
    }
  }));

  useEffect(() => {
    if (!monaco) return;

    // 1) ensure TSX parsing + compiler options (JSX support)
    const ts = monaco.languages.typescript as any;
    ts.typescriptDefaults.setCompilerOptions({
      jsx: ts.JsxEmit.React,
      jsxFactory: "React.createElement",
      reactNamespace: "React",
      allowNonTsExtensions: true,
      allowJs: true,
      target: ts.ScriptTarget.Latest,
      moduleResolution: ts.ModuleResolutionKind.NodeJs,
      module: ts.ModuleKind.CommonJS,
      noEmit: true,
      esModuleInterop: true,
      baseUrl: "file:///",
      paths: {
        "@ui": ["components/ui/index"], // Map @ui to the virtual index file
        "@/lib/utils": ["lib/utils"], // Map @/lib/utils to lib/utils
        "@/hooks/*": ["hooks/*"], // Map @/hooks/* to hooks/*
        // Map everything else in components/ui to relative paths if needed, but the index covers usage via @ui.
      }
    });

    // 2) add lightweight type defs for globals

    // Add Component definitions
    if (files) {
      Object.entries(files).forEach(([path, content]) => {
        if (path === "lucide-react.d.ts") {
          ts.typescriptDefaults.addExtraLib(content, "file:///node_modules/@types/lucide-react/index.d.ts");
          // Also declare module mapping
          ts.typescriptDefaults.addExtraLib(`declare module "lucide-react" { export * from "file:///node_modules/@types/lucide-react/index.d.ts"; } `, "file:///node_modules/lucide-react.d.ts");
          return;
        }
        // path is like "components/ui/button.tsx"
        // content is the file content
        ts.typescriptDefaults.addExtraLib(content, "file:///" + path);
      });
    }

    // Create the virtual barrel file
    const componentExports = files
      ? Object.keys(files)
        .filter(p => p.startsWith("components/ui/"))
        .map(p => {
          const name = p.replace("components/ui/", "").replace(/\.tsx?$/, "");
          // export * from "./button" -> resolves to file:///components/ui/button.tsx due to location of index ts
          return `export * from "./${name}"; `;
        })
        .join("\n")
      : "";

    // Add the virtual index file at file:///components/ui/index.ts
    // This allows "./button" to resolve to sibling "button.tsx"
    ts.typescriptDefaults.addExtraLib(componentExports, "file:///components/ui/index.ts");

    ts.typescriptDefaults.addExtraLib(
      `
declare module 'react' {
  export = React;
}
declare namespace React {
  function createElement(type: any, props?: any, ...children: any[]): any;
  type ComponentType<P = any> = any;
}
`,
      "file:///globals.d.ts",
    );

    // 3) define a custom theme (optional)
    monaco.editor.defineTheme("night-owl", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "c792ea" },
        { token: "identifier", foreground: "82aaff" },
        { token: "string", foreground: "ecc48d" },
        { token: "number", foreground: "f78c6c" },
      ],
      colors: {
        "editor.background": "#0f1720",
        "editor.foreground": "#d6deeb",
      },
    });
  }, [monaco]);

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        defaultLanguage="typescript"
        path="file:///main.tsx"
        value={value}
        onChange={(v) => onChange(v ?? "")}
        theme="night-owl"
        onMount={(editor, monaco) => {
          editorRef.current = editor;

          // Auto-closing tags logic
          editor.onDidChangeModelContent((e) => {
            if (e.changes.length === 0) return;
            const change = e.changes[0];

            // Check if the last typed char was '>'
            if (change.text === ">") {
              const model = editor.getModel();
              if (!model) return;

              const position = editor.getPosition();
              if (!position) return;

              // Get line content up to cursor
              const lineContent = model.getLineContent(position.lineNumber);

              const textUpToCursor = lineContent.substring(0, position.column);
              if (textUpToCursor.endsWith("/>")) return; // Self-closing

              // Match <TagName ... >
              const match = textUpToCursor.match(/<([a-zA-Z0-9]+)(?:\s[^>]*)?>$/);

              if (match) {
                const tagName = match[1];
                const voids = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"];
                if (voids.includes(tagName.toLowerCase())) return;

                // Insert closing tag
                const closingTag = `</${tagName}> `;

                // Use executeEdits to enable undo stack support
                editor.executeEdits("auto-close-tag", [{
                  range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column),
                  text: closingTag,
                  forceMoveMarkers: true
                }]);

                // Move cursor back inside the tag
                // <div | ></div>
                editor.setPosition({
                  lineNumber: position.lineNumber,
                  column: position.column
                });
              }
            }
          });
        }}
        options={{
          minimap: { enabled: false },
          tabSize: 2,
          wordWrap: "on",
          formatOnPaste: true,
          formatOnType: true,
          autoClosingBrackets: "always",
          autoClosingQuotes: "always",
          bracketPairColorization: { enabled: true },
          folding: true,
          theme: "night-owl",
          overviewRulerLanes: 0,
          occurrencesHighlight: "singleFile",
          scrollBeyondLastLine: false,
        }}
      />
    </div>
  );
});

export default CodeEditor;
