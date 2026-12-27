import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Glob } from "bun";
import ts from "typescript";
import { LOCALES, type Locale } from "@workspace/shared/locale/common";

// Reads every translation table from the source, so a new file or key is checked without touching this test.

const SERVER_LOCALES = import.meta.dir;
const SHARED_LOCALES = join(dirname(Bun.resolveSync("@workspace/shared/locale/common", import.meta.dir)), "..");

type Tables = Record<Locale, Record<string, string>>;

const unwrap = (node: ts.Expression | undefined): ts.Expression | undefined =>
    node && (ts.isSatisfiesExpression(node) || ts.isAsExpression(node)) ? unwrap(node.expression) : node;

/** { a: { b: "text" } } -> { "a.b": "text" } */
const flatten = (object: ts.ObjectLiteralExpression, prefix = ""): Record<string, string> =>
    Object.assign({}, ...object.properties.map((property) => {
        if (!ts.isPropertyAssignment(property)) throw new Error(`Unexpected entry: ${property.getText()}`);
        const key = prefix + property.name.getText();
        const value = property.initializer;
        if (ts.isObjectLiteralExpression(value)) return flatten(value, `${key}.`);
        if (ts.isStringLiteralLike(value)) return { [key]: value.text };
        throw new Error(`Unexpected value of ${key}`);
    }));

const parse = (file: string) => ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);

const TABLE_NAME = new RegExp(`^(${LOCALES.join("|")})(Labels)?$`);

/** Shared files: `const en/lo/th/zh` and `const enLabels/loLabels/...` at the top level. */
const sharedTables = (file: string): Tables[] => {
    const objects = new Map<string, Record<string, string>>();
    for (const statement of parse(file).statements) {
        if (!ts.isVariableStatement(statement)) continue;
        for (const { name, initializer } of statement.declarationList.declarations) {
            const value = unwrap(initializer);
            if (TABLE_NAME.test(name.getText()) && value && ts.isObjectLiteralExpression(value)) objects.set(name.getText(), flatten(value));
        }
    }
    return ["", "Labels"]
        .filter((suffix) => objects.has(`en${suffix}`))
        .map((suffix) => Object.fromEntries(LOCALES.map((locale) => [locale, objects.get(locale + suffix) ?? {}])) as Tables);
};

/** Server files: one object with a table per language. */
const serverTables = (file: string): Tables[] => {
    const tables: Tables[] = [];
    const visit = (node: ts.Node): void => {
        if (ts.isObjectLiteralExpression(node)) {
            const byLocale = new Map(node.properties.filter(ts.isPropertyAssignment).map((p) => [p.name.getText(), p.initializer]));
            if (byLocale.has("en") && byLocale.has("lo")) {
                tables.push(Object.fromEntries(LOCALES.map((locale) => {
                    const table = byLocale.get(locale);
                    return [locale, table && ts.isObjectLiteralExpression(table) ? flatten(table) : {}];
                })) as Tables);
                return;
            }
        }
        ts.forEachChild(node, visit);
    };
    visit(parse(file));
    return tables;
};

const filesIn = (dir: string, skip: RegExp) =>
    [...new Glob("**/*.ts").scanSync(dir)].map((file) => file.replaceAll("\\", "/")).filter((file) => !skip.test(file)).sort();

const files = [
    ...filesIn(SHARED_LOCALES, /index\.ts$|\.type\.ts$|\.constants\.ts$/).map((file) => ({ name: `shared/${file}`, tables: sharedTables(join(SHARED_LOCALES, file)) })),
    ...filesIn(SERVER_LOCALES, /\.test\.ts$/).map((file) => ({ name: `server/${file}`, tables: serverTables(join(SERVER_LOCALES, file)) })),
];

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

const SCRIPTS = { lo: /\p{Script=Lao}/u, th: /\p{Script=Thai}/u, zh: /\p{Script=Han}/u };
/** Texts that are the same word in every language. */
const SAME_EVERYWHERE = new Set(["OTP", "No HTML Tags"]);

describe("translations", () => {
    it("finds the tables of every module", () => {
        expect(files.length).toBeGreaterThanOrEqual(43);
        expect(files.filter(({ tables }) => tables.length === 0).map(({ name }) => name)).toEqual([]);
    });

    for (const { name, tables } of files) {
        it(`${name}: every language has every text, with the same placeholders and in its own script`, () => {
            const problems: string[] = [];
            for (const table of tables) {
                for (const locale of LOCALES) {
                    expect(Object.keys(table[locale]).sort()).toEqual(Object.keys(table.en).sort());

                    for (const [key, text] of Object.entries(table[locale])) {
                        if (!text.trim()) problems.push(`${locale}.${key} is empty`);
                        if (placeholders(text).join() !== placeholders(table.en[key] ?? "").join()) problems.push(`${locale}.${key} has other placeholders: ${text}`);
                        for (const [script, pattern] of Object.entries(SCRIPTS)) {
                            if (script !== locale && pattern.test(text)) problems.push(`${locale}.${key} contains ${script} text: ${text}`);
                            if (script === locale && !pattern.test(text) && !SAME_EVERYWHERE.has(text)) problems.push(`${locale}.${key} is not translated: ${text}`);
                        }
                    }
                }
            }
            expect(problems).toEqual([]);
        });
    }
});
