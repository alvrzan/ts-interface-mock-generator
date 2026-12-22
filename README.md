# TS Interface Mock Generator

Generate realistic mock data arrays directly from TypeScript `interface` declarations right inside VS Code, powered by `@faker-js/faker` and the TypeScript Compiler API.

## Features

- Parse TypeScript `interface` properties and types directly from your selected text or the active file.
- Smart fake data generation based on property names and types (`id`, `name`, `email`, `phone`, `price`, `qty`, `date`, `boolean`, arrays, etc.).
- Customizable item count via an interactive input prompt.

## Usage

1. Open a TypeScript file containing an `interface` (optionally select the specific interface).
2. Open the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
3. Run **TS Mock: Generate Mock Data from Interface**.
4. Enter the number of mock items to generate and press **Enter**.

## Requirements

- VS Code `^1.150.0`

## License

MIT
