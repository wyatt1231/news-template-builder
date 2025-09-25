# News Template Builder

An Angular-based visual editor for creating and designing news layout templates with drag-and-drop functionality.

## Features

- **Visual Canvas Editor**: Built with Fabric.js for interactive design capabilities
- **Drag & Drop Interface**: Intuitive element placement and manipulation
- **Multi-Media Support**: Images, videos, text, and shapes
- **Template Management**: Save and load news layout templates
- **Rich Text Editing**: Font styling, alignment, and formatting options
- **Element Properties Panel**: Detailed control over positioning, styling, and appearance
- **Export Functionality**: Generate templates for use in news applications

## Technologies

- Angular 18
- Fabric.js for canvas manipulation
- FontAwesome icons
- Angular CDK for drag & drop
- TypeScript
- SCSS for styling

## Getting Started

### Prerequisites

- Node.js (version 18 or higher)
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm start
```

Navigate to `http://localhost:4200/` to access the template builder.

### Build

```bash
npm run build
```

### Testing

```bash
npm test
```

### Code Formatting

```bash
npm run pretty
```

## Project Structure

- `src/app/pages/designer/` - Main visual editor component
- `src/app/services/` - Business logic and data services
- `src/app/interfaces/` - TypeScript type definitions
- `src/app/constants/` - Configuration and sample data
- `src/app/json/` - Template data structures

## Usage

1. Open the application in your browser
2. Use the toolbar to add text, images, shapes, and other elements
3. Drag and drop elements on the canvas to position them
4. Use the properties panel to customize styling and appearance
5. Save your template for future use or export for integration
