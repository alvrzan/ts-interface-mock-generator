import * as vscode from "vscode";
import * as ts from "typescript";
import { faker } from "@faker-js/faker";

function generateValue(
  interfaceName: string,
  propName: string,
  typeText: string,
  index: number,
): unknown {
  const iface = interfaceName.toLowerCase();
  const name = propName.toLowerCase();
  const type = typeText.trim();

  // Handle union literal sederhana: "pending" | "paid" | "shipped"
  if (type.includes("|")) {
    const options = type
      .split("|")
      .map((t) => t.trim())
      .filter((t) => t !== "undefined" && t !== "null");

    if (options.length > 0) {
      const picked = faker.helpers.arrayElement(options);
      if (
        (picked.startsWith('"') && picked.endsWith('"')) ||
        (picked.startsWith("'") && picked.endsWith("'"))
      ) {
        return picked.slice(1, -1);
      }
      if (!Number.isNaN(Number(picked))) {
        return Number(picked);
      }
      return generateValue(interfaceName, propName, picked, index);
    }
  }

  // Handle array sederhana (misal: string[], number[])
  if (type.endsWith("[]")) {
    const innerType = type.slice(0, -2);
    return Array.from({ length: 2 }, (_, i) =>
      generateValue(interfaceName, propName, innerType, i),
    );
  }

  // Handle number
  if (type === "number") {
    if (name === "id" || name.endsWith("id")) {
      return index + 1;
    }
    if (
      name.includes("price") ||
      name.includes("amount") ||
      name.includes("salary")
    ) {
      return faker.number.int({ min: 10000, max: 500000 });
    }
    if (
      name.includes("qty") ||
      name.includes("quantity") ||
      name.includes("stock")
    ) {
      return faker.number.int({ min: 1, max: 100 });
    }
    if (name.includes("age")) {
      return faker.number.int({ min: 18, max: 60 });
    }
    return faker.number.int({ min: 1, max: 1000 });
  }

  // Handle string
  if (type === "string") {
    if (name.includes("email")) {
      return faker.internet.email();
    }
    if (name.includes("name")) {
      if (
        iface.includes("item") ||
        iface.includes("product") ||
        iface.includes("menu")
      ) {
        return faker.commerce.productName();
      }
      return faker.person.fullName();
    }
    if (name.includes("phone")) {
      return faker.phone.number();
    }
    if (
      name.includes("url") ||
      name.includes("image") ||
      name.includes("avatar")
    ) {
      return faker.internet.url();
    }
    if (name.includes("address") || name.includes("city")) {
      return faker.location.city();
    }
    if (name.includes("date") || name.endsWith("at")) {
      return faker.date.recent().toISOString();
    }
    return faker.lorem.words(2);
  }

  // Handle boolean & Date
  if (type === "boolean") {
    return faker.datatype.boolean();
  }
  if (type === "Date") {
    return `__DATE__${faker.date.recent().toISOString()}__END_DATE__`;
  }

  return null;
}

function parseInterfaceFields(code: string): {
  interfaceName: string;
  fields: { name: string; type: string }[];
} | null {
  const sourceFile = ts.createSourceFile(
    "temp.ts",
    code,
    ts.ScriptTarget.Latest,
    true,
  );

  let interfaceName = "";
  const fields: { name: string; type: string }[] = [];

  ts.forEachChild(sourceFile, (node) => {
    if (!interfaceName && ts.isInterfaceDeclaration(node)) {
      interfaceName = node.name.text;
      node.members.forEach((member) => {
        if (ts.isPropertySignature(member) && member.name && member.type) {
          fields.push({
            name: member.name.getText(sourceFile),
            type: member.type.getText(sourceFile),
          });
        }
      });
    }
  });

  if (!interfaceName || fields.length === 0) {
    return null;
  }
  return { interfaceName, fields };
}

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    "ts-interface-mock-generator.generate",
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage("Please open a TypeScript file first.");
        return;
      }

      const selection = editor.selection;
      const sourceText = selection.isEmpty
        ? editor.document.getText()
        : editor.document.getText(selection);

      const parsed = parseInterfaceFields(sourceText);
      if (!parsed) {
        vscode.window.showErrorMessage(
          "No valid TypeScript interface found in the selection or file.",
        );
        return;
      }

      const countInput = await vscode.window.showInputBox({
        prompt: `How many mock items for "${parsed.interfaceName}"?`,
        value: "5",
        validateInput: (val) => {
          const num = Number(val);
          if (!Number.isInteger(num) || num <= 0) {
            return "Please enter a positive integer.";
          }
          return null;
        },
      });

      if (!countInput) {
        return;
      }
      const count = Number(countInput);

      const mockItems = Array.from({ length: count }, (_, idx) => {
        const obj: Record<string, unknown> = {};
        for (const field of parsed.fields) {
          obj[field.name] = generateValue(
            parsed.interfaceName,
            field.name,
            field.type,
            idx,
          );
        }
        return obj;
      });

      const varName =
        parsed.interfaceName.charAt(0).toLowerCase() +
        parsed.interfaceName.slice(1) +
        "s";

      // Ubah marker __DATE__ menjadi kode JavaScript `new Date(...)` asli tanpa tanda kutip
      const serialized = JSON.stringify(mockItems, null, 2).replace(
        /"__DATE__(.*?)__END_DATE__"/g,
        'new Date("$1")',
      );

      const output = `\n\nconst ${varName}: ${parsed.interfaceName}[] = ${serialized};\n`;

      const insertPos = selection.isEmpty
        ? editor.document.positionAt(editor.document.getText().length)
        : selection.end;

      await editor.edit((editBuilder) => {
        editBuilder.insert(insertPos, output);
      });

      vscode.window.showInformationMessage(
        `Generated ${count} mock items for ${parsed.interfaceName}!`,
      );
    },
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
