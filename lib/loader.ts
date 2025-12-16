import fs from "fs/promises";
import path from "path";

export async function loadComponents() {
    const componentsDir = path.join(process.cwd(), "components/ui");
    const utilsPath = path.join(process.cwd(), "lib/utils.ts");

    const files: Record<string, string> = {};

    // Load lib/utils.ts
    try {
        const utilsContent = await fs.readFile(utilsPath, "utf-8");
        files["lib/utils.ts"] = utilsContent;
    } catch (error) {
        console.error("Error loading lib/utils.ts:", error);
    }

    // Load components/ui/*.tsx
    try {
        const componentFiles = await fs.readdir(componentsDir);
        for (const file of componentFiles) {
            if (file.endsWith(".tsx") || file.endsWith(".ts")) {
                const filePath = path.join(componentsDir, file);
                const content = await fs.readFile(filePath, "utf-8");
                files[`components/ui/${file}`] = content;
            }
        }
    } catch (error) {
        console.error("Error loading components:", error);
    }

    // Load hooks/*.ts
    const hooksDir = path.join(process.cwd(), "hooks");
    try {
        const hookFiles = await fs.readdir(hooksDir);
        for (const file of hookFiles) {
            if (file.endsWith(".ts") || file.endsWith(".tsx")) {
                const filePath = path.join(hooksDir, file);
                const content = await fs.readFile(filePath, "utf-8");
                files[`hooks/${file}`] = content;
            }
        }
    } catch (error) {
        console.error("Error loading hooks:", error);
    }

    // Load lucide-react exports for IntelliSense
    // We can't easily ship the d.ts, but we can list the icons.
    // We'll return a special file entry for it.
    try {
        // @ts-ignore
        const Lucide = await import("lucide-react");
        const iconNames = Object.keys(Lucide).filter(key => key !== "default" && key !== "createLucideIcon");
        const lucideDts = `
        import { FC, SVGProps } from 'react';
        export interface LucideProps extends SVGProps<SVGSVGElement> {
          size?: string | number;
          absoluteStrokeWidth?: boolean;
        }
        export type Icon = FC<LucideProps>;
        ${iconNames.map(name => `export const ${name}: Icon;`).join("\n")}
      `;
        files["lucide-react.d.ts"] = lucideDts;
    } catch (error) {
        console.error("Error loading lucide-react:", error);
        // Fallback
        files["lucide-react.d.ts"] = `
        import { FC, SVGProps } from 'react';
        export interface LucideProps extends SVGProps<SVGSVGElement> {}
        export type Icon = FC<LucideProps>;
        declare module 'lucide-react' {
            export const icons: any;
        }
      `;
    }

    return files;
}
